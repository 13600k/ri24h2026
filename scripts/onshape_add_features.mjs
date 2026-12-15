#!/usr/bin/env node
// Add one instance of each named custom feature to a Part Studio, accepting each dialog at its defaults.
// It is the first-use step from the onshape-cad skill's push-loop reference, and the harvest step for
// premade features (onshape_api getPartStudioFeatures then reads every parameter in 1 call).
// Browser UI only: makes no Onshape REST API calls, and never focuses the Chrome window.
//
//   node scripts/onshape_add_features.mjs --partstudio <url> --name "<feature>" [--name ...]
//
// Prints [{"name", "source": {document, version, element} | null, "description", "added": bool, "error": str | null}];
// a feature from this document has source.document "this document".
// Exit 0 if every feature was added, 2 if any was not, 1 on bad arguments.
import { connect } from "./lib/browser.mjs";
import { elementIdFromUrl } from "./lib/push.mjs";
import { parseAddArgs, dialogReady, parseToolSource } from "./lib/addfeatures.mjs";

let opts;
try {
  opts = parseAddArgs(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

const dialogState = (page) => page.evaluate(() => {
  const d = [...document.querySelectorAll(".feature-dialog")].find((e) => e.offsetWidth);
  return d ? { title: d.querySelector(".ns-dialog-title")?.innerText ?? "", text: d.innerText } : null;
});

/** Search tools for `name`; return how many results carry exactly that label. */
async function searchTool(page, name) {
  await page.getByText("Search tools").filter({ visible: true }).first().click();
  await page.waitForTimeout(600);
  await page.keyboard.type(name);
  await page.waitForTimeout(2500);
  return page.evaluate((wanted) => [...document.querySelectorAll("#command-search .tool-label")]
    .filter((e) => e.offsetWidth && e.textContent.trim() === wanted).length, name);
}

/** The info box of the active Search tools result: its "Feature from ..." line and description. */
const infoBox = (page) => page.evaluate(() => {
  const box = document.querySelector("#command-search .command-search-info-box");
  const body = box?.querySelector(".tooltip-expand");
  const line = body?.querySelector("i")?.innerText.trim() ?? null;
  const text = (body?.innerText ?? "").trim();
  return { line, description: line ? text.slice(text.indexOf(line) + line.length).trim() : text };
});

/** Cancel a feature dialog left open (by an earlier failure), so the next search starts clean. */
async function cancelOpenDialog(page) {
  if (!(await dialogState(page))) return;
  await page.locator(".feature-dialog .backbone-cancel").filter({ visible: true }).first().click().catch(() => {});
  await page.waitForTimeout(1500);
}

/**
 * Open a feature defined in this document from the toolbar's "Custom features in this workspace" menu.
 * Search tools does not always list a feature that was just committed to a Feature Studio here.
 */
async function openWorkspaceFeature(page, name) {
  await page.locator("[data-bs-original-title='Custom features in this workspace']").filter({ visible: true }).first().click();
  await page.waitForTimeout(1500);
  const item = page.locator(".os-tool-dropdown-content .tool-label").filter({ visible: true })
    .filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) });
  if (!(await item.count())) {
    await page.keyboard.press("Escape");
    return false;
  }
  await item.first().click();
  return true;
}

/** Wait for the open feature dialog to load, accept it, and wait for it to close. */
async function acceptDialog(page, result) {
  let ready = false;
  for (let i = 0; i < 120 && !ready; i++) {
    await page.waitForTimeout(500);
    ready = dialogReady(await dialogState(page));
  }
  if (!ready) return { ...result, added: false, error: "the feature dialog never finished loading (60 s)" };
  await page.waitForTimeout(1000);
  const ok = page.locator(".feature-dialog .button-ok").filter({ visible: true }).first();
  await ok.click();
  // A big feature can take a while to regenerate before the dialog closes. A dialog that still shows its loading slider ignores the
  // click (seen 2026-12-14 with parameterless features), so click OK again every 10 s while it stays open.
  for (let i = 0; i < 120; i++) {
    await page.waitForTimeout(500);
    if (!(await dialogState(page))) return { ...result, added: true, error: null };
    if (i % 20 === 19) await ok.click().catch(() => {});
  }
  const text = ((await dialogState(page))?.text ?? "").replace(/\s+/g, " ").slice(0, 200);
  await cancelOpenDialog(page);
  return { ...result, added: false, error: `the dialog stayed open after OK (60 s), so it was cancelled: ${text}` };
}

async function addOne(page, name) {
  await cancelOpenDialog(page);
  const count = await searchTool(page, name);
  if (count === 0) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1500); // let the Search tools popup close, or it takes the click
    if (await openWorkspaceFeature(page, name)) {
      return acceptDialog(page, { name, source: { document: "this document", version: "workspace", element: null }, description: null });
    }
    return { name, source: null, description: null, added: false, error: `nothing named "${name}" in Search tools or this workspace's custom features` };
  }
  const label = page.locator("#command-search .tool-label").filter({ visible: true })
    .filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).first();
  await label.hover();
  await page.waitForTimeout(800);
  const info = await infoBox(page);
  // No "Feature from <document> / <version> / <element>" line: the feature is defined in this document.
  const source = parseToolSource(info.line) ?? { document: "this document", version: "workspace", element: null };
  await label.click();
  return acceptDialog(page, { name, source, description: info.description });
}

const { browser, context } = await connect();
const results = [];
try {
  const page = context.pages().find((p) => elementIdFromUrl(p.url()) === elementIdFromUrl(opts.partstudio))
    ?? context.pages()[0] ?? (await context.newPage());
  await page.goto(opts.partstudio); // a fresh load also picks up features just committed to this document
  await page.getByText("Search tools").filter({ visible: true }).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(2000);
  for (const name of opts.names) {
    try {
      results.push(await addOne(page, name));
    } catch (e) {
      results.push({ name, source: null, description: null, added: false, error: e.message.split("\n")[0] });
      await page.keyboard.press("Escape").catch(() => {});
    }
  }
} finally {
  await browser.close().catch(() => {});
}
console.log(JSON.stringify(results, null, 1));
process.exit(results.every((r) => r.added) ? 0 : 2);
