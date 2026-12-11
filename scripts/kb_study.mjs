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
import { parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug } from "./lib/study.mjs";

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

/** Wait until the document tabs exist and graphics stop refining (bounded). */
async function settle(maxMs = 90000) {
  await page.waitForSelector("tab-list-item.os-tab-bar-tab", { timeout: maxMs });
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
  type: /assembly/i.test(t.getAttribute("data-icon-src") ?? "") ? "assembly"
    : /part/i.test(t.getAttribute("data-icon-src") ?? "") ? "partstudio" : (t.getAttribute("data-icon-src") ?? "other"),
})));

function elementUrl(eid) {
  const m = page.url().match(/^(https:\/\/[^/]+\/documents\/[0-9a-f]{24}\/[wvm]\/[0-9a-f]{24})/);
  if (!m) throw new Error(`not on a document workspace: ${page.url()}`);
  return `${m[1]}/e/${eid}`;
}

async function openElement(eid) {
  if (!page.url().includes(`/e/${eid}`)) await page.goto(elementUrl(eid));
  await settle();
}

/** Screenshots of the graphics area (minus the bottom toolbar) in the given views. */
async function shoot(subject, views) {
  const out = [];
  await page.keyboard.press("Escape");
  const box = await page.locator("canvas").first().boundingBox();
  if (!box) throw new Error("no graphics canvas");
  for (const view of views) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.press(VIEWS[view]);
    await page.waitForTimeout(1500);
    await page.keyboard.press("f");
    await page.waitForTimeout(2500);
    await page.mouse.move(Math.max(box.x - 120, 5), box.y + box.height - 40);
    await page.waitForTimeout(700);
    const file = join(shotDir, `${slug(subject)}-${view}.png`);
    await page.screenshot({ path: file, clip: { x: box.x, y: box.y, width: box.width, height: Math.max(box.height - 100, 100) } });
    out.push({ file: relative(REPO_ROOT, file), view, subject });
  }
  return out;
}

const readInstances = () => page.evaluate(() =>
  [...document.querySelectorAll(".ns-assembly-instance-row .assemblyTreeName")].map((e) => e.textContent.trim())
    .filter((n) => /<\d+>$/.test(n)));

async function readBom() {
  const tool = page.locator('div.tool[data-bs-original-title="Bill of Materials"]').first();
  await tool.click();
  await page.waitForSelector("os-table.os-bom-table", { timeout: 30000 });
  await page.waitForTimeout(3000);
  await page.selectOption("select.bom-type-selector", { label: "Structured" }).catch((e) => note("bom structured", e));
  await page.waitForTimeout(2500);
  try {
    await page.locator("a.os-table-more-button-control").first().click();
    await page.waitForTimeout(700);
    await page.locator(".dropdown-menu").getByText("Expand all", { exact: true }).first().click();
    await page.waitForTimeout(3000);
  } catch (e) { note("bom expand", e); await page.keyboard.press("Escape"); }
  const headers = () => page.evaluate(() => [...document.querySelectorAll("os-table.os-bom-table .os-th")].map((h) => h.innerText.trim()));
  if (!(await headers()).some((h) => /^name$/i.test(h))) {
    try {
      await page.locator(".add-bom-column").first().click();
      await page.waitForTimeout(700);
      await page.locator(".os-add-property-dropdown span").filter({ hasText: /^Name$/ }).first().click();
      await page.waitForTimeout(1500);
    } catch (e) { note("bom name column", e); await page.keyboard.press("Escape"); }
  }
  const header = await headers();
  const read = () => page.evaluate(() => {
    const groups = [...document.querySelectorAll("os-table.os-bom-table .os-tbody")];
    const per = groups.map((g) => [...g.querySelectorAll(".os-tr")].map((tr) => [...tr.querySelectorAll(".os-td")]
      .map((td) => { const i = td.querySelector("input"); return (i ? i.value : td.innerText).trim(); })));
    const n = Math.max(0, ...per.map((r) => r.length));
    return Array.from({ length: n }, (_, i) => per.flatMap((g) => g[i] || []));
  });
  const rows = new Map();
  for (let i = 0; i < 300; i++) {
    for (const r of await read()) rows.set(r[0], r);
    const done = await page.evaluate(() => {
      const s = document.querySelector("div.tables-container");
      if (!s) return true;
      const before = s.scrollTop;
      s.scrollTop += s.clientHeight * 0.8;
      return s.scrollTop === before;
    });
    await page.waitForTimeout(300);
    if (done) { for (const r of await read()) rows.set(r[0], r); break; }
  }
  await tool.click().catch(() => {});  // close the panel so the canvas is full width again
  await page.waitForTimeout(1500);
  return normalizeBomRows([...rows.values()], header);
}

async function contextMenu(clickTarget, item) {
  await clickTarget();
  await page.waitForTimeout(700);
  const entry = page.locator(MENU).getByText(item, { exact: true }).first();
  if (!(await entry.count())) { await page.keyboard.press("Escape"); return false; }
  await entry.click();
  await page.waitForTimeout(1500);
  return true;
}

async function isolatedShots(name) {
  const row = page.locator(".ns-assembly-instance-row .assemblyTreeName").filter({ hasText: name }).first();
  if (!(await contextMenu(() => row.click({ button: "right" }), "Hide other instances"))) throw new Error("no Hide other instances");
  const shots = await shoot(name.replace(/\s*<\d+>$/, ""), ["iso", "front"]);
  const box = await page.locator("canvas").first().boundingBox();
  const restored = await contextMenu(() => page.mouse.click(box.x + 20, box.y + box.height - 130, { button: "right" }),
    "Show all instances");
  if (!restored) { await page.reload(); await settle(); }  // never "Show all": it also shows every mate connector
  return shots;
}

let tabs = [], instances = [], bom = [], shots = [], mainAssembly = null;
const features = {};
try {
  if (!page.url().startsWith(opts.url.split("?")[0])) await page.goto(opts.url);
  await settle();
  tabs = await readTabs();
  const urlEid = opts.url.match(/\/e\/([0-9a-f]{24})/)?.[1];
  const main = tabs.find((t) => t.eid === urlEid && t.type === "assembly") ?? pickMainAssembly(tabs);
  if (main) {
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    shots.push(...await shoot("main", ["iso", "front", "right", "top"]));
    try { bom = await readBom(); } catch (e) { note("bom", e); }
    for (const name of instances.slice(0, opts.maxElements)) {
      try { shots.push(...await isolatedShots(name)); } catch (e) { note(`isolate ${name}`, e); }
    }
  } else {
    note("main", "no assembly tab; studying Part Studios only");
  }
  for (const tab of tabs.filter((t) => t.eid !== main?.eid && t.type !== "other").slice(0, opts.maxElements)) {
    try {
      await openElement(tab.eid);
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

const record = studyRecord({ url: opts.url, key: opts.key, tabs, mainAssembly, instances, bom, features, variables: [],
  shots, errors });
writeFileSync(join(studyDir, "study.json"), JSON.stringify(record, null, 1) + "\n");
await browser.close().catch(() => {});
console.log(JSON.stringify({ ok: errors.length === 0, key: opts.key, tabs: tabs.length, instances: instances.length,
  bomRows: bom.length, shots: shots.length, errors }, null, 1));
