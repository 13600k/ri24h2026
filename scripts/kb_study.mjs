#!/usr/bin/env node
// Browser-only study of one Onshape robot document for the FRC CAD reference KB. Makes 0 Onshape API calls.
// Supervised use: one robot per run, at most 5 per session, exemplars or robots a current design needs only.
// Start Chrome first: sh scripts/onshape-browser.sh
//
//   node scripts/kb_study.mjs --url <onshape document url> --key <team-year[-suffix]> [--max-elements N]
//        [--copy-of <original url>] [--hidden-off-robot] [--max-code N] [--max-linked N] [--max-per-linked N]
//
// One sweep reads: instances with their badges (errors, linked, floating), whole-robot shots (zoom-to-fit, and framed
// on the drivetrain so camera field-of-view bodies can't dwarf the robot), the structured BOM with Name, Material and
// (when offered) Mass and Appearance, isolated and context shots, every Part Studio's feature list and Show code in
// this document and in the linked team documents (caps --max-code, --max-linked), then derives made vs bought,
// materials, processes, origins, duplicates, numbering, hardware and a caveats list (scripts/lib/study.mjs finishStudy).
// Writes kb/studies/<key>/study.json and kb/media/studies/<key>/*.png, prints a JSON summary with the caveats.
// Then write kb/studies/<key>/notes.md and run: uv run scripts/kb.py ingest study <key>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { connect, REPO_ROOT } from "./lib/browser.mjs";
import { parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug, needsReconnect, joinBomGroups, contentBox, isEditableWorkspace,
  tabType, orderTabs, parseInstanceTitle, classifyBom, markOffRobot, uniqueSlug, finishStudy, pickChassisInstance, linkedTargets,
  contextTargets, isOwnDocument, excludedInstances, parseNotesHeader, featureListIncomplete, wrapperOf, isTabFolder } from "./lib/study.mjs";
import { featureUsage } from "./lib/study_insights.mjs";
import { readShowCode } from "./lib/showcode.mjs";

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

/** Tabs, with the elements inside tab folders one level down, tagged `folder` (3005-2025's elevator keeps its Part
 *  Studios in TOWER and STAGE 1-3; 5460 in "Chassis - 1XX"). A folder's click shows only its contents, so the page
 *  is reloaded after each. Import folders ("CAD Imports") hold no features and are skipped. */
async function readTabsWithFolders() {
  const top = await readTabs();
  const out = [...top];
  const home = page.url();
  for (const f of top.filter((t) => isTabFolder(t))) {
    try {
      await page.locator(`tab-list-item[data-id="${f.eid}"]`).first().click({ timeout: 10000 });
      await page.waitForTimeout(2500);
      const inside = (await readTabs()).filter((t) => !top.some((x) => x.eid === t.eid));
      out.push(...inside.map((t) => ({ ...t, folder: f.name })));
      f.opened = true;
    } catch (e) { note(`folder ${f.name}`, e); }
    await page.goto(home);
    await settle(45000);
  }
  return out;
}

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
/** Shots a --only shots run keeps: zoom-to-fit, context and Part Studio tab shots (it re-takes robot and isolated ones). */
const keptShot = (s) => s.subject === "main" || /^(context|tab) /.test(s.subject);

async function shoot(subject, views, { frame = null } = {}) {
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
    if (frame) await frame(); else await page.keyboard.press("f");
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

// Top-level instances with their state; the name tooltip carries "(Suppressed)", "(Hidden)", "(Rigid)". The row's
// other tooltips are badges: "Subassembly contains mate error", "Versioned assembly from other document", "Has
// degrees of freedom", in-context "Context 1"; an error overlay marks a broken or failing instance.
/** Top-level instances with their state, badges and error text. The tree is virtualised (about 45 rows exist at a
 *  time) and expanded subassemblies push later rows down, so it is scrolled through (469's last rows were lost). */
async function readInstances() {
  const grab = (scroll) => page.evaluate((scroll) => {
    const all = [...document.querySelectorAll(".ns-assembly-instance-row")];
    let box = all[0]?.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (box && scroll === "top") box.scrollTop = 0;
    if (box && scroll === "down") box.scrollTop += box.clientHeight * 0.7;
    const rows = all.filter((r) => r.classList.contains("is-on-root")).map((r) => {
      const name = r.querySelector(".assemblyTreeName")?.textContent.trim() ?? "";
      const tips = [...r.querySelectorAll("[title], [data-bs-original-title]")]
        .map((e) => (e.getAttribute("data-bs-original-title") || e.getAttribute("title") || "").trim()).filter(Boolean);
      const title = tips.find((t) => /<\d+>/.test(t)) || name;
      // A failing instance's name tooltip carries the reason: "Faaaa <1> has error: Failed to resolve instance."
      const errorText = tips.map((t) => /\bhas errors?:\s*(.+)$/i.exec(t)?.[1]).find(Boolean) ?? null;
      return { id: r.getAttribute("data-id"), title, badges: [...new Set(tips.filter((t) => t !== title && !/<\d+>/.test(t)))],
        error: Boolean(r.querySelector(".error-overlay")), errorText };
    }).filter((x) => /<\d+>/.test(x.title));
    return { rows, atEnd: !box || box.scrollTop + box.clientHeight >= box.scrollHeight - 2 };
  }, scroll);
  const seen = new Map();
  let at = await grab("top");
  await page.waitForTimeout(300);
  at = await grab(null);
  for (let i = 0; ; i++) {
    for (const r of at.rows) if (!seen.has(r.id ?? r.title)) seen.set(r.id ?? r.title, r);
    if (at.atEnd || i >= 40) break;
    await grab("down");
    await page.waitForTimeout(400);
    at = await grab(null);
  }
  await grab("top");
  return [...seen.values()].map((x) => ({ ...parseInstanceTitle(x.title), badges: x.badges, error: x.error,
    ...(x.errorText ? { errorText: x.errorText } : {}), linked: x.badges.some((b) => /from other document/i.test(b)) }));
}

/** One level of the instance tree under each visible top-level subassembly: [{parent, name, hidden, suppressed,
 *  rigid, linkedUrl}]. Owners hide parts inside subassemblies too, and a part hidden at the top level can still be
 *  shown inside another (469: DTN4481 inside SHT0000). A subassembly found under two parents (or also at the top
 *  level) gets its linked source, so a duplicate can be told from two designs sharing a name: the same element in
 *  every copy is one part inserted twice (469's SHT2000 Turret, the user, 2026-12-12). */
async function readNested(instances) {
  const out = [];
  const visible = new Set(instances.filter((i) => !i.hidden && !i.suppressed).map((i) => i.name));
  // The expander answers a full pointer and mouse sequence, not a bare DOM click (2026-12-12); events are sent to the
  // element itself, since the virtualised tree may have scrolled the row out of view. Expansion persists between
  // visits: only a closed row is opened, and closed again after.
  // The tree is virtualised (about 45 rows exist at a time), so a big subassembly's children are read by scrolling
  // through and merging the windows in order (469: SHT4000_V2 has 140+ children; the turret is near the end).
  const windowOf = (scroll) => page.evaluate((scroll) => {
    const all = [...document.querySelectorAll(".ns-assembly-instance-row")];
    let box = all[0]?.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    if (box && scroll === "top") box.scrollTop = 0;
    if (box && scroll === "down") box.scrollTop += box.clientHeight * 0.7;
    const rows = all.map((r) => {
      const tips = [...r.querySelectorAll("[title], [data-bs-original-title]")].map((e) => e.getAttribute("data-bs-original-title") || e.getAttribute("title") || "");
      const exp = r.querySelector(".node-expander");
      return { id: r.getAttribute("data-id"), title: tips.find((x) => /<\d+>/.test(x)) ?? "", root: r.classList.contains("is-on-root"),
        leaf: !exp || exp.classList.contains("is-leaf") };
    });
    return { rows, atEnd: !box || box.scrollTop + box.clientHeight >= box.scrollHeight - 2 };
  }, scroll);
  const treeRows = async () => {
    const order = [], seen = new Set();
    await windowOf("top");
    await page.waitForTimeout(300);
    for (let i = 0; i < 60; i++) {
      const w = await windowOf(null);
      for (const r of w.rows) if (r.id && !seen.has(r.id)) { seen.add(r.id); order.push(r); }
      if (w.atEnd) break;
      await windowOf("down");
      await page.waitForTimeout(400);
    }
    return order;
  };
  // Row ids are instance paths ("ME5j…" and its child "ME5j….MRz2…"), so a parent's children are the rows one segment
  // below its id, wherever the scrolled windows put them.
  const kidsOf = async (id) => (await treeRows()).filter((r) => r.id.startsWith(`${id}.`) && !r.id.slice(id.length + 1).includes(".") &&
    /<\d+>/.test(r.title));
  // Scrolls until the row with this data-id is rendered (for a right-click on it).
  const showRow = async (id) => {
    await windowOf("top");
    await page.waitForTimeout(300);
    for (let i = 0; i < 60; i++) {
      const w = await windowOf(null);
      if (w.rows.some((r) => r.id === id)) return true;
      if (w.atEnd) return false;
      await windowOf("down");
      await page.waitForTimeout(400);
    }
    return false;
  };
  // A row scrolled out of the virtualised tree does not exist, so it is brought into view before its expander gets
  // the events (2026-12-12: toggles after a scrolled read went nowhere and parents were read as empty).
  const isOpen = (id) => page.evaluate((id) => document.querySelector(`.ns-assembly-instance-row[data-id="${id}"]`)?.classList.contains("ns-assembly-expanded") ?? null, id);
  const toggle = async (id) => {
    await showRow(id);
    await page.evaluate((id) => {
      const e = document.querySelector(`.ns-assembly-instance-row[data-id="${id}"] .node-expander`);
      for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) e?.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
    }, id);
  };
  const trace = process.env.KB_TRACE ? (...a) => console.error("[nested]", ...a) : () => {};
  const expanded = async (p, fn) => {
    await showRow(p.id);
    const wasOpen = await isOpen(p.id);
    if (!wasOpen) {
      await toggle(p.id);
      await waitUntil(isOpen, p.id, { timeout: 5000 });
      await waitUntil((id) => document.querySelector(`.ns-assembly-instance-row[data-id^="${id}."]`) !== null, p.id, { timeout: 5000 });
      await page.waitForTimeout(400);
    }
    try { return await fn(); } finally {
      if (!wasOpen) {
        for (let k = 0; k < 2 && (await showRow(p.id), await isOpen(p.id)); k++) { await toggle(p.id); await page.waitForTimeout(600); }
        if (await isOpen(p.id)) note(`nested ${p.name}`, new Error("left expanded"));
      }
      trace(p.name, { wasOpen, nowOpen: await isOpen(p.id) });
      await windowOf("top");
    }
  };
  // Parents come from a scrolled read too: one expanded subassembly pushes the later top-level rows out of the
  // rendered window (469, 2026-12-12: an open SHT1100 hid Hopper, DTN3339, DTN3647, kevin shi and INT_1000).
  const parents = (await treeRows()).filter((r) => r.root && !r.leaf && /<\d+>/.test(r.title))
    .map((r) => ({ ...r, name: parseInstanceTitle(r.title).name })).filter((r) => visible.has(r.name)).slice(0, 60);
  const leafOf = new Map();
  for (const p of parents) {
    try {
      const kids = await expanded(p, () => kidsOf(p.id));
      trace(p.name, "children", kids.length);
      for (const k of kids) {
        const t = parseInstanceTitle(k.title);
        leafOf.set(`${p.name}|${t.name}`, k.leaf);
        out.push({ parent: p.name, name: t.name, ...(t.hidden ? { hidden: true } : {}), ...(t.suppressed ? { suppressed: true } : {}), ...(t.rigid ? { rigid: true } : {}) });
      }
    } catch (e) { note(`nested ${p.name}`, e); }
  }
  // Second pass: linked sources of subassemblies repeated under several parents, or also placed at the top level.
  const base = (n) => n.replace(/\s*<\d+>\s*$/, "");
  const tops = new Set(instances.map((i) => base(i.name)));
  const under = new Map();
  for (const n of out) if (!leafOf.get(`${n.parent}|${n.name}`) && !n.suppressed) {
    if (!under.has(base(n.name))) under.set(base(n.name), new Set());
    under.get(base(n.name)).add(n.parent);
  }
  const repeated = new Set([...under].filter(([n, ps]) => ps.size > 1 || tops.has(n)).map(([n]) => n));
  let looked = 0;
  for (const p of parents.filter((x) => out.some((n) => n.parent === x.name && repeated.has(base(n.name))))) {
    // (expanded() reads the open state itself; p.open from the scan is not used.)
    if (looked >= 12) break;
    try {
      await expanded(p, async () => {
        for (const k of await kidsOf(p.id)) {
          const t = parseInstanceTitle(k.title);
          const entry = out.find((n) => n.parent === p.name && n.name === t.name);
          if (!entry || !repeated.has(base(t.name)) || looked >= 12) continue;
          looked += 1;
          if (!(await showRow(k.id))) continue;
          await page.locator(`.ns-assembly-instance-row[data-id="${k.id}"]`).first().scrollIntoViewIfNeeded().catch(() => {});
          await page.evaluate(() => { window.__kbOpened = []; window.open = (u) => { window.__kbOpened.push(String(u)); return null; }; });
          const row = page.locator(`.ns-assembly-instance-row[data-id="${k.id}"] .assemblyTreeName`).first();
          if (await contextMenu(() => row.click({ button: "right" }), "Open linked document")) {
            const url = await page.evaluate(() => window.__kbOpened.at(-1) ?? null);
            if (url) entry.linkedUrl = url;
          }
        }
      });
    } catch (e) { note(`nested source ${p.name}`, e); }
  }
  return out;
}

/** Polls `fn` in the page from Node until it returns true, or `timeout` ms pass. page.waitForFunction polls inside the
 *  page, and Chrome throttles a long-hidden page's timers to about one a minute, so its checks never come (469 and
 *  3005 BOMs, 2026-12-12: "no child rows" after 60 s with the rows there). */
async function waitUntil(fn, arg, { timeout = 10000, every = 500 } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(fn, arg).catch(() => false)) return true;
    await page.waitForTimeout(every);
  }
  return false;
}

async function readBom() {
  const tool = page.locator('div.tool[data-bs-original-title="Bill of Materials"], ' +
    '[data-automation="content-pane-toggle-bom-table-button"]').first();
  if (!(await tool.count())) throw new Error("no BOM in this view (public documents offer none)");
  // The button toggles the panel, and the panel can still be open from an earlier visit (1678-2025, 2026-12-13).
  if (!(await page.locator("os-table.os-bom-table").filter({ visible: true }).count())) await tool.click();
  await page.waitForSelector("os-table.os-bom-table", { timeout: 30000 });
  await page.waitForTimeout(3000);
  const headers = () => page.evaluate(() => [...document.querySelectorAll("os-table.os-bom-table .os-th")].map((h) => h.innerText.trim()));
  // Name tells team parts apart; Material is what the team assigned. Version views may refuse new columns (they
  // refused Name in 469-2026): the error is noted and sourcing.materialColumn says whether materials were readable.
  // What the Add-column list offers is recorded (bomColumnsOffered); Mass and Appearance are added when offered, and so
  // is Quantity, which a team's BOM template can leave out (1706-2026: every row then read as one piece).
  let offered = [];
  try {
    if (!(await page.locator(".os-add-property-dropdown span").filter({ visible: true }).count())) {
      await page.locator(".add-bom-column").filter({ visible: true }).first().click();
      await page.waitForTimeout(700);
    }
    offered = [...new Set((await page.locator(".os-add-property-dropdown span").filter({ visible: true }).allInnerTexts())
      .map((t) => t.trim()).filter(Boolean))];
  } catch (e) { note("bom columns offered", e); }
  const has = (label) => offered.some((o) => o.toLowerCase() === label.toLowerCase());
  for (const label of ["Name", "Material", ...["Quantity", "Mass", "Appearance"].filter(has)]) {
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
      const shown = () => waitUntil((l) => [...document.querySelectorAll("os-table.os-bom-table .os-th")]
        .some((h) => h.innerText.trim().toLowerCase() === l), label.toLowerCase(), { timeout: 8000 });
      if (!(await shown())) {
        await tool.click();
        await page.waitForTimeout(1500);
        await tool.click();
        await page.waitForSelector("os-table.os-bom-table", { timeout: 30000 });
        if (!(await shown())) throw new Error(`${label} column did not appear`);
      }
    } catch (e) { note(`bom ${label.toLowerCase()} column`, e); await page.keyboard.press("Escape"); }
  }
  // The Add-column dropdown stays open and would swallow the next menu (it blocked "Expand all", 2026-12-11): a click
  // on its button closes it.
  if (await page.locator(".os-add-property-dropdown span").filter({ visible: true }).count()) {
    await page.locator(".add-bom-column").filter({ visible: true }).first().click().catch(() => {});
    await page.waitForTimeout(700);
  }
  // Structure and expansion come after the columns: reopening the panel for a late column would reset them.
  await page.selectOption("select.bom-type-selector", { label: "Structured" }).catch((e) => note("bom structured", e));
  await page.waitForTimeout(2500);
  try {
    // The table's scroll container overlaps this header button, so a pointer click never lands: use a DOM click.
    const rowCount = () => page.evaluate(() => document.querySelectorAll("os-table.os-bom-table .os-tr").length);
    const before = await rowCount();
    // Open the more-menu only when it is closed: clicking its button on an open menu closes it, and the click on
    // "Expand all" then timed out (1678-2025, 2026-12-13). Click the visible item, and try once more.
    const menuOpen = () => page.evaluate(() => [...document.querySelectorAll(".dropdown-menu")]
      .some((m) => /Expand\s+all/.test(m.textContent) && m.offsetWidth));
    for (let attempt = 0; ; attempt++) {
      if (!(await menuOpen())) {
        await page.evaluate(() => document.querySelector("a.os-table-more-button-control").click());
        await page.waitForTimeout(700);
      }
      try {
        await page.locator(".dropdown-menu").getByText("Expand all", { exact: true }).filter({ visible: true }).first().click({ timeout: 5000 });
        break;
      } catch (e) { if (attempt) throw e; }
    }
    // Expansion can take many seconds (with Mass and Appearance columns, 469's took over 5 s): wait until rows are
    // added. (A test on item numbers in the cells never matched in practice, though the rows were there.)
    // A BOM with no subassemblies never grows; the caveat "BOM not expanded" catches one that should have.
    const grew = await waitUntil((n) => document.querySelectorAll("os-table.os-bom-table .os-tr").length > n, before, { timeout: 30000 });
    await page.waitForTimeout(grew ? 2000 : 0);
  } catch (e) { note("bom expand", e); await page.keyboard.press("Escape"); }
  const header = await headers();
  const read = () => page.evaluate(() => [...document.querySelectorAll("os-table.os-bom-table .os-tbody")].map((g) =>
    [...g.querySelectorAll(".os-tr")].map((tr) => ({ id: tr.getAttribute("data-id"), cells: [...tr.querySelectorAll(".os-td")]
      .map((td) => {
        const i = td.querySelector("input");
        const text = (i ? i.value : td.innerText).trim();
        if (text) return text;
        const swatch = td.querySelector("[style*='background']");  // Appearance shows a colour swatch, no text
        return swatch ? swatch.style.backgroundColor || "" : "";
      }) }))));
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
  return { rows: classifyBom(normalizeBomRows([...rows.values()], header)), header, offered };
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
  inst.linked = inst.linked || menu.some((t) => /Open linked document/i.test(t));
  return shoot(inst.name, ["iso", "front"]);  // uniqueSlug drops "<1>" from file names, keeps same-named instances apart
}

/** Back to the owner's visibility after the isolated shots: show all, then hide again what was hidden (with a
 *  wrapper expanded, its hidden children too). */
async function restoreVisibility(instances, hiddenKids = []) {
  const box = await page.locator("canvas").first().boundingBox();
  // Right-click empty canvas for "Show all instances"; never the toolbar's "Show all", which also shows mate connectors.
  // The model can cover any one spot (359-2026: the whole robot isolated, full-screen window), so try a few.
  const spots = [[20, box.height - 130], [20, 60], [box.width / 2, box.height - 110], [box.width - 220, box.height - 130], [box.width - 220, 220]];
  let shown = false;
  for (const [x, y] of spots) {
    if ((shown = await contextMenu(() => page.mouse.click(box.x + x, box.y + y, { button: "right" }), "Show all instances"))) break;
  }
  if (!shown) {
    note("restore visibility", "no Show all instances");
    return;
  }
  for (const inst of [...instances.filter((i) => i.hidden && !i.suppressed), ...hiddenKids]) {
    if (!(await contextMenu(() => instanceRow(inst.name).click({ button: "right" }), "Hide"))) note(`restore ${inst.name}`, "no Hide");
  }
}

/** Opens or closes a top-level tree row by its instance name; true if it changed. The expander answers a pointer and
 *  mouse event sequence, not a bare click (see readNested). */
async function setExpanded(name, open) {
  const id = await page.evaluate((name) => [...document.querySelectorAll(".ns-assembly-instance-row")]
    .find((r) => r.querySelector(".assemblyTreeName")?.textContent.includes(name))?.getAttribute("data-id") ?? null, name);
  if (!id) throw new Error(`no tree row for ${name}`);
  const state = (id) => document.querySelector(`.ns-assembly-instance-row[data-id="${id}"]`)?.classList.contains("ns-assembly-expanded") ?? false;
  if ((await page.evaluate(state, id)) === open) return false;
  await page.evaluate((id) => {
    const e = document.querySelector(`.ns-assembly-instance-row[data-id="${id}"] .node-expander`);
    for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) e?.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
  }, id);
  await waitUntil(({ id, open }) => (document.querySelector(`.ns-assembly-instance-row[data-id="${id}"]`)?.classList.contains("ns-assembly-expanded") ?? false) === open,
    { id, open }, { timeout: 5000 });
  await page.waitForTimeout(800);
  return true;
}

/** The framed whole-robot shots, then iso and front shots of each top-level instance on its own, then the owner's
 *  visibility put back. A robot wrapped in one subassembly (359-2026: "Main") is framed on, and isolated by, the
 *  wrapper's children, with the wrapper expanded in the tree meanwhile and closed again after. */
async function subsystemShots(instances, nested, bom) {
  const out = [];
  const wrapper = wrapperOf(instances, nested);
  const opened = wrapper ? await setExpanded(wrapper.name, true).catch((e) => { note(`expand ${wrapper.name}`, e); return false; }) : false;
  try {
    const chassis = pickChassisInstance(wrapper ? wrapper.children : instances, bom);
    if (chassis) {
      try { await ensureConnected(); out.push(...await shoot("robot", ["iso", "front", "right", "top"], { frame: () => zoomToInstance(chassis.name, { clear: true, out: 5 }) })); }
      catch (e) { note("robot framing", e); }
    } else note("robot framing", "no drivetrain-like instance; main-* shots only");
    // With --hidden-off-robot, hidden instances never went on the robot: no isolated shots for them.
    const targets = [...instances.filter((i) => !i.suppressed && !(opts.hiddenOffRobot && i.hidden)), ...(wrapper?.children ?? [])];
    for (const inst of targets.slice(0, opts.maxElements)) {
      try { await ensureConnected(); out.push(...await isolatedShots(inst)); } catch (e) { note(`isolate ${inst.name}`, e); }
    }
    const hiddenKids = wrapper ? nested.filter((n) => n.parent === wrapper.name && n.hidden && !n.suppressed) : [];
    try { await ensureConnected(); await restoreVisibility(instances, hiddenKids); } catch (e) { note("restore visibility", e); }
  } finally {
    if (opened) await setExpanded(wrapper.name, false).catch((e) => note(`collapse ${wrapper.name}`, e));
  }
  return out;
}

/** Select an instance (clearing any earlier selection) and zoom to it; with `clear`, drop the highlight afterwards
 *  and zoom out a few steps (robot framing). */
async function zoomToInstance(name, { clear = false, out = 0 } = {}) {
  const row = instanceRow(name);
  await contextMenu(() => row.click({ button: "right" }), "Clear selection");
  await row.click();
  await page.waitForTimeout(500);
  if (!(await contextMenu(() => row.click({ button: "right" }), "Zoom to selection"))) throw new Error(`no Zoom to selection for ${name}`);
  if (clear) await contextMenu(() => row.click({ button: "right" }), "Clear selection");
  const box = await page.locator("canvas").first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < out; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(250); }  // positive = zoom out (checked 2026-12-12)
}

/** The URL "Open linked document" would open (window.open is stubbed, so no tab opens): /documents/<did>/v/<vid>/e/<eid>. */
async function linkedUrlOf(inst) {
  await page.evaluate(() => { window.__kbOpened = []; window.open = (u) => { window.__kbOpened.push(String(u)); return null; }; });
  if (!(await contextMenu(() => instanceRow(inst.name).click({ button: "right" }), "Open linked document"))) return null;
  return page.evaluate(() => window.__kbOpened.at(-1) ?? null);
}

/** The open Part Studio's feature list, then "Parts (n)" and the part names. It renders a while after the page (and
 *  after Show code reloads it), and "Parts (0)" can show before the studio regenerates: wait until the list holds a
 *  parts folder and stops growing (3005-2024 read 28 empty lists). The feature tree and the parts list are separate
 *  panes, each virtualised (about 45 rows exist at a time), so each is scrolled through and read on its own. */
async function featureListOf() {
  const step = (scroll) => page.evaluate((scroll) => {
    const boxOf = (el) => {
      let b = el.parentElement;
      while (b && !(b.scrollHeight > b.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(b).overflowY))) b = b.parentElement;
      return b;
    };
    const boxes = [], panes = [];
    for (const l of document.querySelectorAll(".os-list-item-label")) {
      const b = boxOf(l);
      let k = boxes.indexOf(b);
      if (k < 0) { boxes.push(b); panes.push([]); k = boxes.length - 1; }
      const t = l.innerText.trim();
      if (t) panes[k].push(t);
    }
    for (const b of boxes) {
      if (b && scroll === "top") b.scrollTop = 0;
      if (b && scroll === "down") b.scrollTop += b.clientHeight * 0.7;
    }
    return panes.map((items, k) => ({ items, atEnd: !boxes[k] || boxes[k].scrollTop + boxes[k].clientHeight >= boxes[k].scrollHeight - 2 }));
  }, scroll);
  await page.waitForSelector(".os-list-item-label", { timeout: 30000 }).catch(() => null);
  let first = [], last = -1;
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(1000);
    first = await step("top");
    const all = first.flatMap((p) => p.items);
    const parts = all.map((t) => /^parts \((\d+)\)$/i.exec(t)?.[1]).find((n) => n !== undefined);
    if (parts !== undefined && all.length === last && (Number(parts) > 0 || i >= 8)) break;  // settled
    last = all.length;
  }
  const panes = first.map((p) => [...p.items]);
  for (let i = 0, at = first; i < 40 && at.some((p) => !p.atEnd); i++) {
    await step("down");
    await page.waitForTimeout(400);
    at = await step(null);
    at.forEach((p, k) => { for (const t of p.items) if (!(panes[k] ??= []).includes(t)) panes[k].push(t); });
  }
  await step("top");
  // The parts pane last, after every feature.
  const partsPane = panes.findIndex((p) => p.some((t) => /^parts \(\d+\)$/i.test(t)));
  return [...panes.filter((_, k) => k !== partsPane).flat(), ...(partsPane >= 0 ? panes[partsPane] : [])].slice(0, 800);
}

let catalog = {};
try { const c = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "catalog", "features.json"), "utf8")); catalog = c.features ?? c; }
catch (e) { note("features catalog", e); }

/** Show code of one Part Studio in the open document, parsed (the text itself is not kept). */
async function readCode(studio, eid, doc) {
  if (code.length >= opts.maxCode) return false;
  const entry = { studio, doc, eid };
  try {
    entry.usage = featureUsage(await readShowCode(page, elementUrl(eid)), catalog);
  } catch (e) { entry.error = String(e?.message ?? e).split("\n")[0]; }
  // The feature list shows even where Show code doesn't (a view-only link share; 5940-2025, 2026-12-13).
  try {
    if (!page.url().includes(`/e/${eid}`)) await page.goto(elementUrl(eid));
    if (!features[studio]) features[studio] = await featureListOf();
  } catch (e) { entry.listError = String(e?.message ?? e).split("\n")[0]; }
  code.push(entry);
  return true;
}

// A restudy keeps the instances its notes already label "excluded" off the robot (and out of linked visits).
let excluded = [];
try { excluded = excludedInstances(parseNotesHeader(readFileSync(join(studyDir, "notes.md"), "utf8"))); } catch { /* new study */ }

let tabs = [], instances = [], bom = [], bomHeader = [], shots = [], variables = [], mainAssembly = null;
let bomColumnsOffered = [], nestedInstances = [];
const features = {}, code = [], linkedDocs = [];
const folderTabs = [], folderStudios = new Map();
try {
  // A lapsed session still opens public and link-shared documents, but with a reduced UI: no Show code, Properties or
  // Applications (3005-2025-block read no code on 2026-12-14). The sign-in page sends a live session on to documents.
  await page.goto("https://cad.onshape.com/signin", { waitUntil: "domcontentloaded" });
  if (!(await page.waitForURL(/^https:\/\/cad\.onshape\.com\/documents/, { timeout: 15000 }).then(() => true, () => false))) {
    await browser.close().catch(() => {});
    console.error("not signed in to Onshape: run node scripts/onshape_login.mjs, then study again.");
    process.exit(2);
  }
  if (!page.url().startsWith(opts.url.split("?")[0])) await page.goto(opts.url);
  await settle();
  // A private copy (--copy-of) or a document in our registry is ours to change; anyone else's editable workspace is refused.
  let registry = null;
  try { registry = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "registry.json"), "utf8")); } catch { /* treated as not ours */ }
  if (!opts.copyOf && !isOwnDocument(opts.url, registry) && isEditableWorkspace(page.url(), await toolTitles())) {
    await browser.close().catch(() => {});
    console.error("refusing: this is an editable workspace, and a study's view changes (hidden instances, BOM " +
      "columns) could persist for its owners. Open a version (Versions and history) and pass its /v/ URL.");
    process.exit(2);
  }
  await page.evaluate(() => document.querySelectorAll(".model-flyout-versions-history [class*='close'], " +
    ".document-panel [class*='close-button']").forEach((b) => b.offsetWidth && b.click()));
  tabs = opts.only ? await readTabs() : await readTabsWithFolders();
  // Two tabs can share a name (469 has two "Deflector Plate" Part Studios): label repeats "Name (2)".
  const seenNames = new Map();
  for (const t of tabs) {
    const n = (seenNames.get(t.name) ?? 0) + 1;
    seenNames.set(t.name, n);
    if (n > 1) t.name = `${t.name} (${n})`;
  }
  const urlEid = opts.url.match(/\/e\/([0-9a-f]{24})/)?.[1];
  const main = tabs.find((t) => t.eid === urlEid && t.type === "assembly") ?? pickMainAssembly(tabs);
  if (main && opts.only === "robot") {
    // Fix-up: re-take the drivetrain-framed whole-robot shots only (chassis picked from the saved BOM).
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    let savedBom = [];
    try { savedBom = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8")).bom ?? []; } catch { /* none */ }
    const chassis = pickChassisInstance(instances, savedBom);
    if (chassis) shots.push(...await shoot("robot", ["iso", "front", "right", "top"], { frame: () => zoomToInstance(chassis.name, { clear: true, out: 5 }) }));
    else note("robot framing", "no drivetrain-like instance");
  } else if (opts.only === "features") {
    // Fix-up: re-read the feature lists (features, then parts) of saved Part Studios whose list came back empty or cut short.
    const saved = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8"));
    const docUrl = (entry) => entry.doc === "main" ? opts.url : saved.linkedDocs?.find((d) => d.title === entry.doc)?.url;
    for (const entry of (saved.code ?? []).filter((c) => featureListIncomplete(saved.features?.[c.studio]))) {
      const base = docUrl(entry)?.match(/^(https:\/\/[^/]+\/documents\/[0-9a-f]{24}\/[wvm]\/[0-9a-f]{24})/)?.[1];
      if (!base || !entry.eid) { note(`features ${entry.studio}`, "no document URL saved"); continue; }
      try {
        await ensureConnected();
        await page.goto(`${base}/e/${entry.eid}`);
        await settle(45000);
        features[entry.studio] = await featureListOf();
      } catch (e) { note(`features ${entry.studio}`, e); }
    }
  } else if (opts.only === "folders") {
    // Fix-up: read the Part Studios inside tab folders, here and in the linked documents, that the run didn't see
    // (studies before 2026-12-14 read only the tab bar).
    const saved = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8"));
    const seen = new Set((saved.code ?? []).map((c) => `${c.doc}/${c.eid}`));
    const docs = [{ title: "main", url: opts.url }, ...(saved.linkedDocs ?? []).filter((d) => d.accessible)];
    for (const d of docs) {
      try {
        await ensureConnected();
        await page.goto(d.url);
        await settle(45000);
        const all = await readTabsWithFolders();
        if (d.title === "main") folderTabs.push(...all.filter((t) => t.folder));
        const fresh = all.filter((t) => t.folder && t.type === "partstudio" && !seen.has(`${d.title}/${t.eid}`));
        for (const st of fresh.slice(0, opts.maxPerLinked)) {
          if (!(await readCode(d.title === "main" ? st.name : `${d.title} › ${st.name}`, st.eid, d.title))) break;
        }
        if (d.title !== "main") folderStudios.set(d.title, all.filter((t) => t.folder && t.type === "partstudio").map((t) => t.name));
      } catch (e) { note(`folders ${d.title}`, e); }
    }
  } else if (opts.only === "code") {
    // Fix-up: re-read Show code for saved Part Studios whose code failed (a lapsed session, a slow menu) or was
    // parsed before the parser found calls nested after other blocks (features with no call; fixed 2026-12-14).
    const saved = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8"));
    const docUrl = (entry) => entry.doc === "main" ? opts.url : saved.linkedDocs?.find((d) => d.title === entry.doc)?.url;
    // A study made through a private copy saved the copy's element ids, and a copy's elements get new ids (469's Main,
    // 2026-12-14): find the main document's studios by tab name ("Deflector Plate (2)" for the second of a name).
    const byName = new Map();
    if (saved.studiedFrom) {
      const seen = new Map();
      for (const t of await readTabs()) {
        const n = (seen.get(t.name) ?? 0) + 1;
        seen.set(t.name, n);
        byName.set(n > 1 ? `${t.name} (${n})` : t.name, t.eid);
      }
    }
    for (const entry of (saved.code ?? []).filter((c) => c.error || c.usage?.features?.some((f) => !f.call || (/derive/i.test(f.call) && !f.derivedFrom)))) {
      const base = docUrl(entry)?.match(/^(https:\/\/[^/]+\/documents\/[0-9a-f]{24}\/[wvm]\/[0-9a-f]{24})/)?.[1];
      const eid = (entry.doc === "main" && byName.get(entry.studio)) || entry.eid;
      if (!base || !eid) { note(`code ${entry.studio}`, "no document URL saved"); continue; }
      try {
        await ensureConnected();
        code.push({ studio: entry.studio, doc: entry.doc, eid, usage: featureUsage(await readShowCode(page, `${base}/e/${eid}`), catalog) });
      } catch (e) { note(`code ${entry.studio}`, e); }
    }
  } else if (main && opts.only === "shots") {
    // Fix-up: re-take the framed robot shots and the isolated shots (a wrapper's children too), keeping the rest.
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    try { nestedInstances = await readNested(instances); } catch (e) { note("nested instances", e); }
    let savedStudy = {};
    try { savedStudy = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8")); } catch { /* none */ }
    // Kept shots keep their file names: the new isolated shots must not reuse "main" or "context-…".
    for (const s of (savedStudy.shots ?? []).filter((x) => keptShot(x))) uniqueSlug(s.subject, shotSlugs);
    shots.push(...await subsystemShots(instances, nestedInstances, savedStudy.bom ?? []));
  } else if (main && opts.only === "nested") {
    // Fix-up: re-read instances and one level of the tree (with linked sources of repeated subassemblies) only.
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    try { nestedInstances = await readNested(instances); } catch (e) { note("nested instances", e); }
  } else if (main && opts.only === "bom") {
    // Fix-up: re-read instances and the BOM only, and merge them into the saved study below.
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    try { nestedInstances = await readNested(instances); } catch (e) { note("nested instances", e); }
    try { await ensureConnected(); ({ rows: bom, header: bomHeader, offered: bomColumnsOffered } = await readBom()); } catch (e) { note("bom", e); }
  } else if (main) {
    mainAssembly = main.name;
    await openElement(main.eid);
    instances = await readInstances();
    try { nestedInstances = await readNested(instances); } catch (e) { note("nested instances", e); }
    shots.push(...await shoot("main", ["iso", "front", "right", "top"]));
    try { await ensureConnected(); ({ rows: bom, header: bomHeader, offered: bomColumnsOffered } = await readBom()); } catch (e) { note("bom", e); }
    if (opts.hiddenOffRobot || excluded.length) bom = markOffRobot(bom, instances, { useHidden: opts.hiddenOffRobot, excluded, nested: nestedInstances });
    // Whole robot framed on the drivetrain while everything on the robot is still shown, then each subsystem alone.
    shots.push(...await subsystemShots(instances, nestedInstances, bom));
    // Loose and generic-named parts: highlighted where they sit, close up and from the top.
    for (const t of contextTargets(instances, bom)) {
      try {
        await ensureConnected();
        shots.push(...await shoot(`context ${t.name}`, ["iso"], { frame: () => zoomToInstance(t.name) }));
        shots.push(...await shoot(`context ${t.name} whole`, ["top"], { frame: async () => { await zoomToInstance(t.name); await page.keyboard.press("f"); } }));
        await contextMenu(() => instanceRow(t.name).click({ button: "right" }), "Clear selection");
      } catch (e) { note(`context ${t.name}`, e); }
    }
    for (const inst of instances.filter((i) => i.linked && !i.hidden && !i.suppressed).slice(0, opts.maxLinked * 2)) {
      try { inst.linkedUrl = await linkedUrlOf(inst); } catch (e) { note(`linked url ${inst.name}`, e); }
    }
  } else {
    note("main", "no assembly tab; studying Part Studios only");
  }
  for (const tab of opts.only ? [] : orderTabs(tabs, main?.eid).slice(0, opts.maxElements)) {
    try {
      await openElement(tab.eid);
      if (tab.type === "variables") {
        variables.push(...(await readVariables()).map((v) => ({ studio: tab.name, ...v })));
        continue;
      }
      if (tab.type === "partstudio") features[tab.name] = await featureListOf();
      shots.push(...await shoot(`tab ${tab.name}`, ["iso", "front"]));
    } catch (e) { note(`tab ${tab.name}`, e); }
  }
  // Show code: which FeatureScripts each Part Studio uses, here and in the team's linked subsystem documents.
  for (const tab of opts.only ? [] : tabs.filter((t) => t.type === "partstudio")) {
    try { await ensureConnected(); if (!(await readCode(tab.name, tab.eid, "main"))) break; } catch (e) { note(`code ${tab.name}`, e); }
  }
  const origin = new URL(page.url()).origin;
  for (const target of opts.only ? [] : linkedTargets(instances, bom, opts.maxLinked)) {
    if (code.length >= opts.maxCode) { linkedDocs.push({ instance: target.name, url: origin + target.linkedUrl, accessible: null, reason: "code cap reached" }); continue; }
    const doc = { instance: target.name, url: origin + target.linkedUrl, accessible: false };
    linkedDocs.push(doc);
    try {
      await page.goto(doc.url);
      try { await settle(45000); } catch {
        // The first alert with words in it (a notification badge's "8" is not a reason; 4946, 2026-12-12).
        doc.reason = (await page.evaluate(() => [...document.querySelectorAll("[class*='alert'], [class*='notification'], .os-message-bubble")]
          .map((e) => e.innerText.trim()).find((t) => /[A-Za-z]{3,}/.test(t)) ?? "")).slice(0, 160) || "did not open (no access through this share?)";
        continue;
      }
      doc.accessible = true;
      doc.title = (await page.title()).replace(/\s*[|-]\s*Onshape\s*$/i, "").split(" | ")[0].trim();
      const docTabs = await readTabsWithFolders();
      // Named studios first: "Part Studio 13" tells less than "SHT3200 PARTS" (469's shooter document has 15).
      const studios = docTabs.filter((t) => t.type === "partstudio")
        .map((t, i) => ({ t, i, generic: /^part studio \d+$/i.test(t.name) })).sort((a, b) => a.generic - b.generic || a.i - b.i).map((x) => x.t);
      doc.partStudios = studios.map((t) => t.name);
      doc.read = 0;
      for (const st of studios.slice(0, opts.maxPerLinked)) {
        if (!(await readCode(`${doc.title} › ${st.name}`, st.eid, doc.title))) break;
        doc.read += 1;
      }
    } catch (e) { doc.reason = String(e?.message ?? e).split("\n")[0]; note(`linked ${target.name}`, e); }
  }
} catch (e) {
  note("study", e);
}

let saved = null;
if (opts.only) {
  try { saved = JSON.parse(readFileSync(join(studyDir, "study.json"), "utf8")); } catch (e) { note("--only bom", "no saved study.json to merge into"); }
  // Keep what the full run learned about each instance (linked document URLs) where the names match.
  const before = new Map((saved?.instances ?? []).map((i) => [i.name, i]));
  instances = instances.map((i) => ({ ...before.get(i.name), ...i, linkedUrl: before.get(i.name)?.linkedUrl ?? i.linkedUrl }));
}
const raw = saved && opts.only === "nested"
  ? { ...saved, instances, nestedInstances, errors: [...(saved.errors ?? []), ...errors] }
  : saved && opts.only === "features"
  ? { ...saved, features: { ...saved.features, ...features }, errors: [...(saved.errors ?? []), ...errors] }
  : saved && opts.only === "folders"
  ? { ...saved, tabs: [...(saved.tabs ?? []), ...folderTabs.filter((t) => !(saved.tabs ?? []).some((x) => x.eid === t.eid))],
      code: [...(saved.code ?? []), ...code], features: { ...saved.features, ...features },
      linkedDocs: (saved.linkedDocs ?? []).map((d) => folderStudios.has(d.title)
        ? { ...d, partStudios: [...new Set([...(d.partStudios ?? []), ...folderStudios.get(d.title)])], read: (d.read ?? 0) + code.filter((c) => c.doc === d.title).length } : d),
      errors: [...(saved.errors ?? []), ...errors] }
  : saved && opts.only === "code"
  // Keep what else the entry holds (an API feature map costs calls: 3005-2024's 3A and 4A, 469's SHT1100).
  ? { ...saved, code: (saved.code ?? []).map((c) => { const x = code.find((y) => y.studio === c.studio); return x ? { ...c, ...x, error: undefined } : c; }), errors: [...(saved.errors ?? []), ...errors] }
  : saved && opts.only === "robot"
  ? { ...saved, shots: [...(saved.shots ?? []).filter((x) => x.subject !== "robot"), ...shots], errors: [...(saved.errors ?? []), ...errors] }
  : saved && opts.only === "shots"
  ? { ...saved, instances, nestedInstances, shots: [...(saved.shots ?? []).filter((x) => keptShot(x)), ...shots], errors: [...(saved.errors ?? []), ...errors] }
  : saved ? { ...saved, instances, nestedInstances, bom, bomHeader, bomColumnsOffered, errors: [...(saved.errors ?? []), ...errors], bomReadAt: new Date().toISOString() } : studyRecord({ version: 3, url: opts.copyOf ?? opts.url, key: opts.key, tabs, mainAssembly, instances, bom, bomHeader,
  features, variables, shots, errors, studiedFrom: opts.copyOf ? opts.url : null, hiddenOffRobot: opts.hiddenOffRobot,
  bomColumnsOffered, linkedDocs, code, nestedInstances });
const record = finishStudy(raw, { catalog, excluded });
const sourcing = record.sourcing;
writeFileSync(join(studyDir, "study.json"), JSON.stringify(record, null, 1) + "\n");
await browser.close().catch(() => {});
console.log(JSON.stringify({ ok: errors.length === 0, key: opts.key, tabs: tabs.length, instances: instances.length,
  bomRows: bom.length, parts: sourcing?.parts ?? null, materialColumn: sourcing?.materialColumn ?? false,
  linked: instances.filter((i) => i.linked).map((i) => i.name), shots: shots.length,
  code: { read: code.filter((c) => c.usage).length, failed: code.filter((c) => c.error).length },
  linkedDocs: linkedDocs.map((d) => `${d.instance}: ${d.accessible ? `${d.title} (${d.read}/${d.partStudios?.length ?? 0} studios)` : `not read (${d.reason})`}`),
  caveats: record.caveats.map((c) => `${c.kind}: ${c.where}${c.ask ? ` — ask: ${c.ask}` : ""}`), errors }, null, 1));
