// Pure helpers for browser robot studies (scripts/kb_study.mjs). No browser access here.
import { caveats, deriveStudy, materialFamily } from "./study_insights.mjs";

export const USAGE = "usage: node scripts/kb_study.mjs --url <onshape document url> --key <team-year[-suffix]> [--max-elements N]\n" +
  "       [--copy-of <original url>] [--hidden-off-robot] [--max-code N] [--max-linked N] [--max-per-linked N] [--only bom|nested|robot|features|code|folders|shots]";
const KEY_RE = /^(\d+-\d{4}|[a-z][a-z0-9]*)(-[a-z0-9]+)*$/;

/** {url, key, maxElements, copyOf, hiddenOffRobot, maxCode, maxLinked, maxPerLinked}: maxCode caps Part Studios whose
 *  Show code is read (main document and linked ones), maxLinked the linked documents visited, maxPerLinked the studios
 *  read in each of them. url must be an Onshape document on onshape.com (enterprise hosts
 *  included). copyOf is the original of a private copy in our own folder: the copy may be an editable workspace, and the
 *  study records copyOf as its url. hiddenOffRobot reads hidden top-level instances as not on the real robot. */
export function parseStudyArgs(argv) {
  const out = { maxElements: 12, copyOf: null, hiddenOffRobot: false, maxCode: 40, maxLinked: 12, maxPerLinked: 6, only: null };
  const flags = { "--url": "url", "--key": "key", "--max-elements": "maxElements", "--copy-of": "copyOf",
    "--max-code": "maxCode", "--max-linked": "maxLinked", "--max-per-linked": "maxPerLinked", "--only": "only" };
  const switches = { "--hidden-off-robot": "hiddenOffRobot" };
  for (let i = 0; i < argv.length; i++) {
    if (switches[argv[i]]) { out[switches[argv[i]]] = true; continue; }
    const name = flags[argv[i]];
    if (!name) throw new Error(`unknown argument ${argv[i]}\n${USAGE}`);
    const value = argv[++i];
    if (value === undefined || value.startsWith("--")) throw new Error(`${argv[i - 1]} needs a value\n${USAGE}`);
    out[name] = ["maxElements", "maxCode", "maxLinked", "maxPerLinked"].includes(name) ? Number(value) : value;
  }
  let host = "";
  try { host = new URL(out.url).hostname; } catch { /* reported below */ }
  if (!out.url || !(host === "onshape.com" || host.endsWith(".onshape.com")) || !/\/documents\/[0-9a-f]{24}/.test(out.url)) {
    throw new Error(`--url must be an Onshape document URL\n${USAGE}`);
  }
  if (!out.key || !KEY_RE.test(out.key)) throw new Error(`--key must look like 4946-2026 or 469-2026-intake\n${USAGE}`);
  if (out.only !== null && !["bom", "robot", "features", "code", "folders", "nested", "shots"].includes(out.only)) {
    throw new Error(`--only takes "bom" (re-read instances and BOM), "nested" (re-read instances and one level of the tree), "robot" (re-take the framed robot shots), "shots" (re-take the framed robot and isolated shots), "features" (re-read empty feature lists) "code" (re-read Show code that failed or missed calls) or "folders" (read the Part Studios inside tab folders), merged into the saved study\n${USAGE}`);
  }
  if (out.copyOf !== null) {
    const doc = (u) => u.match(/\/documents\/([0-9a-f]{24})/)?.[1];
    let ok = false;
    try { ok = /(^|\.)onshape\.com$/.test(new URL(out.copyOf).hostname) && Boolean(doc(out.copyOf)); } catch { /* below */ }
    if (!ok || doc(out.copyOf) === doc(out.url)) {
      throw new Error(`--copy-of must be the original Onshape document URL, a different document from --url\n${USAGE}`);
    }
  }
  for (const [k, flag] of [["maxElements", "--max-elements"], ["maxCode", "--max-code"], ["maxLinked", "--max-linked"], ["maxPerLinked", "--max-per-linked"]]) {
    if (!Number.isInteger(out[k]) || out[k] < 0) throw new Error(`${flag} must be an integer\n${USAGE}`);
  }
  return out;
}

/** The tab most likely to be the whole robot: an assembly named full/robot/main/comp/final/top, else the first one. */
export function pickMainAssembly(tabs) {
  const assemblies = tabs.filter((t) => t.type === "assembly");
  return assemblies.find((t) => /full|robot|main|comp|final|top/i.test(t.name)) ?? assemblies[0] ?? null;
}

const BOM_FIELDS = { item: /^item$/i, qty: /^quantity$|^qty$/i, partNumber: /^part ?number$/i,
  description: /^description$/i, name: /^name$/i, vendor: /^vendor$/i, material: /^material$/i,
  mass: /^mass$/i, appearance: /^appearance$/i };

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
      ...(col.mass >= 0 ? { mass: get(row, "mass") } : {}),
      ...(col.appearance >= 0 ? { appearance: get(row, "appearance") } : {}),
    };
  });
}

// Vendor SKU shapes in the Part number column: WCP-0914, TTB-0263, REV-21-2805, am-3949_green, 217-5462 (REV/VEX),
// 21-737785 (CTRE), 91251A355 (McMaster), FR8ZZ-HexHD / R4ZZ (bearings).
// Teams often leave the vendor number in the Name instead (3005-2024: "REV-21-2062", "6926K51_Compression Lug").
// Belt codes too: "410-5M-09" (2910-2026) is a 410 mm HTD 5M belt, 9 mm wide.
// Kaydon Reali-Slim thin-section bearings go by catalogue number ("KC080XP0", a turret bearing in 1706-2026).
const SKU_RE = /^(wcp|ttb|rev|am|sds|ctre|vex|mcm|tb|swyft|ss)-|^\d{2,3}-\d{4,6}\b|^\d{4,5}[a-z]\d{1,4}(?![a-z0-9])|^f?r\d+zz|^\d{2,4}-[35]m-\d{1,2}$|^k[a-g]\d{3}[a-z]{2}\d$/i;
// Words that only COTS parts carry in their name or description (FRCDesignLib fills these in).
const COTS_RE = new RegExp([
  "bearing", "bushing", "hex shaft", "rounded hex", "hex adapter", "spur gear", "pulley", "sprocket", "\\bbelt\\b",
  "\\bchain\\b", "kraken", "falcon", "\\bneo\\b", "vortex", "minion", "planetary", "\\bmk\\d", "maxswerve",
  "swerve module", "\\b(bhcs|shcs|fhcs)\\b", "screw", "nyloc?k", "locknut", "\\bbolt\\b", "\\bnut\\b", "washer", "\\brivets?\\b", "standoff",
  "spacer", "collar", "compliant wheel", "stealth wheel", "colson", "omni wheel", "traction wheel", "roborio",
  "\\bpd[hp]\\b", "power distribution", "breaker", "\\bradio\\b", "battery", "cancoder", "canivore", "pigeon",
  "limelight", "candle", "signal light", "climber in a box", "\\b(am|wcp|ttb)-\\d{4}\\b", "\\brsl\\b", "encoder", "canrange", "\\bcandi\\b", "canand(color|mag|gyro)", "magnet", "talon", "spark (max|flex)", "\\bmpm\\b", "joint block", "tube plug",
  "brushless motor", "servo", "limit switch", "beam break", "solenoid", "\\bsds\\b", "\\bwcp\\b", "thrifty",
  "regulator", "pololu", "arducam", "tp-link", "nucbox", "\\bamt\\d{3}",
  // 1987 (2026): WCP Swerve X2/X2i/XS modules, bought springs, a network switch.
  "swerve x(2i?|s)\\b", "\\bx2i\\b", "network switch", "brainboxes", "constant force spring",
  // 1678 (2025): connectors, a Limelight's fan model, an e-chain, the Vivid Hosting VH-109 radio (FRC's radio from 2025).
  "\\bvh-?109\\b", "\\brj45\\b", "\\bov\\d{4}\\b", "brainbox", "\\bterminal\\b", "\\be-?chain\\b", "\\bfan (model|assembly)\\b", "^ll fan\\b",
  "\\bsprings?\\b(?!\\s*(holders?|guides?|mounts?|plates?|brackets?|blocks?|caps?|retainers?|posts?|supports?|seats?))"].join("|"), "i");
// A team-made mount carries the bought part's name ("Limelight Plate", "toob bearing plate", "Battery Bracket").
const MOUNT_RE = /\b(mounts?|brackets?|holders?|plates?|covers?|guards?|supports?|deflectors?|shields?|cradles?|trays?|guides?)\b/i;
// A team's part code before a colon: 3005-2024 numbers every part and assembly this way.
const TEAM_CODE_RE = /^[0-9A-Z]{1,5}([-_][0-9A-Z]{1,5})?:\s/;
// Robot-subsystem-number codes, with an optional revision letter (1706-2026: "A-RB-10-001-BACK", "RB-70-105",
// standoffs "RB-50-A-7.281-TT"). Cut stock keeps the stock's SKU in Part number ("WCP-1428"), but the part is made.
// A team part number in the Part number column (6800-2026: "VR26P-1136B", prefix, season, P for part, number, revision).
const TEAM_PN_RE = /^[A-Z]{1,3}\d{2}[A-Z]-\d{4}[A-Z]?$/;
const TEAM_RB_RE = /^(?:[A-Z]-)?[A-Z]{2}-(?:\d{2}|XX)-(?:\d{3}|[A-Z]-\d)/;
// Digit groups as a part number in the Name (2910-2026: "21-01-04" subsystem-assembly-part, "32-17 Hood Assembly").
// Thread sizes ("10-32 Thin Jam Nut", "12-24") are not part numbers.
const TEAM_DIGITS_RE = /^(?!(?:4|6|8|10|12)-(?:24|32|36|40)\b)\d{2}-\d{2}(-\d{1,3}[A-Za-z]?)?(\s|$)/;
// A vendor STEP import keeps its file-style name: lowercase words joined by hyphens (s18v20x-step-up-step-down-...).
// It needs letters: "21-01-04" is a team's part number (2910-2026), not a file.
const FILE_NAME_RE = /^(?=[^a-z]*[a-z])[a-z0-9]+(-[a-z0-9]+){2,}$/;
// A vendor's CAD file named by its catalogue number and a suffix (1678-2025: "139700_EP01", "141138_SW").
const VENDOR_FILE_RE = /^\d{5,}_[A-Za-z]{1,4}\d{0,3}$/;

/** "cots", "team" or "unknown" for one BOM row, from its own fields. A heuristic: confirm it against the shots.
 *  A part number that is not a vendor SKU (a team's own numbering) does not make a part COTS; "custom" never is. */
// A print material says the team printed the part, from a vendor's design or not: vendors ship machined or molded
// parts. ABS is left out, as REV's molded parts carry it (3005-2024's REV-11-1956).
const PRINT_MATERIAL_RE = /3d[- ]?print|\bpla\b|\bpetg\b|\bonyx\b|\btpu\b|\basa\b|\bpa-?12\b/i;

/** A part (not an assembly) whose Material is a print plastic and whose name or part number is not a vendor SKU:
 *  printed by the team, even inside a bought kit (359-2026's 3DP Climber Clamp Block in AndyMark's climber; team-printed
 *  motor spacers, strain reliefs and encoder housings). */
export function printedByTeam(row) {
  const pn = (row.partNumber ?? "").trim(), name = (row.name ?? "").trim();
  return !row.isAssembly && PRINT_MATERIAL_RE.test(row.material ?? "") && !SKU_RE.test(pn) && !SKU_RE.test(name);
}

export function classifySource(row) {
  const pn = (row.partNumber ?? "").trim();
  if (printedByTeam(row)) return "team";
  const words = [pn, row.description, row.name].filter(Boolean).join(" ");
  // "custom" and "3D printed" parts, and team-coded names ("3A35: Pivot Sprocket", "2-06: Short Shaft Pulley Roller") are the team's own,
  // whatever COTS words follow.
  if (/\bcustom\b|\b3d[- ]printed\b/i.test(words) || TEAM_CODE_RE.test((row.name ?? "").trim()) ||
    TEAM_DIGITS_RE.test((row.name ?? "").trim()) || TEAM_RB_RE.test((row.name ?? "").trim()) || TEAM_PN_RE.test(pn)) return "team";
  const name = (row.name ?? "").trim();
  if (SKU_RE.test(pn) || SKU_RE.test(name) || FILE_NAME_RE.test(name) || VENDOR_FILE_RE.test(name) || (row.vendor ?? "").trim()) return "cots";
  if (COTS_RE.test(words)) return MOUNT_RE.test(name) ? "team" : "cots";
  return [row.description, row.name].some((t) => (t ?? "").trim()) || (pn && !/^(n\/?a|-+)$/i.test(pn)) ? "team" : "unknown";
}

/** New rows with `source` set. A row inside a COTS assembly (a motor's back cap, a module's wheel) is COTS too. */
export function classifyBom(rows) {
  const cotsAt = [];  // cotsAt[d]: the ancestor at depth d is a COTS assembly
  return rows.map((row) => {
    cotsAt.length = row.depth;
    const source = printedByTeam(row) ? "team" : cotsAt.some(Boolean) ? "cots" : classifySource(row);
    if (row.isAssembly) cotsAt[row.depth] = source === "cots";
    return { ...row, source };
  });
}

/** Rows under top-level groups that are not on the real robot get `offRobot: true`:
 *  - with `useHidden` (--hidden-off-robot), groups whose instances are all hidden or suppressed (the owner hid what never
 *    went on the robot);
 *  - groups named in `excluded`: instances the study notes label "excluded" (e.g. one the owner forgot to hide).
 *  Groups are matched on the BOM row's name, without the "<n>" instance suffix. */
export function markOffRobot(rows, instances, { useHidden = true, excluded = [], nested = [] } = {}) {
  // `excluded`: top-level names, or BOM paths "A › B", that the notes header labels excluded, superseded or duplicate.
  const base = (n) => String(n ?? "").replace(/\s*<\d+>\s*$/, "").trim();
  const groups = new Map();
  for (const i of instances) {
    const b = base(i.name);
    if (!groups.has(b)) groups.set(b, []);
    groups.get(b).push(i);
  }
  // "Parent › Child › …" entries name a subassembly by its BOM path from the top (the owner's answer about something
  // inside a visible subassembly: 469's SHT0000 › SHT1000 Shooter, an old shooter version).
  const paths = excluded.filter((e) => e.includes(" › ")).map((e) => e.split(" › ").map(base));
  const off = new Set(excluded.filter((e) => !e.includes(" › ")).map(base));
  if (useHidden) for (const [b, list] of groups) if (list.every((i) => i.hidden || i.suppressed)) off.add(b);
  // One level down (`nested`, read from the expanded instance tree): a child whose instances under that parent are
  // all hidden or suppressed is off the robot too, with everything below it.
  const kids = new Map();
  for (const n of nested) {
    const k = `${base(n.parent)}|${base(n.name)}`;
    if (!kids.has(k)) kids.set(k, []);
    kids.get(k).push(n);
  }
  const nestedOff = new Set(useHidden ? [...kids].filter(([, list]) => list.every((n) => n.hidden || n.suppressed)).map(([k]) => k) : []);
  let inOff = false, top = "", inNested = false;
  const stack = [];
  return rows.map((row) => {
    const name = base(row.name || row.description);
    if (row.depth === 0) { inOff = off.has(name); top = name; inNested = false; }
    if (row.depth === 1) inNested = nestedOff.has(`${top}|${name}`);
    stack.length = row.depth;
    stack[row.depth] = name;
    const onPath = paths.some((p) => p.length <= stack.length && p.every((n, i) => n === stack[i]));
    return inOff || onPath || (inNested && row.depth >= 1) ? { ...row, offRobot: true } : row;
  });
}

/** The JSON object in a study's leading `<!-- kb: {...} -->` notes comment, or null (kblib.parse_kb_header in Python). */
export function parseNotesHeader(text) {
  const m = /^\s*<!--\s*kb:\s*(\{[\s\S]*?\})\s*-->/.exec(String(text ?? ""));
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

/** Instance names a study's notes label "excluded" (not on the real robot). */
export function excludedInstances(header) {
  return Object.entries(header?.instances ?? {}).filter(([, label]) => ["excluded", "superseded", "duplicate"].includes(label)).map(([name]) => name);
}

/** Made-vs-bought and material counts for a classified BOM. Rows marked offRobot are left out and counted.
 *  `materialColumn` says whether the view showed a Material column at all, so "(none)" can be told apart from "not
 *  readable". Counts are pieces when rows carry them (study_insights withPieces: quantity times the parents'), else
 *  quantities. Also: material families by source, the team's spellings per family when there are several, team
 *  parts whose Material cell names no material, and (when derived) team processes and bought-part origins. */
export function sourcingSummary(rows, { materialColumn }) {
  const sources = ["cots", "team", "unknown"];
  const out = { materialColumn, countedAs: rows.some((r) => r.pieces !== undefined) ? "pieces" : "qty",
    assemblies: {}, parts: {}, materials: {}, families: {}, teamPartsWithoutMaterial: 0, offRobotRows: 0,
    materialSpellings: {}, nonMaterials: [], processes: {}, origins: {} };
  for (const s of sources) { out.assemblies[s] = 0; out.parts[s] = { rows: 0, qty: 0 }; out.materials[s] = {}; out.families[s] = {}; }
  const spellings = {};
  for (const row of rows) {
    if (row.offRobot) { out.offRobotRows += 1; continue; }
    if (row.ecad) { out.ecadRows = (out.ecadRows ?? 0) + 1; continue; }
    const s = sources.includes(row.source) ? row.source : "unknown";
    if (row.isAssembly) { out.assemblies[s] += 1; continue; }
    const qty = row.pieces ?? (row.qty || 1);
    out.parts[s].rows += 1;
    out.parts[s].qty += qty;
    if (row.process) out.processes[row.process] = (out.processes[row.process] ?? 0) + qty;
    if (row.origin) out.origins[row.origin] = (out.origins[row.origin] ?? 0) + qty;
    if (!materialColumn) continue;
    const m = (row.material ?? "").trim() || "(none)";
    out.materials[s][m] = (out.materials[s][m] ?? 0) + qty;
    const fam = materialFamily(row.material);
    const f = fam?.family ?? "(none)";
    out.families[s][f] = (out.families[s][f] ?? 0) + qty;
    if (s !== "team") continue;
    if (!fam) out.teamPartsWithoutMaterial += 1;
    else if (fam.family === "not a material") { if (!out.nonMaterials.includes(m)) out.nonMaterials.push(m); }
    else (spellings[fam.family] ??= new Set()).add(m);
  }
  for (const [f, set] of Object.entries(spellings)) if (set.size > 1) out.materialSpellings[f] = [...set];
  return out;
}

/** Version 2 adds per-row `source`, `material` and `offRobot` in `bom`, `bomHeader`, `sourcing`, instance `linked`
 *  flags, and for a private copy `studiedFrom` (the copy; `url` is the original). Version 3 adds instance `badges`,
 *  `linkedUrl` and `error`, `bomColumnsOffered`, `linkedDocs`, `code` (Show-code feature usage per Part Studio), and
 *  everything finishStudy derives (per-row pieces, group, family, process, stock, origin; duplicates, hardware,
 *  numbering, mass, appearance, caveats). */
export function studyRecord({ url, key, tabs, mainAssembly = null, instances, bom, bomHeader = [], sourcing = null, features,
  variables, shots, errors, studiedFrom = null, hiddenOffRobot = false, version = 2, ...rest }) {
  return { version, key, url, ...(studiedFrom ? { studiedFrom } : {}), hiddenOffRobot, takenAt: new Date().toISOString(),
    tabs, mainAssembly, instances, bom, bomHeader, sourcing, features, variables, shots, errors, ...rest };
}

const DERIVED = ["source", "offRobot", "pieces", "group", "family", "process", "stock", "origin", "ecad"];

/** Classify, mark off-robot rows, derive (study_insights.deriveStudy), count and list caveats, from a study's raw
 *  BOM. Used at the end of a study and by kb_reclassify.mjs, so improving a rule upgrades saved studies offline.
 *  `excluded`: instance names the notes label "excluded"; hidden instances count as off the robot when the study
 *  was taken with --hidden-off-robot. */
export function finishStudy(study, { catalog = {}, excluded = [] } = {}) {
  const plain = (study.bom ?? []).map((row) => {
    const out = { ...row, material: normalizeMaterial(row.material) };
    for (const k of DERIVED) delete out[k];
    return out;
  });
  let bom = classifyBom(plain);
  if (study.hiddenOffRobot || excluded.length) {
    bom = markOffRobot(bom, study.instances ?? [], { useHidden: Boolean(study.hiddenOffRobot), excluded, nested: study.nestedInstances ?? [] });
  }
  const derived = deriveStudy({ ...study, bom }, { catalog });
  derived.sourcing = bom.length
    ? sourcingSummary(derived.bom, { materialColumn: (study.bomHeader ?? []).some((h) => /^material$/i.test(h)) }) : null;
  derived.caveats = caveats(derived);
  return derived;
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
/** A tab folder (its id is not an element id), other than the import folder, which holds no features. */
export function isTabFolder(t) {
  return t.type === "other" && Boolean(t.eid) && !/^[0-9a-f]{24}$/.test(t.eid) && !/import/i.test(`${t.eid} ${t.name}`);
}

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
  // A failing instance's tooltip runs on: "Faaaa <1> has error: Failed to resolve instance." (469, 2026-12-11).
  const plain = String(title).replace(/\s*\((Suppressed|Hidden|Rigid)\)/g, "").trim();
  const name = /^.*?<\d+>/.exec(plain)?.[0] ?? plain;
  return { name, suppressed: flags.includes("Suppressed"), hidden: flags.includes("Hidden"), rigid: flags.includes("Rigid") };
}

const base = (n) => String(n ?? "").replace(/\s*<\d+>\s*$/, "").trim();
const DRIVE_RE = /swerve|\bmk\d|maxswerve|\bmodule\b|drive ?train|\bdrive\b|chassis|\bframe\b|bellypan|belly pan|\bdtn/i;

/** The visible top-level instance most likely to be the drivetrain (most drive-like BOM rows under it, or a
 *  drive-like name), to frame whole-robot shots on: zoom-to-fit frames everything, and a camera's field-of-view body
 *  can be many times the robot's size (469-2026). Null when nothing looks like a drivetrain. */
export function pickChassisInstance(instances, bom) {
  const score = new Map();
  let group = null;
  // Under a wrapper (one top-level assembly holding the robot, 359-2026), the groups are its children.
  const depth = wrappedBom(bom) ? 1 : 0;
  for (const r of bom) {
    if (r.depth < depth) continue;
    if (r.depth === depth) group = base(r.name || r.description);
    if (group && DRIVE_RE.test(`${r.name} ${r.description}`)) score.set(group, (score.get(group) ?? 0) + 1);
  }
  const visible = instances.filter((i) => !i.hidden && !i.suppressed);
  const rank = (sc) => visible.map((i) => ({ i, s: (sc.get(base(i.name)) ?? 0) + (DRIVE_RE.test(i.name) ? 5 : 0) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const ranked = rank(score);
  if (ranked.length) return ranked[0].i;
  // Nothing drive-like by name (5460-2025, an import named by codes, its modules only by SKU): the group that holds
  // the battery, roboRIO, power distribution or bumpers is the drivetrain.
  const fallback = new Map();
  group = null;
  for (const r of bom) {
    if (r.depth < depth) continue;
    if (r.depth === depth) group = base(r.name || r.description);
    if (group && /battery|roborio|\bpd[hp]\b|power distribution|\bbumpers?\b/i.test(`${r.name} ${r.description}`)) fallback.set(group, (fallback.get(group) ?? 0) + 1);
  }
  return rank(fallback)[0]?.i ?? null;
}

/** True when the BOM's only top-level row is an assembly holding two or more subassemblies: a wrapper around the whole
 *  robot (359-2026: "Main" holds Drivebase, Turret, Climber and Bumper). Its children then act as the top level. */
export function wrappedBom(bom) {
  const tops = bom.filter((r) => r.depth === 0);
  return tops.length === 1 && Boolean(tops[0].isAssembly) && bom.filter((r) => r.depth === 1 && r.isAssembly).length >= 2;
}

/** The one visible top-level instance that wraps the robot, with its visible children ({name, children: [{name}]}),
 *  or null. Isolated shots and drivetrain framing then use the children (359-2026's "Main <1>"). */
export function wrapperOf(instances, nested = []) {
  const visible = instances.filter((i) => !i.hidden && !i.suppressed);
  if (visible.length !== 1) return null;
  const kids = nested.filter((n) => n.parent === visible[0].name && !n.hidden && !n.suppressed);
  return kids.length >= 2 ? { name: visible[0].name, children: kids.map((k) => ({ name: k.name })) } : null;
}

/** Linked top-level instances worth opening for their Part Studios' code: from another document, on the robot, and
 *  not bought (a COTS insert's document is the vendor's). One per document (linkedUrl /documents/<did>/...). */
export function linkedTargets(instances, bom, max = 12) {
  const cots = new Set(bom.filter((r) => r.depth === 0 && r.source === "cots").map((r) => base(r.name || r.description)));
  const off = new Set(bom.filter((r) => r.depth === 0 && r.offRobot).map((r) => base(r.name || r.description)));
  const seen = new Set();
  const out = [];
  for (const i of instances) {
    const did = i.linkedUrl?.match(/\/documents\/([0-9a-f]{24})/)?.[1];
    if (!did || i.hidden || i.suppressed || cots.has(base(i.name)) || off.has(base(i.name)) || seen.has(did)) continue;
    seen.add(did);
    out.push(i);
  }
  return out.slice(0, max);
}

/** Top-level instances that need a context shot (the part highlighted where it sits): parts placed straight into the
 *  robot assembly and generic names ("Part 3 <2>"), on the robot. */
export function contextTargets(instances, bom, max = 8) {
  const topParts = new Set(bom.filter((r) => r.depth === 0 && !r.isAssembly && !r.offRobot).map((r) => base(r.name || r.description)));
  return instances.filter((i) => !i.hidden && !i.suppressed &&
    (topParts.has(base(i.name)) || /^(part|part studio|body|assembly)\s*\d+$/i.test(base(i.name)))).slice(0, max);
}

/** True when the URL's document is one of ours (a robot or the scratch document in onshape/registry.json): a study
 *  may then use its editable workspace, as nobody else's view state can change. */
export function isOwnDocument(url, registry) {
  const did = String(url).match(/\/documents\/([0-9a-f]{24})/)?.[1];
  if (!did || !registry) return false;
  const ours = [...Object.values(registry.robots ?? {}).map((r) => r.did), registry.scratch?.did].filter(Boolean);
  return ours.includes(did);
}

export { featureListIncomplete } from "./study_insights.mjs";
