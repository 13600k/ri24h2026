#!/usr/bin/env node
// Push a repo FeatureScript file into an Onshape Feature Studio through the dedicated browser, then report errors.
// Browser UI only: makes no Onshape REST API calls. Start Chrome first: sh scripts/onshape-browser.sh
//
//   node scripts/onshape_push.mjs --file <fs> --url <featureStudioUrl> [--partstudio <url>] [--shots <dir>]
//
// Prints {"ok": bool, "errors": [str], "screenshots": [path], "importsSynced": [{path, from, to}]}. Exit 0 if ok, 2 if not, 1 on bad arguments.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { connect, REPO_ROOT } from "./lib/browser.mjs";
import { premadeProblems } from "./lib/premade.mjs";
import { parsePushArgs, pushResult, elementIdFromUrl, syncSameDocImports } from "./lib/push.mjs";

// After a proven commit, time for the compile notices to refresh.
const NOTICES_SETTLE_MS = 4000;
// Onshape view shortcuts: Shift+7 isometric, Shift+1 front, Shift+5 top; "f" zooms to fit.
const VIEWS = [["iso", "Shift+7"], ["front", "Shift+1"], ["top", "Shift+5"]];

let opts;
try {
  opts = parsePushArgs(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
let source = readFileSync(opts.file, "utf8");

// Premade-feature wrappers are generated from onshape/catalog/features.json: never push stale ones.
const catalogPath = join(REPO_ROOT, "onshape", "catalog", "features.json");
if (existsSync(catalogPath)) {
  const problems = premadeProblems(source, JSON.parse(readFileSync(catalogPath, "utf8")));
  if (problems.length) {
    console.log(JSON.stringify({ ok: false, errors: problems.map((p) => `${opts.file}: ${p}`), screenshots: [] }, null, 1));
    process.exit(2);
  }
}

const sameElement = (a, b) => a.split(/[?#]/)[0].replace(/\/$/, "") === b.split(/[?#]/)[0].replace(/\/$/, "");

/** Open (or reuse, unless `reload`) the tab for `url`, and check Onshape really shows that element. */
async function openElement(context, url, ready, { reload = false } = {}) {
  let page = reload ? null : context.pages().find((p) => sameElement(p.url(), url));
  if (!page) {
    page = context.pages().find((p) => sameElement(p.url(), url)) ?? context.pages()[0] ?? (await context.newPage());
    await page.goto(url);
  }
  await ready(page);
  if (elementIdFromUrl(page.url()) !== elementIdFromUrl(url)) {
    throw new Error(`Onshape opened ${page.url()} instead of ${url}`);
  }
  return page;
}

/** The one visible Ace editor's text (the open Feature Studio's). */
const getText = (page) => page.evaluate(() =>
  ace.edit([...document.querySelectorAll(".ace_editor")].find((e) => e.offsetWidth)).getValue());
const setText = (page, text) => page.evaluate((t) =>
  ace.edit([...document.querySelectorAll(".ace_editor")].find((e) => e.offsetWidth)).setValue(t, -1), text);

/** The Feature Studio's Commit tool: "enabled" while there are uncommitted edits, else "disabled"; or "missing". */
const commitState = (page) => page.evaluate(() => {
  const label = [...document.querySelectorAll(".tool-label")].find((e) => e.offsetWidth && e.textContent.trim() === "Commit");
  if (!label) return "missing";
  return label.closest(".disabled") ? "disabled" : "enabled";
});

/** Put `source` into the open Feature Studio and commit it. Returns null once the commit is proven, else why not. */
async function commitSource(page, source) {
  const editors = await page.evaluate(() => [...document.querySelectorAll(".ace_editor")].filter((e) => e.offsetWidth).length);
  if (editors !== 1) return `expected one visible Feature Studio editor, found ${editors}`;
  const before = await getText(page);
  await setText(page, source);
  await page.waitForTimeout(500);
  let state = await commitState(page);
  if (state === "missing") return "no Commit button on the page";
  if (state === "enabled") {
    await page.locator(".tool-label").filter({ hasText: /^Commit$/, visible: true }).first().click();
    for (let i = 0; i < 60 && state !== "disabled"; i++) {
      await page.waitForTimeout(500);
      state = await commitState(page);
    }
    if (state !== "disabled") return "Commit stayed enabled for 30 s";
  } else if (before !== source) {
    return "the text changed but Commit stayed disabled";
  }
  // Commit disabled with the text unchanged means the workspace already holds exactly this text.
  if ((await getText(page)) !== source) return "the editor text differs from --file after committing";
  return null;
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

/**
 * The feature list as [{title, error}] once regeneration is done: no spinner and the same list on 3 reads in a row.
 * Gives up after ~60 s with settled: false.
 */
async function readFeatures(page) {
  const snapshot = () => page.evaluate(() => ({
    busy: [...document.querySelectorAll(".os-spinner-spinning, .loading-progress")].some((e) => e.offsetWidth),
    features: [...document.querySelectorAll(".os-list-item-label[data-bs-original-title]")].map((e) => ({
      title: e.getAttribute("data-bs-original-title"),
      error: !!e.closest(".os-list-item")?.classList.contains("ns-list-item-error"),
    })),
  }));
  let last = null;
  let stable = 0;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);
    const now = await snapshot();
    const key = JSON.stringify(now.features);
    stable = !now.busy && now.features.length > 0 && key === last ? stable + 1 : 0;
    last = key;
    if (stable >= 2) return { features: now.features, settled: true };
  }
  return { features: JSON.parse(last ?? "[]"), settled: false };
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
let importsSynced = [];
try {
  // Always load it fresh: a tab left open for hours shows "session has timed out" and takes no clicks.
  const studio = await openElement(context, opts.url, (p) => p.waitForSelector(".ace_editor", { timeout: 60000 }), { reload: true });
  await studio.waitForTimeout(1500);
  // Onshape advances same-document import versions itself; keep the live ones instead of reverting to stale repo text.
  const synced = syncSameDocImports(source, await getText(studio));
  importsSynced = synced.changed;
  if (importsSynced.length) {
    source = synced.text;
    writeFileSync(opts.file, source);
  }
  const commitError = await commitSource(studio, source);
  await studio.waitForTimeout(NOTICES_SETTLE_MS);
  const notices = await readNotices(studio);

  let features = [];
  let regenSettled = true;
  let screenshots = [];
  if (opts.partstudio && !commitError) {
    // Reload so the Part Studio regenerates against the code just committed.
    const ps = await openElement(context, opts.partstudio, (p) =>
      p.getByText("Search tools").first().waitFor({ timeout: 60000 }), { reload: true });
    ({ features, settled: regenSettled } = await readFeatures(ps));
    if (opts.shots) screenshots = await takeShots(ps, opts.shots);
  }
  result = pushResult({ notices, features, screenshots, commitError,
    partStudioChecked: !!opts.partstudio && !commitError, regenSettled });
  result.importsSynced = importsSynced;
} catch (e) {
  result = { ok: false, errors: [`push failed: ${e.message.split("\n")[0]}`], screenshots: [] };
} finally {
  await browser.close().catch(() => {});
}
console.log(JSON.stringify(result, null, 1));
process.exit(result.ok ? 0 : 2);
