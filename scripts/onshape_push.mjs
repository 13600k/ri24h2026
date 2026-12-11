#!/usr/bin/env node
// Push a repo FeatureScript file into an Onshape Feature Studio through the dedicated browser, then report errors.
// Browser UI only: makes no Onshape REST API calls. Start Chrome first: sh scripts/onshape-browser.sh
//
//   node scripts/onshape_push.mjs --file <fs> --url <featureStudioUrl> [--partstudio <url>] [--shots <dir>]
//
// Prints {"ok": bool, "errors": [str], "screenshots": [path]}. Exit 0 if ok, 2 if not, 1 on bad arguments.
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { connect } from "./lib/browser.mjs";
import { parsePushArgs, pushResult } from "./lib/push.mjs";

const COMMIT_SETTLE_MS = 6000;
// Onshape view shortcuts: Shift+7 isometric, Shift+1 front, Shift+5 top; "f" zooms to fit.
const VIEWS = [["iso", "Shift+7"], ["front", "Shift+1"], ["top", "Shift+5"]];

let opts;
try {
  opts = parsePushArgs(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const source = readFileSync(opts.file, "utf8");

const sameElement = (a, b) => a.split(/[?#]/)[0].replace(/\/$/, "") === b.split(/[?#]/)[0].replace(/\/$/, "");

async function openElement(context, url, ready) {
  let page = context.pages().find((p) => sameElement(p.url(), url));
  if (!page) {
    page = context.pages()[0] ?? (await context.newPage());
    await page.goto(url);
  }
  await page.bringToFront();
  await ready(page);
  return page;
}

/** Notices pane rows as {element, severity, message, location, stale}. */
async function readNotices(page) {
  return page.evaluate(async () => {
    const toggle = document.querySelector(".notice-pane-toggle-button");
    const pane = document.querySelector(".notices-container");
    if (toggle && !(pane && pane.offsetWidth)) toggle.click();
    await new Promise((r) => setTimeout(r, 1500));
    return [...document.querySelectorAll(".notices-container table.feature-script-notice-table")].map((table) => {
      const set = table.closest(".element-notice-set-container");
      const icon = table.querySelector("td.icon-cell [class*='fs-notice-']");
      const cls = icon ? icon.className : "";
      const rows = [...table.querySelectorAll("tr")].map((r) => r.innerText.replace(/\s+/g, " ").trim());
      return {
        element: set?.querySelector(".element-notice-title")?.innerText.trim() ?? "",
        severity: cls.includes("fs-notice-error") ? "error" : cls.includes("fs-notice-warning") ? "warning" : "info",
        message: rows[0] ?? "",
        location: (rows[1] ?? "").split(" ")[0],
        stale: !!set?.querySelector(".notices-out-of-date"),
      };
    });
  });
}

/** Feature-list tooltips, once they stop changing (regeneration done) or after ~30 s. */
async function readFeatureTitles(page) {
  const read = () => page.evaluate(() =>
    [...document.querySelectorAll(".os-list-item-label[data-bs-original-title]")]
      .filter((e) => e.offsetWidth)
      .map((e) => e.getAttribute("data-bs-original-title")));
  let last = null;
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1000);
    const now = JSON.stringify(await read());
    if (now === last && now !== "[]") break;
    last = now;
  }
  return JSON.parse(last ?? "[]");
}

async function takeShots(page, dir) {
  mkdirSync(dir, { recursive: true });
  const box = await page.locator("canvas").first().boundingBox();
  if (!box) throw new Error("no graphics canvas in the Part Studio");
  const paths = [];
  for (const [name, key] of VIEWS) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.press(key);
    await page.waitForTimeout(1500);
    await page.keyboard.press("f");
    await page.waitForTimeout(1500);
    // Onshape's fit is tight and the right-hand toolbar overlaps the canvas: back off two wheel notches,
    // anchored left of centre so the model shrinks away from the toolbar.
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
    for (let i = 0; i < 2; i++) {
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(800);
    }
    await page.waitForTimeout(700);
    // Park the pointer off the canvas so no edge or face is hover-highlighted.
    await page.mouse.move(Math.max(box.x - 120, 5), box.y + box.height - 40);
    await page.waitForTimeout(500);
    const path = resolve(join(dir, `${name}.png`));
    await page.screenshot({ path });
    paths.push(path);
  }
  return paths;
}

const { browser, context } = await connect();
let result;
try {
  const studio = await openElement(context, opts.url, (p) => p.waitForSelector(".ace_editor", { timeout: 60000 }));
  await studio.waitForTimeout(1500);
  await studio.evaluate((text) => ace.edit(document.querySelector(".ace_editor")).setValue(text, -1), source);
  const commit = studio.getByText("Commit", { exact: true }).first();
  if (await commit.isVisible().catch(() => false)) await commit.click();
  await studio.waitForTimeout(COMMIT_SETTLE_MS);
  const notices = await readNotices(studio);

  let featureTitles = [];
  let screenshots = [];
  if (opts.partstudio) {
    const ps = await openElement(context, opts.partstudio, (p) =>
      p.getByText("Search tools").first().waitFor({ timeout: 60000 }));
    featureTitles = await readFeatureTitles(ps);
    if (opts.shots) screenshots = await takeShots(ps, opts.shots);
  }
  result = pushResult({ notices, featureTitles, screenshots, partStudioChecked: !!opts.partstudio });
} catch (e) {
  result = { ok: false, errors: [`push failed: ${e.message.split("\n")[0]}`], screenshots: [] };
} finally {
  await browser.close().catch(() => {});
}
console.log(JSON.stringify(result, null, 1));
process.exit(result.ok ? 0 : 2);
