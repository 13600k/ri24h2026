#!/usr/bin/env node
// Browser-only study of one Onshape robot document for the FRC CAD reference KB. Makes 0 Onshape API calls.
// Supervised use: one robot per run, at most 5 per session, exemplars or robots a current design needs only.
// Start Chrome first: sh scripts/onshape-browser.sh
//
//   node scripts/kb_study.mjs --url <onshape document url> --key <team-year[-suffix]> [--max-elements N]
//
// Writes kb/studies/<key>/study.json and kb/media/studies/<key>/*.png, prints a JSON summary.
// Then write kb/studies/<key>/notes.md and run: uv run scripts/kb.py ingest study <key>
import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { connect, REPO_ROOT } from "./lib/browser.mjs";
import { parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug, needsReconnect, joinBomGroups, contentBox, isEditableWorkspace,
  tabType, orderTabs, parseInstanceTitle, classifyBom, sourcingSummary, markOffRobot, uniqueSlug } from "./lib/study.mjs";

// Onshape view shortcuts (verified in the KB spike): Shift+3 is Left, Shift+4 is Right.
const VIEWS = { iso: "Shift+7", front: "Shift+1", right: "Shift+4", top: "Shift+5" };
const MENU = '[class*="context-menu"]';

let opts;
try {
  opts = parseStudyArgs(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const studyDir = join(REPO_ROOT, "kb", "studies", opts.key);
const shotDir = join(REPO_ROOT, "kb", "media", "studies", opts.key);
mkdirSync(studyDir, { recursive: true });
mkdirSync(shotDir, { recursive: true });
const errors = [];
const note = (where, e) => errors.push(`${where}: ${String(e?.message ?? e).split("\n")[0]}`);

const { browser, context } = await connect();
const page = context.pages()[0] ?? (await context.newPage());

const noticeTexts = () => page.evaluate(() =>
  [...document.querySelectorAll("osx-message-bubble, .os-message-bubble, [class*='message-bubble']")]
    .filter((e) => e.offsetWidth).map((e) => e.innerText.trim()));

/** Wait until the document tabs exist and graphics stop refining (bounded). Reloads after a session timeout,
 *  whose backdrop dims the page and swallows every click. */
async function settle(maxMs = 90000) {
  await page.waitForSelector("tab-list-item.os-tab-bar-tab", { timeout: maxMs });
  for (let i = 0; i < 2 && needsReconnect(await noticeTexts()); i++) {
    await page.reload();
    await page.waitForSelector("tab-list-item.os-tab-bar-tab", { timeout: maxMs });
  }
  const t0 = Date.now();
  await page.waitForTimeout(4000);
  while (Date.now() - t0 < maxMs) {
    const busy = await page.evaluate(() =>
      [...document.querySelectorAll(".os-spinner-spinning, .loading-progress")].some((e) => e.offsetWidth) ||
      /Refining graphics|Loading/.test([...document.querySelectorAll("body *")].filter((e) => e.offsetWidth && e.children.length === 0)
        .slice(-400).map((e) => e.textContent).join(" ")));
    if (!busy) return;
    await page.waitForTimeout(1500);
  }
}

const readTabs = () => page.evaluate(() => [...document.querySelectorAll("tab-list-item.os-tab-bar-tab")].map((t) => ({
  name: t.querySelector(".os-tab-name")?.textContent.trim() ?? "",
  eid: t.getAttribute("data-id"),
  icon: t.getAttribute("data-icon-src") ?? "",
}))).then((tabs) => tabs.map(({ icon, ...t }) => ({ ...t, type: tabType(icon) })));

const toolTitles = () => page.evaluate(() =>
  [...document.querySelectorAll("[data-bs-original-title]")].map((e) => e.getAttribute("data-bs-original-title")));

/** Rows of the open Variable Studio: {name, value, description}. */
const readVariables = () => page.evaluate(() => {
  const cell = (td) => { const i = td.querySelector("input, textarea"); return (i ? i.value : td.innerText).trim(); };
  return [...document.querySelectorAll(".variable-tables-container .os-tbody .os-tr")].map((tr) => {
    const c = [...tr.querySelectorAll(".os-td")].map(cell);
    return { name: c[0] ?? "", value: c[2] ?? "", description: c[3] ?? "" };
  }).filter((v) => v.name);
});

function elementUrl(eid) {
  const m = page.url().match(/^(https:\/\/[^/]+\/documents\/[0-9a-f]{24}\/[wvm]\/[0-9a-f]{24})/);
  if (!m) throw new Error(`not on a document workspace: ${page.url()}`);
  return `${m[1]}/e/${eid}`;
}

async function openElement(eid) {
  if (!page.url().includes(`/e/${eid}`)) await page.goto(elementUrl(eid));
  await settle();
}

/** Crop a canvas screenshot to the model (zoom-to-fit frames hidden instances too, so isolated subsystems come out
 *  small), ignoring the view cube and the tree toggle, which are drawn over the canvas. */
async function trimShot(png) {
  // CDP string evaluation is not subject to the page's CSP, so this installs contentBox in the page.
  await page.evaluate(`window.__kbContentBox = ${contentBox.toString()}`);
  const b64 = await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const dpr = devicePixelRatio;
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext("2d");
    ctx.drawImage(bmp, 0, 0);
    const exclude = [{ x: bmp.width - 180 * dpr, y: 0, w: 180 * dpr, h: 180 * dpr }, { x: 0, y: 0, w: 40 * dpr, h: bmp.height }];
    ctx.fillStyle = "#fff";  // the view cube and tree toggle are UI, not model: blank them before cropping
    for (const r of exclude) ctx.fillRect(r.x, r.y, r.w, r.h);
    const { data } = ctx.getImageData(0, 0, bmp.width, bmp.height);
    const r = window.__kbContentBox(data, bmp.width, bmp.height, { pad: Math.round(24 * dpr), exclude });
    if (!r) return null;
    const out = new OffscreenCanvas(r.w, r.h);
    out.getContext("2d").drawImage(c, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    const buf = new Uint8Array(await (await out.convertToBlob({ type: "image/png" })).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, png.toString("base64"));
  return b64 ? Buffer.from(b64, "base64") : png;
}

/** Screenshots of the graphics area (minus the bottom toolbar) in the given views. */
const shotSlugs = new Map();  // file-name slug -> subject, so same-named subjects don't overwrite each other's shots

async function shoot(subject, views) {
  const out = [];
  await page.keyboard.press("Escape");
  // Notice bubbles and panel toggles float over the canvas. visibility (not display) keeps their size, so
  // needsReconnect still sees the bubbles; the style comes off after the shots so the BOM toggle stays clickable.
  const overlayStyle = await page.addStyleTag({ content: "osx-message-bubble, .os-message-bubble, [class*='message-bubble'], " +
    ".split-toggle-container, [data-automation^='content-pane-toggle'] { visibility: hidden !important; }" }).catch(() => null);
  const box = await page.locator("canvas").first().boundingBox();
  if (!box) throw new Error("no graphics canvas");
  const corner = [box.x + 4, box.y + 4];  // empty canvas: hovering geometry (or the tree) highlights parts in shots
  for (const view of views) {
    await page.mouse.move(...corner);
    await page.keyboard.press(VIEWS[view]);
    await page.waitForTimeout(1500);
    await page.keyboard.press("f");
    await page.waitForTimeout(2500);
    await page.mouse.move(corner[0] + 2, corner[1] + 2);  // a canvas mousemove clears any hover highlight
    await page.waitForTimeout(700);
    const file = join(shotDir, `${uniqueSlug(subject, shotSlugs)}-${view}.png`);
    const png = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: Math.max(box.height - 100, 100) } });
    writeFileSync(file, await trimShot(png));
    out.push({ file: relative(REPO_ROOT, file), view, subject });
  }
  await overlayStyle?.evaluate((el) => el.remove()).catch(() => {});
  return out;
}

// Top-level instances with their state; the row tooltip carries "(Suppressed)", "(Hidden)", "(Rigid)".
const readInstances = () => page.evaluate(() =>
  [...document.querySelectorAll(".ns-assembly-instance-row.is-on-root")].map((r) => {
    const name = r.querySelector(".assemblyTreeName")?.textContent.trim() ?? "";
    return r.querySelector("[data-bs-original-title]")?.getAttribute("data-bs-original-title") || name;
  }).filter((t) => /<\d+>/.test(t))).then((titles) => titles.map(parseInstanceTitle));

async function readBom() {
  const tool = page.locator('div.tool[data-bs-original-title="Bill of Materials"], ' +
    '[data-automation="content-pane-toggle-bom-table-button"]').first();
  if (!(await tool.count())) throw new Error("no BOM in this view (public documents offer none)");
  await tool.click();
  await page.waitForSelector("os-table.os-bom-table", { timeout: 30000 });
  await page.waitForTimeout(3000);
  const headers = () => page.evaluate(() => [...document.querySelectorAll("os-table.os-bom-table .os-th")].map((h) => h.innerText.trim()));
  // Name tells team parts apart; Material is what the team assigned. Version views may refuse new columns (they
  // refused Name in 469-2026): the error is noted and sourcing.materialColumn says whether materials were readable.
  for (const label of ["Name", "Material"]) {
    if ((await headers()).some((h) => h.toLowerCase() === label.toLowerCase())) continue;
    try {
      // The dropdown stays open after a pick (Escape doesn't close it), and clicking the add button again would only
      // close it: open it only when it isn't open already.
      const options = page.locator(".os-add-property-dropdown span").filter({ visible: true });
      if (!(await options.count())) {
        await page.locator(".add-bom-column").filter({ visible: true }).first().click();
        await page.waitForTimeout(700);
      }
      await page.locator(".os-add-property-dropdown span").filter({ hasText: new RegExp(`^${label}$`), visible: true }).first()
        .click({ timeout: 10000 });
      await page.waitForTimeout(1500);
      await page.keyboard.press("Escape");
      // The column is added at once, but the table can take a while to redraw its header (seen 2026-12-11): wait,
      // then close and reopen the panel if it still hasn't.
      const shown = () => page.waitForFunction((l) => [...document.querySelectorAll("os-table.os-bom-table .os-th")]
        .some((h) => h.innerText.trim().toLowerCase() === l), label.toLowerCase(), { timeout: 8000 }).then(() => true, () => false);
      if (!(await shown())) {
        await tool.click();
        await page.waitForTimeout(1500);
        await tool.click();
        await page.waitForSelector("os-table.os-bom-table", { timeout: 30000 });
        if (!(await shown())) throw new Error(`${label} column did not appear`);
      }
    } catch (e) { note(`bom ${label.toLowerCase()} column`, e); await page.keyboard.press("Escape"); }
  }
  // Structure and expansion come after the columns: reopening the panel for a late column would reset them.
  await page.selectOption("select.bom-type-selector", { label: "Structured" }).catch((e) => note("bom structured", e));
  await page.waitForTimeout(2500);
  try {
    // The table's scroll container overlaps this header button, so a pointer click never lands: use a DOM click.
    await page.evaluate(() => document.querySelector("a.os-table-more-button-control").click());
    await page.waitForTimeout(700);
    await page.locator(".dropdown-menu").getByText("Expand all", { exact: true }).first().click({ timeout: 5000 });
    await page.waitForTimeout(3000);
  } catch (e) { note("bom expand", e); await page.keyboard.press("Escape"); }
  const header = await headers();
  const read = () => page.evaluate(() => [...document.querySelectorAll("os-table.os-bom-table .os-tbody")].map((g) =>
    [...g.querySelectorAll(".os-tr")].map((tr) => ({ id: tr.getAttribute("data-id"), cells: [...tr.querySelectorAll(".os-td")]
      .map((td) => { const i = td.querySelector("input"); return (i ? i.value : td.innerText).trim(); }) }))));
  const scroll = (to) => page.evaluate((to) => {
    const s = document.querySelector("div.tables-container");
    if (!s) return true;
    const before = s.scrollTop;
    s.scrollTop = to === "top" ? 0 : s.scrollTop + s.clientHeight * 0.8;
    return s.scrollTop === before;
  }, to);
  await scroll("top");  // the panel remembers its last scroll position
  await page.waitForTimeout(1000);
  const rows = new Map();
  for (let i = 0; i < 400; i++) {
    joinBomGroups(rows, await read());
    const done = await scroll("down");
    await page.waitForTimeout(350);
    if (done) { joinBomGroups(rows, await read()); break; }
  }
  await tool.click().catch(() => {});  // close the panel so the canvas is full width again
  await page.waitForTimeout(1500);
  return { rows: classifyBom(normalizeBomRows([...rows.values()], header)), header };
}

async function ensureConnected() {
  if (needsReconnect(await noticeTexts())) { note("session", "timed out; reloaded"); await page.reload(); await settle(); }
}

/** Opens a context menu and clicks `item`; `seen`, if given, receives the menu's text. */
async function contextMenu(clickTarget, item, seen) {
  await clickTarget();
  await page.waitForTimeout(700);
  if (seen) seen.push(...await page.locator(MENU).allInnerTexts().catch(() => []));
  const entry = page.locator(MENU).getByText(item, { exact: true }).first();
  if (!(await entry.count())) { await page.keyboard.press("Escape"); return false; }
  await entry.click();
  await page.waitForTimeout(1500);
  return true;
}

const instanceRow = (name) => page.locator(".ns-assembly-instance-row .assemblyTreeName").filter({ hasText: name }).first();

/** Iso and front shots of one top-level instance on its own. Earlier isolations (or the owner) may have hidden it, so
 *  it is shown first, then everything else is hidden. The owner's visibility is put back once, by restoreVisibility:
 *  a per-shot "Show all instances" would un-hide what the owner hid, and in a private copy that change persists (it
 *  wiped 469's as-built hiding on 2026-12-11). */
async function isolatedShots(inst) {
  const row = instanceRow(inst.name);
  await contextMenu(() => row.click({ button: "right" }), "Show");  // no "Show" entry when it is already visible
  const menu = [];
  if (!(await contextMenu(() => row.click({ button: "right" }), "Hide other instances", menu))) throw new Error("no Hide other instances");
  // Only an instance from another document offers this: a COTS insert, or the team's own subsystem document.
  inst.linked = menu.some((t) => /Open linked document/i.test(t));
  return shoot(inst.name, ["iso", "front"]);  // uniqueSlug drops "<1>" from file names, keeps same-named instances apart
}

/** Back to the owner's visibility after the isolated shots: show all, then hide again what was hidden. */
async function restoreVisibility(instances) {
  const box = await page.locator("canvas").first().boundingBox();
  // Right-click empty canvas for "Show all instances"; never the toolbar's "Show all", which also shows mate connectors.
  if (!(await contextMenu(() => page.mouse.click(box.x + 20, box.y + box.height - 130, { button: "right" }), "Show all instances"))) {
    note("restore visibility", "no Show all instances");
    return;
  }
  for (const inst of instances.filter((i) => i.hidden && !i.suppressed)) {
    if (!(await contextMenu(() => instanceRow(inst.name).click({ button: "right" }), "Hide"))) note(`restore ${inst.name}`, "no Hide");
  }
}

let tabs = [], instances = [], bom = [], bomHeader = [], shots = [], variables = [], mainAssembly = null;
const features = {};
try {
  if (!page.url().startsWith(opts.url.split("?")[0])) await page.goto(opts.url);
  await settle();
  // A private copy (--copy-of) is ours to change; anyone else's editable workspace is refused.
  if (!opts.copyOf && isEditableWorkspace(page.url(), await toolTitles())) {
    await browser.close().catch(() => {});
    console.error("refusing: this is an editable workspace, and a study's view changes (hidden instances, BOM " +
      "columns) could persist for its owners. Open a version (Versions and history) and pass its /v/ URL.");
    process.exit(2);
  }
  await page.evaluate(() => document.querySelectorAll(".model-flyout-versions-history [class*='close'], " +
    ".document-panel [class*='close-button']").forEach((b) => b.offsetWidth && b.click()));
  tabs = await readTabs();
  const urlEid = opts.url.match(/\/e\/([0-9a-f]{24})/)?.[1];
  const main = tabs.find((t) => t.eid === urlEid && t.type === "assembly") ?? pickMainAssembly(tabs);
  if (main) {
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    shots.push(...await shoot("main", ["iso", "front", "right", "top"]));
    try { await ensureConnected(); ({ rows: bom, header: bomHeader } = await readBom()); } catch (e) { note("bom", e); }
    if (opts.hiddenOffRobot) bom = markOffRobot(bom, instances);
    // With --hidden-off-robot, hidden instances never went on the robot: no isolated shots for them.
    for (const inst of instances.filter((i) => !i.suppressed && !(opts.hiddenOffRobot && i.hidden)).slice(0, opts.maxElements)) {
      try { await ensureConnected(); shots.push(...await isolatedShots(inst)); } catch (e) { note(`isolate ${inst.name}`, e); }
    }
    try { await ensureConnected(); await restoreVisibility(instances); } catch (e) { note("restore visibility", e); }
  } else {
    note("main", "no assembly tab; studying Part Studios only");
  }
  for (const tab of orderTabs(tabs, main?.eid).slice(0, opts.maxElements)) {
    try {
      await openElement(tab.eid);
      if (tab.type === "variables") {
        variables.push(...(await readVariables()).map((v) => ({ studio: tab.name, ...v })));
        continue;
      }
      if (tab.type === "partstudio") {
        features[tab.name] = [...new Set(await page.evaluate(() =>
          [...document.querySelectorAll(".os-list-item-label")].map((e) => e.innerText.trim()).filter(Boolean)))].slice(0, 300);
      }
      shots.push(...await shoot(`tab ${tab.name}`, ["iso", "front"]));
    } catch (e) { note(`tab ${tab.name}`, e); }
  }
} catch (e) {
  note("study", e);
}

const sourcing = bom.length
  ? sourcingSummary(bom, { materialColumn: bomHeader.some((h) => /^material$/i.test(h)) }) : null;
const record = studyRecord({ url: opts.copyOf ?? opts.url, key: opts.key, tabs, mainAssembly, instances, bom, bomHeader,
  sourcing, features, variables, shots, errors, studiedFrom: opts.copyOf ? opts.url : null, hiddenOffRobot: opts.hiddenOffRobot });
writeFileSync(join(studyDir, "study.json"), JSON.stringify(record, null, 1) + "\n");
await browser.close().catch(() => {});
console.log(JSON.stringify({ ok: errors.length === 0, key: opts.key, tabs: tabs.length, instances: instances.length,
  bomRows: bom.length, parts: sourcing?.parts ?? null, materialColumn: sourcing?.materialColumn ?? false,
  linked: instances.filter((i) => i.linked).map((i) => i.name), shots: shots.length, errors }, null, 1));
