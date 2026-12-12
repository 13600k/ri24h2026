// Pure helpers for browser robot studies (scripts/kb_study.mjs). No browser access here.

export const USAGE = "usage: node scripts/kb_study.mjs --url <onshape document url> --key <team-year[-suffix]> [--max-elements N]\n" +
  "       [--copy-of <original url>] [--hidden-off-robot]";
const KEY_RE = /^(\d+-\d{4}|[a-z][a-z0-9]*)(-[a-z0-9]+)*$/;

/** {url, key, maxElements, copyOf, hiddenOffRobot}: url must be an Onshape document on onshape.com (enterprise hosts
 *  included). copyOf is the original of a private copy in our own folder: the copy may be an editable workspace, and the
 *  study records copyOf as its url. hiddenOffRobot reads hidden top-level instances as not on the real robot. */
export function parseStudyArgs(argv) {
  const out = { maxElements: 12, copyOf: null, hiddenOffRobot: false };
  const flags = { "--url": "url", "--key": "key", "--max-elements": "maxElements", "--copy-of": "copyOf" };
  const switches = { "--hidden-off-robot": "hiddenOffRobot" };
  for (let i = 0; i < argv.length; i++) {
    if (switches[argv[i]]) { out[switches[argv[i]]] = true; continue; }
    const name = flags[argv[i]];
    if (!name) throw new Error(`unknown argument ${argv[i]}\n${USAGE}`);
    const value = argv[++i];
    if (value === undefined || value.startsWith("--")) throw new Error(`${argv[i - 1]} needs a value\n${USAGE}`);
    out[name] = name === "maxElements" ? Number(value) : value;
  }
  let host = "";
  try { host = new URL(out.url).hostname; } catch { /* reported below */ }
  if (!out.url || !(host === "onshape.com" || host.endsWith(".onshape.com")) || !/\/documents\/[0-9a-f]{24}/.test(out.url)) {
    throw new Error(`--url must be an Onshape document URL\n${USAGE}`);
  }
  if (!out.key || !KEY_RE.test(out.key)) throw new Error(`--key must look like 4946-2026 or 469-2026-intake\n${USAGE}`);
  if (out.copyOf !== null) {
    const doc = (u) => u.match(/\/documents\/([0-9a-f]{24})/)?.[1];
    let ok = false;
    try { ok = /(^|\.)onshape\.com$/.test(new URL(out.copyOf).hostname) && Boolean(doc(out.copyOf)); } catch { /* below */ }
    if (!ok || doc(out.copyOf) === doc(out.url)) {
      throw new Error(`--copy-of must be the original Onshape document URL, a different document from --url\n${USAGE}`);
    }
  }
  if (!Number.isInteger(out.maxElements) || out.maxElements < 0) throw new Error(`--max-elements must be an integer\n${USAGE}`);
  return out;
}

/** The tab most likely to be the whole robot: an assembly named full/robot/main/comp/final/top, else the first one. */
export function pickMainAssembly(tabs) {
  const assemblies = tabs.filter((t) => t.type === "assembly");
  return assemblies.find((t) => /full|robot|main|comp|final|top/i.test(t.name)) ?? assemblies[0] ?? null;
}

const BOM_FIELDS = { item: /^item$/i, qty: /^quantity$|^qty$/i, partNumber: /^part ?number$/i,
  description: /^description$/i, name: /^name$/i, vendor: /^vendor$/i, material: /^material$/i };

/** A BOM Material cell: Onshape shows "- None -" for a part with no material, which reads as "". */
export function normalizeMaterial(text) {
  const t = String(text ?? "").trim();
  return /^-\s*none\s*-$/i.test(t) ? "" : t;
}

/** BOM table rows (strings, in header order) to {item, depth, isAssembly, qty, partNumber, description, name, vendor,
 *  material}. A column the view lacks reads as "". */
export function normalizeBomRows(rows, header) {
  const col = {};
  for (const [field, re] of Object.entries(BOM_FIELDS)) col[field] = header.findIndex((h) => re.test(h.trim()));
  const get = (row, field) => (col[field] >= 0 ? (row[col[field]] ?? "").trim() : "");
  return rows.map((row) => {
    const rawItem = get(row, "item");
    const item = rawItem.replace(/[^\d.]/g, "");
    return {
      item,
      depth: (item.match(/\./g) || []).length,
      isAssembly: /[⌄›]/.test(rawItem),
      qty: Number(get(row, "qty")) || 0,
      partNumber: get(row, "partNumber"),
      description: get(row, "description"),
      name: get(row, "name"),
      vendor: get(row, "vendor"),
      material: normalizeMaterial(get(row, "material")),
    };
  });
}

// Vendor SKU shapes in the Part number column: WCP-0914, TTB-0263, REV-21-2805, am-3949_green, 217-5462 (REV/VEX),
// 21-737785 (CTRE), 91251A355 (McMaster), FR8ZZ-HexHD / R4ZZ (bearings).
// Teams often leave the vendor number in the Name instead (3005-2024: "REV-21-2062", "6926K51_Compression Lug").
const SKU_RE = /^(wcp|ttb|rev|am|sds|ctre|vex|mcm|tb|swyft|ss)-|^\d{2,3}-\d{4,6}\b|^\d{4,5}[a-z]\d{1,4}(?![a-z0-9])|^f?r\d+zz/i;
// Words that only COTS parts carry in their name or description (FRCDesignLib fills these in).
const COTS_RE = new RegExp([
  "bearing", "bushing", "hex shaft", "rounded hex", "hex adapter", "spur gear", "pulley", "sprocket", "\\bbelt\\b",
  "\\bchain\\b", "kraken", "falcon", "\\bneo\\b", "vortex", "minion", "planetary", "\\bmk\\d", "maxswerve",
  "swerve module", "\\b(bhcs|shcs|fhcs)\\b", "screw", "\\bbolt\\b", "\\bnut\\b", "washer", "\\brivets?\\b", "standoff",
  "spacer", "collar", "compliant wheel", "stealth wheel", "colson", "omni wheel", "traction wheel", "roborio",
  "\\bpd[hp]\\b", "power distribution", "breaker", "\\bradio\\b", "battery", "cancoder", "canivore", "pigeon",
  "limelight", "candle", "encoder", "magnet", "talon", "spark (max|flex)", "\\bmpm\\b", "joint block", "tube plug",
  "brushless motor", "servo", "limit switch", "beam break", "solenoid", "\\bsds\\b", "\\bwcp\\b", "thrifty",
  "regulator", "pololu", "arducam", "tp-link", "nucbox"].join("|"), "i");
// A team's part code before a colon: 3005-2024 numbers every part and assembly this way.
const TEAM_CODE_RE = /^[0-9A-Z]{1,5}([-_][0-9A-Z]{1,5})?:\s/;
// A vendor STEP import keeps its file-style name: lowercase words joined by hyphens (s18v20x-step-up-step-down-...).
const FILE_NAME_RE = /^[a-z0-9]+(-[a-z0-9]+){2,}$/;

/** "cots", "team" or "unknown" for one BOM row, from its own fields. A heuristic: confirm it against the shots.
 *  A part number that is not a vendor SKU (a team's own numbering) does not make a part COTS; "custom" never is. */
export function classifySource(row) {
  const pn = (row.partNumber ?? "").trim();
  const words = [pn, row.description, row.name].filter(Boolean).join(" ");
  // "custom" and "3D printed" parts, and team-coded names ("3A35: Pivot Sprocket", "2-06: Short Shaft Pulley Roller") are the team's own,
  // whatever COTS words follow.
  if (/\bcustom\b|\b3d[- ]printed\b/i.test(words) || TEAM_CODE_RE.test((row.name ?? "").trim())) return "team";
  const name = (row.name ?? "").trim();
  if (SKU_RE.test(pn) || SKU_RE.test(name) || COTS_RE.test(words) || FILE_NAME_RE.test(name) || (row.vendor ?? "").trim()) return "cots";
  return [row.description, row.name].some((t) => (t ?? "").trim()) || (pn && !/^(n\/?a|-+)$/i.test(pn)) ? "team" : "unknown";
}

/** New rows with `source` set. A row inside a COTS assembly (a motor's back cap, a module's wheel) is COTS too. */
export function classifyBom(rows) {
  const cotsAt = [];  // cotsAt[d]: the ancestor at depth d is a COTS assembly
  return rows.map((row) => {
    cotsAt.length = row.depth;
    const source = cotsAt.some(Boolean) ? "cots" : classifySource(row);
    if (row.isAssembly) cotsAt[row.depth] = source === "cots";
    return { ...row, source };
  });
}

/** Rows under top-level groups whose instances are all hidden or suppressed get `offRobot: true` (with
 *  --hidden-off-robot: the owner hid what never went on the real robot). Groups are matched on the BOM row's name. */
export function markOffRobot(rows, instances) {
  const base = (n) => String(n ?? "").replace(/\s*<\d+>\s*$/, "").trim();
  const groups = new Map();
  for (const i of instances) {
    const b = base(i.name);
    if (!groups.has(b)) groups.set(b, []);
    groups.get(b).push(i);
  }
  const off = new Set([...groups].filter(([, list]) => list.every((i) => i.hidden || i.suppressed)).map(([b]) => b));
  let inOff = false;
  return rows.map((row) => {
    if (row.depth === 0) inOff = off.has(base(row.name || row.description));
    return inOff ? { ...row, offRobot: true } : row;
  });
}

/** Made-vs-bought and material counts for a classified BOM. Rows marked offRobot are left out and counted. `materialColumn` says whether the view showed a Material
 *  column at all, so "(none)" can be told apart from "not readable". */
export function sourcingSummary(rows, { materialColumn }) {
  const sources = ["cots", "team", "unknown"];
  const out = { materialColumn, assemblies: {}, parts: {}, materials: {}, teamPartsWithoutMaterial: 0, offRobotRows: 0 };
  for (const s of sources) { out.assemblies[s] = 0; out.parts[s] = { rows: 0, qty: 0 }; out.materials[s] = {}; }
  for (const row of rows) {
    if (row.offRobot) { out.offRobotRows += 1; continue; }
    const s = sources.includes(row.source) ? row.source : "unknown";
    if (row.isAssembly) { out.assemblies[s] += 1; continue; }
    const qty = row.qty || 1;
    out.parts[s].rows += 1;
    out.parts[s].qty += qty;
    if (!materialColumn) continue;
    const m = (row.material ?? "").trim() || "(none)";
    out.materials[s][m] = (out.materials[s][m] ?? 0) + qty;
    if (s === "team" && m === "(none)") out.teamPartsWithoutMaterial += 1;
  }
  return out;
}

/** Version 2 adds per-row `source`, `material` and `offRobot` in `bom`, `bomHeader`, `sourcing`, instance `linked`
 *  flags, and for a private copy `studiedFrom` (the copy; `url` is the original). */
export function studyRecord({ url, key, tabs, mainAssembly = null, instances, bom, bomHeader = [], sourcing = null, features,
  variables, shots, errors, studiedFrom = null, hiddenOffRobot = false }) {
  return { version: 2, key, url, ...(studiedFrom ? { studiedFrom } : {}), hiddenOffRobot, takenAt: new Date().toISOString(),
    tabs, mainAssembly, instances, bom, bomHeader, sourcing, features, variables, shots, errors };
}

/** File-name-safe slug. */
export function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "x";
}

/** slug(subject), suffixed -2, -3... when another subject already took it in this study ("Part 3 <2>" and
 *  "Part 3 <3>", or two tabs both named "Deflector Plate", would otherwise overwrite each other's shots). */
export function uniqueSlug(subject, used) {
  const base = slug(String(subject).replace(/\s*<\d+>$/, ""));
  for (let n = 1; ; n++) {
    const s = n === 1 ? base : `${base}-${n}`;
    if (!used.has(s) || used.get(s) === subject) { used.set(s, subject); return s; }
  }
}

/** True when Onshape's "session has timed out ... reconnect" notice is among the visible notice texts. */
export function needsReconnect(noticeTexts) {
  return noticeTexts.some((t) => /session has timed out|click here to reconnect/i.test(t));
}

const bomParts = new WeakMap();

/** Merge one read of the BOM's column groups ([[{id, cells}]], one list per group) into rows: Map id -> flat cells.
 *  Onshape renders the Item column and the other columns as separate virtualized groups; row ids join them. */
export function joinBomGroups(rows, groups) {
  if (!bomParts.has(rows)) bomParts.set(rows, new Map());
  const parts = bomParts.get(rows);
  groups.forEach((group, g) => {
    for (const { id, cells } of group) {
      if (!parts.has(id)) parts.set(id, []);
      parts.get(id)[g] = cells;
      rows.set(id, Array.from({ length: groups.length }, (_, i) => parts.get(id)[i] ?? []).flat());
    }
  });
  return rows;
}

/** Bounding box {x, y, w, h} of non-near-white pixels in RGBA data, padded by `pad` px and clamped; null if blank.
 *  `exclude` rectangles (e.g. the view cube drawn into the canvas) are ignored. Self-contained: kb_study.mjs runs
 *  its source inside the page. */
export function contentBox(data, width, height, { pad = 0, exclude = [], white = 240 } = {}) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i] >= white && data[i + 1] >= white && data[i + 2] >= white) continue;
      if (exclude.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  const x = Math.max(0, x0 - pad), y = Math.max(0, y0 - pad);
  return { x, y, w: Math.min(width, x1 + 1 + pad) - x, h: Math.min(height, y1 + 1 + pad) - y };
}

/** True for a live, editable workspace (/w/ with "Create version…" offered). Studying one could persist view
 *  changes (hidden instances, BOM columns) into someone's shared document, so the study refuses and asks for a /v/. */
export function isEditableWorkspace(url, toolTitles) {
  return /\/w\/[0-9a-f]{24}/.test(url) && toolTitles.some((t) => /^Create version/.test(t));
}

/** Tab kind from its data-icon-src (or element type) string. */
export function tabType(icon) {
  const s = String(icon ?? "");
  if (/variable/i.test(s)) return "variables";
  if (/assembly/i.test(s)) return "assembly";
  if (/part/i.test(s)) return "partstudio";
  return "other";
}

const LAYOUT_RE = /geo|layout|skeleton|master|sketch|block/i;
const TAB_RANK = { variables: 1, partstudio: 2, assembly: 3 };

/** Tabs worth visiting after the main assembly: layout/master tabs first, then variables, part studios, assemblies. */
export function orderTabs(tabs, mainEid) {
  const rank = (t) => (LAYOUT_RE.test(t.name) && t.type !== "assembly" ? 0 : TAB_RANK[t.type]);
  return tabs.filter((t) => t.eid !== mainEid && TAB_RANK[t.type])
    .map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i).map(({ t }) => t);
}

/** "CLM0000 <1> (Suppressed)" -> {name: "CLM0000 <1>", suppressed, hidden, rigid}, from the tree row's tooltip. */
export function parseInstanceTitle(title) {
  const flags = [...String(title).matchAll(/\s*\((Suppressed|Hidden|Rigid)\)/g)].map((m) => m[1]);
  const name = String(title).replace(/\s*\((Suppressed|Hidden|Rigid)\)/g, "").trim();
  return { name, suppressed: flags.includes("Suppressed"), hidden: flags.includes("Hidden"), rigid: flags.includes("Rigid") };
}
