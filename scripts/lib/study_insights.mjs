// Derived findings for robot studies: material families, how team parts are made, stock, where bought parts came
// from, hardware and part numbering, duplicate subassemblies, FeatureScript usage per Part Studio, and the caveats a
// study should answer. Pure functions over a saved study.json, so kb_reclassify.mjs can rerun them without a browser.

// ---------- quantities ----------

/** Rows with `pieces`: quantity times every ancestor's quantity. A structured BOM gives each row's quantity per one
 *  of its parent (a "MAXSwerve Module" row of 2 lists 1 NEO), so totals must multiply down the tree. */
export function withPieces(rows) {
  const stack = [];
  return rows.map((row) => {
    stack.length = row.depth;
    const qty = row.qty || 1;
    const pieces = stack.reduce((a, b) => a * b, 1) * qty;
    stack[row.depth] = qty;
    return { ...row, pieces };
  });
}

/** The depth-0 row name above each row ("SHT0000"), for grouping by top-level subsystem. A robot wrapped in one
 *  top-level assembly (359-2026: "Main" holds Drivebase, Turret, Climber and Bumper) is grouped by the wrapper's
 *  subassemblies instead; parts placed straight in the wrapper keep the wrapper's name. */
export function withGroup(rows) {
  const tops = rows.filter((r) => r.depth === 0);
  const wrapped = tops.length === 1 && Boolean(tops[0].isAssembly) && rows.filter((r) => r.depth === 1 && r.isAssembly).length >= 2;
  let group = "", top = "";
  return rows.map((row) => {
    const name = (row.name || row.description || "").trim();
    if (row.depth === 0) group = top = name;
    else if (wrapped && row.depth === 1) group = row.isAssembly ? name : top;
    return { ...row, group };
  });
}

// ---------- materials ----------

const FAMILIES = [
  [/6061/, "6061 aluminium"], [/7075/, "7075 aluminium"], [/5052/, "5052 aluminium"], [/\b2024\b/, "2024 aluminium"],
  [/\b6063\b/, "6063 aluminium"],
  [/^alumin(i)?um$/i, "aluminium (alloy not given)"],
  [/\bpla\b/i, "PLA", true], [/\bpetg\b/i, "PETG", true], [/\babs\b/i, "ABS", true], [/\bonyx\b/i, "Onyx", true],
  [/\btpu\b/i, "TPU", true], [/3d[- ]?print|\bprinted\b/i, "printed (plastic not given)", true],
  [/glass.?filled nylon|nylon.*(gf|glass|cf|carbon)|(glass|carbon|\bcf|\bgf)\b.*nylon/i, "filled nylon"], [/\bnylon\b/i, "nylon"],
  [/polycarb/i, "polycarbonate"], [/polyprop|\bsrpp\b/i, "polypropylene"], [/acetal|delrin|\bpom\b/i, "acetal (Delrin)"],
  // Foam before polyethylene: 9470's bumper "crosslinked hdpe foam" is foam. Foam-core boards are not (carbon fibre below).
  [/^(?!.*(sandwi?c?h|board)).*(\bfoam\b|\bxpe\b)/i, "foam"],
  [/\bhdpe\b|uhmw|polyethylene/i, "polyethylene (HDPE/UHMW)"], [/carbon fi|\bcf\b|sandwi?ch board/i, "carbon fibre"],
  [/(300 series|30[0-9]\b).*stainless|stainless.*\b30[0-9]\b/i, "stainless steel (300 series)"],
  [/(400 series|4[0-9]{2}\b).*stainless|stainless.*\b4[0-9]{2}\b/i, "stainless steel (400 series)"],
  [/stainless/i, "stainless steel"], [/steel/i, "steel"], [/brass/i, "brass"], [/bronze/i, "bronze"],
  [/neoprene/i, "neoprene"], [/viton/i, "Viton"], [/silicone/i, "silicone"], [/urethane/i, "urethane"], [/rubber/i, "rubber"], [/balsa|birch|plywood|\bwood\b|maple|\boak\b|walnut|\bpine\b|poplar|cherry|mahogany|spruce|cedar|beech|\bmdf\b|hardboard/i, "wood"],
  [/foam|\bxpe\b|pool noodle/i, "foam"], [/neodymium|magnet/i, "magnet"], [/\baluminum|\baluminium/i, "aluminium (alloy not given)"],
];

/** {family, printed} for a BOM Material cell; null when there is none ("", "N/A"). A cell that names no material
 *  ("SDS MK5 Components", "Timing Belt", "Roborio") is family "not a material". */
export function materialFamily(raw) {
  const t = String(raw ?? "").trim();
  if (!t || /^(n\/?a|none|-+\s*none\s*-+)$/i.test(t)) return null;
  for (const [re, family, printed] of FAMILIES) {
    if (!re.test(t)) continue;
    // Any numbered alloy is its own family (1987's "Aluminum - 1060", 316's "Aluminum - 2024"), not "alloy not given".
    const alloy = family === "aluminium (alloy not given)" && /\b([1-7]\d{3})\b/.exec(t);
    return { family: alloy ? `${alloy[1]} aluminium` : family, printed: Boolean(printed) };
  }
  return { family: "not a material", printed: false };
}

// ---------- stock and process ----------

const NUM = String.raw`(\d+(?:\.\d+)?|\d+\/\d+|\.\d+)`;
const num = (s) => (s.includes("/") ? Number(s.split("/")[0]) / Number(s.split("/")[1]) : Number(s));

/** Stock read from a team part's name and description: {kind: "box tube"|"round tube"|"plate"|"tube", size, wall,
 *  length, thickness} (only what the text gives), or null. */
export function stockOf(row) {
  // Underscores separate words in generated names ("Deadaxle Tube_24.75_in", 359-2026).
  const t = [row.name, row.description].filter(Boolean).join(" ").replace(/_/g, " ");
  const box = new RegExp(`${NUM}"?\\s*x\\s*${NUM}"?(?:\\s*x\\s*${NUM}"?)?`, "i").exec(t);
  // Tube plugs, caps, inserts and clamps go on tube; they are not tube stock.
  if (/\btube\b/i.test(t) && !/\btubes?\s*(plugs?|caps?|inserts?|clamps?|end\s*caps?|nuts?)\b/i.test(t)) {
    const od = new RegExp(`${NUM}"?\\s*(?:in\\s*)?od\\b[^,)]*\\btube`, "i").exec(t);
    if (od) return { kind: "round tube", od: num(od[1]), ...lengthOf(t) };
    if (box) {
      const [a, b, c] = [box[1], box[2], box[3]].map((v) => (v === undefined ? undefined : num(v)));
      const out = { kind: "box tube", size: `${a}x${b}` };
      if (c !== undefined) { if (c < 0.3) out.wall = c; else out.length = c; }
      const len = lengthOf(t);
      return { ...out, ...(out.length === undefined ? len : {}) };
    }
    return { kind: "tube" };
  }
  // OD and ID with a length (2910-2026 Descriptions): a thin wall is round tube, a thick one a turned spacer.
  const odId = new RegExp(`${NUM}"?\\s*od\\b\\s*${NUM}"?\\s*id\\b`, "i").exec(t);
  if (odId) {
    const [od, id] = [num(odId[1]), num(odId[2])];
    return { kind: id / od >= 0.8 ? "round tube" : "spacer", od, id, ...lengthOf(t) };
  }
  const rod = new RegExp(`${NUM}"?\\s*(?:in\\s*)?(?:od\\s*)?round\\s*(?:stock|rod|bar)\\b`, "i").exec(t);
  if (rod) return { kind: "rod", diameter: num(rod[1]), ...lengthOf(t) };
  // A material-and-thickness code in the name (9470-2026: "-ALU25-" is 1/4" aluminium, "-POLY125-" 1/8"
  // polycarbonate); on a roller or tube it is the wall.
  const code = /-(?:ALU|AL|POLY|PC|SRPP|HDPE|UHMW|CF|G10|DELRIN|STEEL)(\d{2,4})-/i.exec(row.name ?? "");
  if (code) {
    const v = Number(`0.${code[1]}`);
    // "…-ALU25-ROLLERMOUNTINGPLATE" is a plate that holds a roller.
    const isTube = /roller|tube/i.test(row.name) && !/plate|mount|bracket|cap|hub|support|spacer/i.test(row.name);
    return isTube ? { kind: "round tube", wall: v } : { kind: "plate", thickness: v };
  }
  const thick = new RegExp(`${NUM}"?\\s*(?:in\\s*)?(?:thick|plate|sheet)`, "i").exec(t);
  // A part number before "PLATE" is not a thickness (1706: "C-RB-20-101_PLATE_INTAKE"); plates are under 2" thick.
  if (thick && num(thick[1]) < 2) return { kind: "plate", thickness: num(thick[1]) };
  if (/\b(plate|gusset|panel|sheet|bellypan|belly pan)\b/i.test(t)) return { kind: "plate" };
  return null;
}

function lengthOf(text) {
  const m = new RegExp(`${NUM}"?\\s*(?:in\\s*)?l\\b|\\(${NUM}"?\\s*l`, "i").exec(text);
  return m ? { length: num(m[1] ?? m[2]) } : {};
}

/** How a team part is most likely made, from its material family, name and stock: "printed", "bent sheet",
 *  "cut tube", "turned", "router-cut plate", "soft goods", "machined" or "unknown". A guess to check against shots. */
export function processOf(row, family = materialFamily(row.material), stock = stockOf(row)) {
  const t = [row.name, row.description, row.material].filter(Boolean).join(" ");
  if (family?.printed || /3d[- ]?print|\bprinted\b/i.test(t)) return "printed";
  const f = family?.family ?? "";
  if (stock?.kind?.includes("tube")) return "cut tube";
  if ((stock?.kind === "rod" || stock?.kind === "spacer") && /alumin|steel|brass|bronze|acetal|nylon/.test(f)) return "turned";
  if (/\b(shaft|axle|spacer|standoff|hub|bushing|pin|insert|collar|sleeve|hex)\b|thunderhex/i.test(t) && /alumin|steel|brass|bronze|acetal|nylon/.test(f)) {
    return "turned";
  }
  if (f === "5052 aluminium") return "bent sheet";
  // Wood is plywood or hardwood cut on the router (bumper backing), not soft goods.
  if (/foam|rubber/.test(f)) return "soft goods";
  if (/aluminium|polycarbonate|polypropylene|polyethylene|carbon fibre|acetal|wood/.test(f) || stock?.kind === "plate") {
    return "router-cut plate";
  }
  if (/steel|brass|bronze/.test(f)) return "machined";
  return "unknown";
}

// ---------- where bought parts came from ----------

const MCMASTER_RE = /(^|[^a-z0-9])\d{4,5}[a-z]\d{1,4}(?![a-z0-9])/i;
const VENDOR_SKU_RE = /^(wcp|ttb|rev|am|sds|ctre|vex|tb|swyft|ss)-|^\d{2,3}-\d{4,6}\b|^f?r\d+zz/i;
const STANDARD_RE = /^[A-Z][a-z]+(?: [a-z&]+)* (?:cap )?(?:screw|bolt|nut|washer|pin|rivet|ring)\b/;
const GENERATED_RE = /^\d+\s*T\s+(?:HTD|GT2|GT3|\d+M|\d+mm)\b.*\bbelt\b|^chain with \d+ links|^\d+L\s.*chain|^\d+ tooth x \d+mm .*belt|tooth custom pulley/i;
const FILE_RE = /^(?=[^a-z]*[a-z])[a-z0-9]+(-[a-z0-9]+){2,}$|\.(step|stp|sldprt|x_t)\b|_step\b/i;

/** Where a bought (cots) part's model most likely came from: "vendor-number" (FRCDesignLib or the vendor's own
 *  CAD: a vendor part number), "mcmaster", "onshape-standard" (Standard Content fasteners), "generated" (a
 *  FeatureScript made it: belts, chain, custom pulleys), "vendor-step" (an imported STEP file), or "other". */
export function cotsOrigin(row) {
  const pn = (row.partNumber ?? "").trim(), name = (row.name ?? "").trim(), desc = (row.description ?? "").trim();
  if (MCMASTER_RE.test(pn) || MCMASTER_RE.test(name) || /mcmaster/i.test(`${name} ${desc}`)) return "mcmaster";
  if (GENERATED_RE.test(name) || GENERATED_RE.test(desc)) return "generated";
  if (VENDOR_SKU_RE.test(pn) || VENDOR_SKU_RE.test(name) || /\((?:wcp|rev|ttb|am|sds|ctre)-?[\w-]*\)/i.test(name)) return "vendor-number";
  if (STANDARD_RE.test(name) && !pn) return "onshape-standard";
  if (FILE_RE.test(name)) return "vendor-step";
  return "other";
}

// ---------- hardware, numbering, duplicates ----------

const HARDWARE = [
  ["screws", /\b(screw|bolt|bhcs|shcs|fhcs|cap screw)\b/i], ["nuts", /\b(nut|nylock|locknut|nut strip)\b/i],
  ["washers", /\bwasher/i], ["rivets", /\brivets?\b/i], ["standoffs and spacers", /\b(standoff|spacer)\b/i],
  ["retainers", /\b(snap ?ring|retaining ring|e-clip|shaft collar|collar)\b/i],
];

/** Fastener counts (pieces) per kind, in total and per top-level subsystem, and their share of all part pieces. */
export function hardwareSummary(rows) {
  const total = {}, bySubsystem = {};
  let hardware = 0, parts = 0;
  for (const r of rows) {
    if (r.offRobot || r.isAssembly || r.ecad) continue;  // circuit-board layers are not parts
    parts += r.pieces ?? r.qty ?? 1;
    const text = `${r.name} ${r.description}`;
    const kind = HARDWARE.find(([, re]) => re.test(text))?.[0];
    if (!kind) continue;
    const n = r.pieces ?? r.qty ?? 1;
    hardware += n;
    total[kind] = (total[kind] ?? 0) + n;
    const g = (bySubsystem[r.group || "(top level)"] ??= {});
    g[kind] = (g[kind] ?? 0) + n;
  }
  return { total, bySubsystem, hardwarePieces: hardware, partPieces: parts, share: parts ? +(hardware / parts).toFixed(2) : 0 };
}

// Motors and cameras by model. Rows named after one but not one (back caps, pinions, mounts) are skipped.
const MOTORS = [
  ["Kraken X60", /kraken x60|\bwcp-0940\b/i], ["Kraken X44", /kraken x44/i], ["Falcon 500", /falcon 500/i], ["Minion", /\bminion\b/i],
  ["NEO Vortex", /\bvortex\b/i], ["NEO 550", /\bneo ?550\b/i], ["NEO", /\bneo\b/i], ["CIM", /\b(mini ?)?cim\b/i],
  ["775", /\b775\b/i], ["BAG", /\bbag motor\b|\bwith bag\b/i],
];
const CAMERAS = [
  ["Limelight 4", /limelight 4/i], ["Limelight 3G", /limelight 3g/i], ["Limelight 3", /limelight 3\b/i], ["Limelight 2", /limelight 2/i],
  ["Limelight", /limelight/i], ["Arducam", /arducam|uc-?844|ov9281|ov2311/i], ["camera", /\bcamera\b/i],
];
// "Support", "billet" and "shield" (604-2026) are mounts too, and a plural ("VR26A-1400A Limelights", 6800-2026) names a group of devices.
const NOT_DEVICE_RE = /\b(cap|shaft|pinion|gear|pulley|sprocket|mount|plate|adapter|input|spacer|bracket|key|holder|case|cover|shroud|frustum|fov|field of view|cable|wire|harness|standoff|nut|screw|washer|support|billet|shield|limelights|cameras)\b/i;
/** A mount, cover or part for a device rather than the device. The Description counts when the Name doesn't name a
 *  device itself (2910-2026 names parts by number: "32-01-38", description "Limelight Mount"). */
function notDevice(r) {
  // "Limelight 4_NO FOV" (5460-2025) is the camera without its field-of-view body.
  if (NOT_DEVICE_RE.test(String(r.name ?? "").replace(/no[ _-]?fov\b/i, ""))) return true;
  const named = [...MOTORS, ...CAMERAS].some(([, re]) => re.test(r.name ?? ""));
  return !named && NOT_DEVICE_RE.test(r.description ?? "");
}

/** Motors and cameras by model, in pieces, per top-level group. A motor modelled as an assembly with its own parts
 *  (4946's "Kraken X44 Brushless Motor" inside itself; 3005's "Neo Vortex and Spark Flex") counts once: rows inside a
 *  counted row are skipped. */
export function electricsInventory(rows) {
  const out = { motors: {}, cameras: {}, byGroup: {}, motorPieces: 0, cameraPieces: 0 };
  const counted = [];
  // Onshape gives identical parts one row. Sibling rows in a run with one name are the bodies of one imported model
  // (5460-2025, from SolidWorks: 36 rows "VersaPlanetary v2 Two Stage 100_1 with BAG", 3 rows "WCP-0940"): one device.
  const parentOf = (item) => item.split(".").slice(0, -1).join(".");
  let prev = null;
  for (const r of rows) {
    if (r.offRobot) continue;
    const item = String(r.item ?? "");
    if (counted.some((c) => item.startsWith(`${c}.`))) continue;
    // Only after a plain row: a motor modelled as an assembly, then a plain row of that name, are two motors (1706-2026).
    const body = prev && !prev.isAssembly && prev.name === r.name && prev.parent === parentOf(item) && !r.isAssembly;
    prev = { name: r.name, parent: parentOf(item), isAssembly: Boolean(r.isAssembly) };
    if (body) continue;
    const text = `${r.name ?? ""} ${r.description ?? ""}`;
    if (notDevice(r)) continue;
    const motor = MOTORS.find(([, re]) => re.test(text))?.[0];
    const camera = motor ? null : CAMERAS.find(([, re]) => re.test(text))?.[0];
    const kind = motor ? "motors" : camera ? "cameras" : null;
    if (!kind) continue;
    counted.push(item);
    const n = r.pieces ?? r.qty ?? 1, model = motor ?? camera;
    out[kind][model] = (out[kind][model] ?? 0) + n;
    out[kind === "motors" ? "motorPieces" : "cameraPieces"] += n;
    const g = (out.byGroup[r.group || "(top level)"] ??= { motors: 0, cameras: 0 });
    g[kind] += n;
  }
  return out;
}

const MECHANISM_WORDS = [["drive", /\bdrive\s*(train|base)?\b|\bdrivetrain\b|\bchassis\b|\bswerve\b/i], ["intake", /\bintake\b/i],
  ["shooter", /\bshooter\b|\blauncher\b|\bflywheel\b/i], ["hopper", /\bhopper\b|\bspindexer\b|\bindexer\b|\bfeeder\b/i],
  ["climber", /\bclimb(er)?\b|\bhang(er)?\b/i], ["turret", /\bturret\b/i], ["elevator", /\belevator\b|\blift\b/i],
  ["arm", /\barm\b|\bpivot\b|\bwrist\b/i]];
/** The mechanism a subassembly path names, from its deepest named level ("SHT0000 › SHT1000 Shooter" -> "shooter"). */
function mechanismWord(path) {
  for (const level of String(path).split(" › ").reverse()) {
    const hit = MECHANISM_WORDS.find(([, re]) => re.test(level));
    if (hit) return hit[0];
  }
  return null;
}

/** Subassemblies in different top-level groups with the same motors (two or more, by model): likely two versions of
 *  one mechanism shown together (469: SHT0000 › SHT1000 Shooter and the top-level SHT1100, 5 Kraken X44 each; INT0000
 *  and INT_1000, 2 Kraken X60 each). Each group offers its shallowest assembly per motor set. Returns
 *  [{motors: "5 Kraken X44", a: "path", b: "path"}]. */
export function sameMotorSets(rows) {
  const live = rows.filter((r) => !r.offRobot);
  const byItem = new Map(live.map((r) => [String(r.item), r]));
  const motorRows = [];
  for (const r of live) {
    const item = String(r.item);
    if (motorRows.some((m) => item.startsWith(`${m.item}.`)) || notDevice(r)) continue;
    const model = MOTORS.find(([, re]) => re.test(`${r.name ?? ""} ${r.description ?? ""}`))?.[0];
    if (model) motorRows.push({ item, model, n: r.qty ?? 1 });
  }
  // Motors per assembly, in the assembly's own units (quantities below it, not times its own quantity).
  const sig = new Map();
  for (const m of motorRows) {
    const parts = m.item.split(".");
    let mult = m.n;
    for (let i = parts.length - 1; i >= 1; i--) {
      const anc = parts.slice(0, i).join(".");
      const a = byItem.get(anc);
      if (!a?.isAssembly) break;
      const s = (sig.get(anc) ?? new Map()).set(m.model, ((sig.get(anc) ?? new Map()).get(m.model) ?? 0) + mult);
      sig.set(anc, s);
      mult *= a.qty ?? 1;
    }
  }
  const key = (m) => [...m.entries()].sort().map(([k, v]) => `${v} ${k}`).join(", ");
  const count = (m) => [...m.values()].reduce((a, b) => a + b, 0);
  const path = (item) => item.split(".").map((_, i, a) => byItem.get(a.slice(0, i + 1).join("."))?.name ?? "?").join(" › ");
  const best = new Map();  // "group|signature" -> shallowest item
  for (const [item, m] of sig) {
    if (count(m) < 2) continue;
    const parent = item.split(".").slice(0, -1).join(".");
    if (parent && sig.get(parent) && key(sig.get(parent)) === key(m)) continue;
    const g = byItem.get(item)?.group || item.split(".")[0];
    const k = `${g}|${key(m)}`;
    if (!best.has(k) || item.split(".").length < best.get(k).split(".").length) best.set(k, item);
  }
  const out = [];
  const entries = [...best.entries()];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [ki, ii] = entries[i], [kj, ij] = entries[j];
      if (ki.split("|")[1] !== kj.split("|")[1]) continue;
      const [na, nb] = [byItem.get(ii)?.name, byItem.get(ij)?.name];
      if (na && na === nb) continue;  // same name: duplicateAssemblies reports it
      // Two motors match by chance (4946's intake gearbox and feeder, 2 Kraken X44 each): below three, the names must
      // also share a letter code (INT0000 / INT_1000).
      const stem = (n) => /^[A-Za-z]{2,}/.exec(String(n ?? ""))?.[0].toUpperCase() ?? null;
      const motors = Number(ki.split("|")[1].split(", ").reduce((t, x) => t + parseInt(x, 10), 0));
      if (motors < 3 && (!stem(na) || stem(na) !== stem(nb))) continue;
      // Names that say which mechanism each is, and differ, are two mechanisms (1987: "Drive Train Assembly", whose
      // rotor hopper holds 3 Kraken X60, and "V5 intake", 3 more).
      const [wa, wb] = [mechanismWord(path(ii)), mechanismWord(path(ij))];
      if (wa && wb && wa !== wb) continue;
      out.push({ motors: ki.split("|")[1], a: path(ii), b: path(ij) });
    }
  }
  return out;
}

const CODE_PATTERNS = [
  ["letters+digits (SHT1101A, INT_MK2_1100-C)", /^[A-Z]{2,5}(?:_?MK\d+)?[_-]?\d{3,4}[A-Z]?(?:[-_][A-Z0-9]{1,3})?\b/],
  ["code before a colon (3A35: …)", /^[0-9A-Z]{1,5}(?:[-_][0-9A-Z]{1,5})?:\s/],
  ["kind letter and number (P-0101, A-0100)", /^[A-Z]-\d{4}\b/],
  ["team-season-subsystem-kind (5460-FRC25-101-D20)", /^\d{3,5}-[A-Z]{2,4}\d{2}-\d{3}-[A-Z]\d{2}\b/],
  ["team-year-subsystem-material (9470-2026-SHO-ALU25-MAIN)", /^\d{3,5}-\d{2}(?:\d{2})?-[A-Z]{2}[A-Z0-9]*(?:-[A-Z0-9]+)*\b/],
  ["prefix-season-kind-number-revision (6800: VR26P-2044E)", /^[A-Z]{1,3}\d{2}[A-Z]-\d{4}[A-Z]?\b/],
  ["robot-subsystem-number (1706: A-RB-10-001, RB-70-105)", /^(?:[A-Z]-)?[A-Z]{2}-(?:\d{2}|XX)-(?:\d{3}|[A-Z]-\d)/],
  ["team-year-kind-number (1678-25-P-0701)", /^\d{3,5}-\d{2}(?:\d{2})?-(?:[A-Z]-)?\d{3,4}\b/],
  ["digit groups (21-01-04, 32-17 …)", /^(?!(?:4|6|8|10|12)-(?:24|32|36|40)\b)\d{2}-\d{2}(?:-\d{1,3}[A-Za-z]?)?(?:\s|$)/],
  ["generic (Part 3, Part Studio 2)", /^(part|part studio|body|sketch|extrude|assembly)\s*\d+$/i],
];

/** The team's part-numbering habits over team rows: [{pattern, count, examples}], the share of team rows carrying a
 *  code, and how many keep a generic name. */
export function numberingScheme(rows) {
  const team = rows.filter((r) => r.source === "team" && !r.offRobot && !r.ecad);
  const out = CODE_PATTERNS.map(([pattern]) => ({ pattern, count: 0, examples: [] }));
  for (const r of team) {
    // The Part number's code first (1987 "PRT-077"; 6800 "VR26P-2044E", on a part still called "Part 1" or named after
    // the connector it holds, "SB120 Mount"), unless it is a vendor SKU: 1706's "A-RB-10-001-BACK" keeps the stock's
    // "WCP-1428" there, and the name carries the team code.
    const pn = (r.partNumber && !/^(n\/?a|-+)$/i.test(r.partNumber) ? r.partNumber : "").trim();
    const own = (r.name ?? "").trim();
    const genericAt = CODE_PATTERNS.findIndex(([p]) => p.startsWith("generic"));
    const at = (t) => (t ? CODE_PATTERNS.findIndex(([, re]) => re.test(t)) : -1);
    const vendorPn = /^(wcp|ttb|rev|am|sds|ctre|vex|mcm|tb|swyft|ss)-/i.test(pn);
    const [iName, iPn] = [at(own), vendorPn ? -1 : at(pn)];
    const useName = iName >= 0 && (iPn < 0 || iPn === genericAt);
    const i = useName ? iName : iPn;
    const name = useName ? own : pn;
    if (i < 0) continue;
    out[i].count += 1;
    // A code from the Part number column is shown with its part's name (1987: "PRT-077 (arm plate)").
    const example = name !== (r.name ?? "").trim() && r.name ? `${name} (${r.name})` : r.name;
    if (out[i].examples.length < 5 && !out[i].examples.includes(example)) out[i].examples.push(example);
  }
  const generic = out.find((p) => p.pattern.startsWith("generic")).count;
  const coded = out.reduce((t, p) => t + p.count, 0) - generic;
  return { patterns: out.filter((p) => p.count), coverage: team.length ? +(coded / team.length).toFixed(2) : 0,
    generic, teamRows: team.length };
}

const baseName = (n) => String(n ?? "").replace(/\s*<\d+>\s*$/, "").trim();
const codeOf = (n) => /^([A-Z]{2,5})[_-]?(?:MK\d+_)?(\d{3,4})/.exec(baseName(n))?.slice(1).join("") ?? null;

/** Team subassemblies that appear in more than one on-robot top-level group, or both at the top level and inside
 *  another group (469: "SHT2000 Turret" in SHT0000 and SHT4000_V2; INT_1000 at the top and inside INT0000). Counts
 *  then include the duplicate. Also top-level instances whose code matches a nested assembly elsewhere with a
 *  version suffix ("SHT4000_V2" beside "SHT4000 Indexer"): likely two versions of one subsystem shown together. */
export function duplicateAssemblies(rows, { nested = [], instances = [] } = {}) {
  const where = new Map();
  const tops = new Set();
  const ancestorsOf = new Map();  // name -> [ancestor names of each occurrence]
  const stack = [];
  for (const r of rows) {
    const n = baseName(r.name || r.description);
    stack.length = r.depth;
    stack[r.depth] = n;
    if (r.offRobot || !r.isAssembly || r.source === "cots") continue;
    if (r.depth === 0) tops.add(n);
    if (!where.has(n)) where.set(n, new Set());
    where.get(n).add(r.depth === 0 ? "(top level)" : r.group);
    if (!ancestorsOf.has(n)) ancestorsOf.set(n, []);
    ancestorsOf.get(n).push(stack.slice(0, r.depth));
  }
  // Generic and generator names ("Assembly 2", 2910's "Custom Spacer Stack") repeat without being one design twice.
  const generated = (n) => /^(part|assembly|part studio)\s*\d+$/i.test(n) || /\bcustom\b/i.test(n);
  const dupNames = new Set([...where].filter(([n, groups]) => !generated(n) &&
    (groups.size > 1 || (tops.has(n) && [...groups].some((g) => g !== "(top level)")))).map(([n]) => n));
  // Where each copy is linked from (readNested captures it for repeated subassemblies; top-level instances carry
  // linkedUrl): one document element in every copy means one part inserted in several places.
  const srcOf = (url) => /\/documents\/([0-9a-f]{24})\/[wvm]\/[0-9a-f]{24}\/e\/([0-9a-f]{24})/.exec(url ?? "")?.slice(1, 3).join("/") ?? null;
  const duplicates = [...dupNames].map((name) => {
    const d = { name, groups: [...where.get(name)] };
    // A duplicate whose every occurrence sits inside another duplicate follows from it (469: DTN4002 inside the
    // duplicated SHT2000 Turret); its caveat folds into the outer one.
    const within = (ancestorsOf.get(name) ?? []).every((anc) => anc.some((a) => a !== name && dupNames.has(a)));
    if (within) d.inside = (ancestorsOf.get(name)[0] ?? []).filter((a) => dupNames.has(a)).at(-1);
    const sources = [
      ...nested.filter((x) => baseName(x.name) === name && x.linkedUrl).map((x) => ({ where: baseName(x.parent), source: srcOf(x.linkedUrl) })),
      ...instances.filter((x) => baseName(x.name) === name && x.linkedUrl).map((x) => ({ where: "(top level)", source: srcOf(x.linkedUrl) })),
    ].filter((x) => x.source);
    if (sources.length) {
      d.sources = sources;
      if (sources.length > 1) d.sameSource = sources.every((x) => x.source === sources[0].source);
    }
    return d;
  });
  const versions = [];
  for (const top of tops) {
    if (!/(_v\d+|\bv\d+|_mk\d+|\bmk\d+|_new|_old)\b/i.test(top)) continue;
    const code = codeOf(top);
    if (!code) continue;
    const twins = [...where.keys()].filter((n) => n !== top && codeOf(n) === code);
    if (twins.length) versions.push({ name: top, alsoShown: twins });
  }
  return { duplicates, versions };
}

// ---------- mass and appearance ----------

const MASS_UNITS = { lb: 0.45359237, lbs: 0.45359237, kg: 1, g: 0.001, oz: 0.028349523 };

/** "1.234 lb" -> kilograms, or null. */
export function parseMass(text) {
  const m = /([\d.,]+)\s*(lbs?|kg|g|oz)\b/i.exec(String(text ?? ""));
  return m ? Number(m[1].replace(/,/g, "")) * MASS_UNITS[m[2].toLowerCase()] : null;
}

/** Mass per top-level subsystem and in total (kg), from leaf rows' Mass cells times pieces; null without a column. */
export function massSummary(rows, header = []) {
  if (!header.some((h) => /^mass$/i.test(h))) return null;
  const bySubsystem = {}, team = [];
  let total = 0, missing = 0, battery = 0, bumpers = 0;
  const path = [];
  for (const r of rows) {
    path.length = r.depth ?? 0;
    path[r.depth ?? 0] = r.name ?? "";
    if (r.offRobot || r.isAssembly || r.ecad) continue;
    const kg = parseMass(r.mass);
    if (kg === null) { missing += 1; continue; }
    // The weight limit leaves out the battery and the bumpers, which the BOM includes (4946: 12.9 lb and 21.6 lb).
    // Bumpers are often a subassembly inside the drivetrain (469: 469_2026A_DTN_0000 › BMP0000), so every ancestor counts.
    const isBattery = /\bbattery\b/i.test(r.name) && !/bracket|mount|holder|strap|plate|panel|standoff|spacer|tray|connector|housing|cable|lead|wire|terminal/i.test(r.name);
    // Level by level: "1: Drivetrain & Bumpers" (3005-2025) names the whole drivetrain, not its bumpers.
    const bumperLevel = (n) => /bumper|\bbmp\d/i.test(n) && !/drive ?train|drive ?base|chassis|\bdtn/i.test(n);
    // Some teams put the bumper parts straight into the drivetrain with no bumper assembly (9470-2026: "…-BACKING" in
    // 1/8" 5052 and "…-FOAM" in crosslinked foam), so the part's own name or its foam material marks it too. Foam-core
    // boards (2910's "CF Foam Sandwhich Board", 316's "Foamcore") and foam wheels or rollers are not bumpers.
    // "Backing" alone names other plates too (6800-2026: a shooter's "Feeder Backing" and "Hood Backing"), so it counts
    // only in the drivetrain or frame.
    const inDrive = [r.group ?? "", ...path].some((n) => /drive|chassis|frame|\bdt|\bdri\b/i.test(n));
    const ownBumper = ((/\bbacking\b/i.test(r.name) && inDrive) || /\bfoam\b|pool noodle|backer rod/i.test(r.name) ||
      /foam|pool noodle|backer rod/i.test(r.material ?? "")) && !/sandwi?c?h|board|core|wheel|roller|tread|intake/i.test(`${r.name} ${r.material ?? ""}`);
    const isBumper = !isBattery && ([r.group ?? "", ...path].some(bumperLevel) || ownBumper);
    if (isBattery) battery += kg * (r.pieces ?? r.qty ?? 1);
    else if (isBumper) bumpers += kg * (r.pieces ?? r.qty ?? 1);
    if (r.source === "team") {
      team.push({ name: r.name, material: r.material ?? "", lb: +(kg / MASS_UNITS.lb).toFixed(2), group: r.group ?? "", ...(isBumper ? { bumper: true } : {}) });
    }
    const m = kg * (r.pieces ?? r.qty ?? 1);
    total += m;
    bySubsystem[r.group || "(top level)"] = (bySubsystem[r.group || "(top level)"] ?? 0) + m;
  }
  const round = (x) => +x.toFixed(2);
  return { totalKg: round(total), totalLb: round(total / MASS_UNITS.lb), rowsWithoutMass: missing,
    batteryLb: round(battery / MASS_UNITS.lb), bumpersLb: round(bumpers / MASS_UNITS.lb), robotLb: round((total - battery - bumpers) / MASS_UNITS.lb),
    bySubsystemKg: Object.fromEntries(Object.entries(bySubsystem).map(([k, v]) => [k, round(v)])),
    heaviestTeamParts: team.sort((a, b) => b.lb - a.lb).slice(0, 5) };
}

/** A plain colour name for a BOM Appearance cell ("rgb(77, 74, 67)", "rgba(234, 234, 234, 0.33)"): "translucent …"
 *  below 0.8 opacity, greys by lightness, else a hue with light/dark. Other text passes through. */
export function colorName(text) {
  const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/i.exec(String(text ?? ""));
  if (!m) return String(text ?? "").trim() || "(none)";
  const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255);
  const alpha = m[4] === undefined ? 1 : Number(m[4]);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let name;
  if (sat < 0.15 || d < 0.1) name = l < 0.15 ? "black" : l < 0.4 ? "dark grey" : l < 0.7 ? "grey" : l < 0.93 ? "light grey" : "white";
  else {
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    const hue = h < 15 || h >= 345 ? "red" : h < 45 ? "orange" : h < 70 ? "yellow" : h < 160 ? "green" : h < 200 ? "cyan" : h < 255 ? "blue" : h < 290 ? "purple" : "magenta";
    name = (l < 0.3 ? "dark " : l > 0.7 ? "light " : "") + hue;
  }
  return alpha < 0.8 ? `translucent ${name}` : name;
}

/** Team parts' appearance per material family: {family: {colour name: pieces}}; null without an Appearance column. */
export function appearanceSummary(rows, header = []) {
  if (!header.some((h) => /^appearance$/i.test(h))) return null;
  const out = {};
  for (const r of rows) {
    if (r.offRobot || r.isAssembly || r.ecad || r.source !== "team" || !r.appearance) continue;
    const f = materialFamily(r.material)?.family ?? "(no material)";
    const c = colorName(r.appearance);
    (out[f] ??= {})[c] = (out[f][c] ?? 0) + (r.pieces ?? r.qty ?? 1);
  }
  return out;
}

// ---------- FeatureScript usage ----------

// A custom feature's namespace: d<did>::v<vid>::e<eid>::m<mv> from another document, e<eid>::m<mv> from a Feature
// Studio in the same document (Test Robot's drivetrainFrame, 2026-12-11).
const NS_RE = String.raw`(?:d([0-9a-f]{24})::v([0-9a-f]{24})::)?e([0-9a-f]{24})::m([0-9a-f]{24})`;

/** Features in a Part Studio's Show-code text: [{fid, call, library, did, eid, sameDocument, nameTemplate}] in
 *  feature order, plus counts. `library` is the catalog entry's name when the call's document and element are in
 *  onshape/catalog/features.json; for a Feature Studio in the same document, the symbol (deriveStudy adds the tab's
 *  name); else a name from the feature's name template, else the symbol. Built-ins have library null. */
const libraryKey = (f) => `${f.did}/${f.eid}/${f.call}`;

/** Library names for features from other documents, keyed by did/eid/symbol: the catalog's name, else the commonest
 *  descriptive feature name across every given feature (teams rename instances: 3005 renamed Surface Text features
 *  "3A09"… after the parts they label), else the symbol. A generic symbol ("myFeature", the Feature Studio default)
 *  with no descriptive name keeps the studio's id, so two such studios stay apart. */
export function libraryNames(features, catalog = {}) {
  const known = new Map(Object.values(catalog).map((e) => [`${e.did}/${e.eid}`, e.name]));
  const votes = new Map(), out = new Map();
  for (const f of features.filter((x) => x.did)) {
    const k = libraryKey(f);
    if (known.has(`${f.did}/${f.eid}`)) { out.set(k, known.get(`${f.did}/${f.eid}`)); continue; }
    const v = votes.get(k) ?? votes.set(k, new Map()).get(k);
    const t = f.nameTemplate && !/^#/.test(f.nameTemplate)
      ? f.nameTemplate.replace(/\s*\(?#\w+[^)]*\)?/g, "").replace(/\s+\d+$/, "").trim() : "";
    if (/[A-Za-z]{4,}/.test(t)) v.set(t, (v.get(t) ?? 0) + 1);
    if (!out.has(k)) {
      out.set(k, /^(myFeature|feature|newFeature|customFeature)$/i.test(f.call) ? `${f.call} [e${f.eid.slice(0, 6)}]` : f.call);
    }
  }
  for (const [k, v] of votes) {
    const best = [...v.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (best) out.set(k, best);
  }
  return out;
}

export function featureUsage(code, catalog = {}) {
  const known = new Map(Object.values(catalog).map((e) => [`${e.did}/${e.eid}`, e.name]));
  const blocks = [...String(code).matchAll(/features\.(\w+) = function\(id\)/g)];
  const features = blocks.map((m) => {
    const fid = m[1];
    // The call usually sits in the feature's own block, but a block can hold other blocks before its call
    // (3005-2025-block: sketches wrapped in `if (true) { ... }`), so search on from the block's start. Ids are unique.
    const callRe = new RegExp(`(?:${NS_RE}::)?(\\w+)\\(context, id \\+ "${fid}"`, "g");
    callRe.lastIndex = m.index;
    const call = callRe.exec(code);
    const lead = code.slice(m.index, call ? call.index : m.index + 2000);
    const NAME_RE = /"Feature Name" : "((?:[^"\\]|\\.)*)"/g;
    if (!call) return { fid, call: null, library: null, nameTemplate: [...lead.matchAll(NAME_RE)].pop()?.[1] ?? null };
    // The call's parameters run to the next feature's annotation: usually one line, but a Derived feature's
    // buildFunction can span lines (3005-2024: `function() { return d…::v…::e…::m…::build(); }`).
    const from = call.index + call[0].length;
    const next = code.indexOf("annotation {", from);
    const body = code.slice(from, Math.min(next < 0 ? code.length : next, from + 6000));
    const nameTemplate = [...lead.matchAll(NAME_RE)].pop()?.[1] ?? [...body.matchAll(NAME_RE)][0]?.[1] ?? null;
    const [, did, , eid, , symbol] = call;
    if (!eid) {
      const out = { fid, call: symbol, library: null, nameTemplate };
      // A Derived feature names the Part Studio it pulls parts from as a namespace in its parameters (3005 derives
      // each subsystem's blocks from its Block CAD document, the High Fidelity Block CAD workflow).
      if (/derive/i.test(symbol)) {
        const src = new RegExp(NS_RE).exec(body);
        if (src) out.derivedFrom = { did: src[1] ?? null, vid: src[2] ?? null, eid: src[3] };
      }
      const bound = /"endBound" : BoundingType\.(\w+)/.exec(body)?.[1];
      if (bound && /extrude/i.test(symbol)) out.endBound = bound;
      return out;
    }
    if (!did) return { fid, call: symbol, library: symbol, did: null, eid, sameDocument: true, nameTemplate };
    return { fid, call: symbol, library: null, did, eid, nameTemplate };
  });
  const names = libraryNames(features, catalog);
  for (const f of features) if (f.did) f.library = names.get(libraryKey(f));
  const builtin = {}, custom = {};
  for (const f of features) {
    if (!f.call) continue;
    if (f.library) custom[f.library] = (custom[f.library] ?? 0) + 1;
    else builtin[f.call] = (builtin[f.call] ?? 0) + 1;
  }
  const out = { features, builtin, custom };
  // Extrude end conditions: the block-CAD workflow builds detail "up to face" of the derived blocks, never blind.
  const bounds = countBy(features.filter((f) => f.endBound), (f) => f.endBound);
  if (Object.keys(bounds).length) out.extrudeBounds = bounds;
  return out;
}

/** Where a study's Part Studios derive parts from: [{did, eid, vid, doc, studios: [studio]}], most-used first. `doc`
 *  names the source when the study opened it (a linked document's title, a tab of this document), else null: a
 *  Block CAD document is not an instance of the robot, so its name comes from the notes. */
export function deriveSources(code, study = {}) {
  const docOf = (did) => (study.linkedDocs ?? []).find((d) => did && d.url?.includes(`/documents/${did}`))?.title ?? null;
  const ownDid = String(study.studiedFrom ?? study.url ?? "").match(/\/documents\/([0-9a-f]{24})/)?.[1];
  const tabName = new Map((study.tabs ?? []).map((t) => [t.eid, t.name]));
  const by = new Map();
  for (const c of code) {
    for (const f of c.usage?.features ?? []) {
      if (!f.derivedFrom) continue;
      const { did, vid, eid } = f.derivedFrom;
      // No did: the studio's own document, which for a linked document's studio is that document, not the robot's.
      const home = !did && c.doc && c.doc !== "main" ? c.doc : null;
      const k = `${did ?? home ?? "same"}/${eid}`;
      if (!by.has(k)) {
        const same = !home && (!did || did === ownDid);
        const doc = home ? `${home} (same document)` : same ? `this document${tabName.has(eid) ? ` › ${tabName.get(eid)}` : ""}` : docOf(did);
        by.set(k, { did: did ?? null, eid, vid, doc, studios: [] });
      }
      const e = by.get(k);
      if (!e.studios.includes(c.studio)) e.studios.push(c.studio);
    }
  }
  return [...by.values()].sort((a, b) => b.studios.length - a.studios.length);
}

const BUILTIN_NAME_RE = /^(sketch|extrude|revolve|sweep|loft|fillet|chamfer|shell|draft|plane|mirror|boolean|split|transform|delete part|pattern|linear pattern|circular pattern|curve pattern|hole|thicken|enclose|rib|wrap|helix|move face|replace face|offset surface|delete face|modify fillet|variable|mate connector|derived|sheet metal|finish sheet metal|flange|bend|corner break|composite part|ø .*)\b/i;
// Built-in Show-code calls that make bodies.
const MAKER_RE = /^(extrude|revolve|sweep|loft|thicken|enclose|derive|importDerived|sheetMetal|linearPattern|circularPattern|curvePattern|mirror|transform|fCuboid|fCylinder|cube|cylinder|sphere|opExtrude)/i;
// Custom features that change parts rather than make them (469's "Part Lighten" and "Fillet All Edges"): which parts
// they touch shows in the Part Studio shots (pockets, rounded edges), so they raise no caveat.
// Tube Converter turns the team's own blank parts (469's RLF0201…) into tube, so it changes parts too.
// Dogbones, corner overcuts and laser joints (3005) relieve or slot existing plates for cutting.
const MODIFIER_RE = /fillet|chamfer|lighten|pocket|lattice|isogrid|\bholes?\b|edge|bevel|engrave|label|\btext\b|counterbore|countersink|shell|rib|converter|dogbone|overcut|relief|joint/i;
// Features that never make or change parts (layout helpers).
const NO_PART_RE = /^(origin cube|frc design functions|variable|configuration|named view|parametric part numbers)|variables?\b/i;  // 3005's refVariables
// Part-name shapes that only a generator makes, with the feature-name test that marks the generator.
const SIGNATURES = [
  { part: /^tube \d.*"x/i, feature: /tube|box ?tube|converter/i, library: "Tube Converter (or a box-tube feature)" },
  { part: /^(\d+)\s*T\s+\S+.*\bbelt\b/i, feature: /belt/i, library: "belt generator" },
  { part: /tooth custom pulley|^\d+t custom htd/i, feature: /pulley/i, library: "pulley generator" },
  { part: /^chain with \d+ links|^\d+L\s.*chain/i, feature: /chain/i, library: "chain generator" },
  { part: /custom spacer/i, feature: /spacer/i, library: "spacer generator" },
  { part: /3d-print adapter|print insert/i, feature: /insert|adapter/i, library: "printed hex insert" },
];

/** Parts tied to the features that made them, from names alone, for one Part Studio's UI list (features, then
 *  "Parts (n)", then part names). Returns {parts, matched: [{part, feature, how}], customUnmatched: [feature],
 *  names: {fid: feature-list name} (with Show code)}:
 *  customUnmatched lists part-making features that look non-built-in, with no part tied to them, in a studio with
 *  more than one part (with one part, everything applies to it); `modifiers` lists custom features that change parts
 *  (pocketing, fillets), whose targets show in the shots. */
export function matchPartsToFeatures(list, usage = null) {
  const at = list.findIndex((t) => /^parts \(\d+\)$/i.test(t));
  const parts = at >= 0 ? list.slice(at + 1) : [];
  const head = (at >= 0 ? list.slice(0, at) : list).filter((t) => !/^(default geometry|origin|top|front|right)$/i.test(t));
  // Folders ("Top & Bottom Panels (8)") hide their features in the UI list (3005 files every feature in one), so
  // Show code's feature names are added: they include the features inside folders.
  const folders = head.filter((t) => /^.+ \(\d+\)$/.test(t));
  const shown = head.filter((t) => !folders.includes(t)).map((t) => t.split("\n").at(-1));  // "ST\nSurface Text 1": icon text first
  const fromCode = (usage?.features ?? []).map((f) => f.nameTemplate).filter((t) => t && !t.includes("#"));
  const features = [...new Set([...shown, ...fromCode])];
  const matched = [];
  for (const part of parts) {
    const exact = features.find((f) => f === part || part.startsWith(`${f} `) || part.startsWith(`${f}:`));
    if (exact) { matched.push({ part, feature: exact, how: "same name" }); continue; }
    const belt = /^(\d+)\s*T\s+(\S+)/i.exec(part);
    const sameBelt = belt && features.find((f) => new RegExp(`^${belt[1]}\\s*T\\s+${belt[2].replace(/\W/g, "\\$&")}\\b`, "i").test(f));
    if (sameBelt) { matched.push({ part, feature: sameBelt, how: "belt size" }); continue; }
    const sig = SIGNATURES.find((s) => s.part.test(part));
    if (sig) {
      // Several parts of one signature (two tubes) go to several such features in order, then share the last.
      const candidates = features.filter((x) => sig.feature.test(x) && !BUILTIN_NAME_RE.test(x));
      const f = candidates.find((x) => !matched.some((m) => m.feature === x)) ?? candidates.at(-1);
      // No such name in the list (the feature sits in a folder and its name is all placeholders, like 3005's
      // "#teeth teeth (#pitch mm) Belt"): a Show-code custom feature that fits the signature.
      const coded = !f && usage?.features.find((u) => u.library && sig.feature.test(`${u.nameTemplate ?? ""} ${u.library}`));
      matched.push({ part, feature: f ?? coded?.nameTemplate ?? null, library: coded?.library ?? sig.library, how: "name signature" });
    }
  }
  // Show-code features by their feature-list names: the name template with "#x" placeholders as wildcards, else the
  // template, else the symbol.
  const used = new Set();
  const uiName = (f) => {
    const t = f.nameTemplate;
    if (t && /[A-Za-z]{2,}/.test(t.replace(/#\w+/g, ""))) {  // "#_name" alone would match any feature
      const re = new RegExp(`^${t.split(/#\w+/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}( \\d+)?$`, "i");
      const hit = features.find((x) => !used.has(x) && re.test(x));
      if (hit) { used.add(hit); return hit; }
    }
    const byName = features.find((x) => !used.has(x) && !BUILTIN_NAME_RE.test(x) &&
      [f.call, f.library].some((n) => n && x.toLowerCase().startsWith(String(n).toLowerCase())));
    if (byName) { used.add(byName); return byName; }
    return t && !t.includes("#") ? t : f.call;
  };
  const customs = usage ? usage.features.filter((f) => f.library && !NO_PART_RE.test(f.library)).map((f) => ({ ...f, ui: uiName(f) })) : [];
  const isModifier = (name) => MODIFIER_RE.test(name);
  const makers = customs.filter((f) => !isModifier(`${f.library} ${f.ui}`));
  const modifiers = [...new Set(customs.filter((f) => isModifier(`${f.library} ${f.ui}`)).map((f) => f.library))];
  // One part-making custom feature and no built-in that makes bodies: every part comes from it (Test Robot's drivetrainFrame).
  const builtinMakers = usage ? Object.keys(usage.builtin ?? {}).filter((b) => MAKER_RE.test(b)) : [];
  if (usage && makers.length === 1 && !builtinMakers.length) {
    for (const part of parts) {
      if (!matched.some((m) => m.part === part)) matched.push({ part, feature: makers[0].ui, library: makers[0].library, how: "only part-making feature" });
    }
  }
  // A part-making feature and exactly one untied part sharing a telling word ("Belt & Pulley Gen" -> "23t pulley hex").
  const words = (t) => new Set(String(t).toLowerCase().match(/[a-z]{4,}/g)?.filter((w) => !/^(part|parts|feature|custom|single|tooth|with|from|studio|generator|gen)$/.test(w)) ?? []);
  for (const f of makers) {
    if (matched.some((m) => m.feature === f.ui)) continue;
    const fw = words(`${f.library} ${f.ui}`);
    const hits = parts.filter((p) => !matched.some((m) => m.part === p) && [...words(p)].some((w) => fw.has(w)));
    if (hits.length === 1) matched.push({ part: hits[0], feature: f.ui, library: f.library, how: "shared word" });
  }
  const makesParts = (f) => !NO_PART_RE.test(f) && !isModifier(f);
  // A library tied once is known for every call (Robot belt 1, 2, 3). An untied feature shows by its feature-list
  // name, or by its library when only the symbol is known ("myFeature [e8db1f4]", not "myFeature").
  const tiedLibs = new Set(matched.map((m) => m.library).filter(Boolean));
  // A belt tied by its size ("41T 5M Belt - 200.98mm" → "41T 5M 9mm Wide Belt") was made by the studio's belt
  // generator, whose Show code name is only a template ("#_name"; 469's "Belt & Chain Gen", found 2026-12-14).
  if (usage && matched.some((m) => m.how === "belt size")) {
    for (const f of usage.features) if (f.library && /belt|chain/i.test(`${f.library} ${f.call}`)) tiedLibs.add(f.library);
  }
  const customLooking = (usage ? makers.filter((f) => !tiedLibs.has(f.library)).map((f) => (f.ui === f.call ? f.library : f.ui))
    // Without Show code a renamed built-in ("pivot plate", "Swerve outline") looks custom: only names still in a
    // feature's default shape ("Chain Generator 1", "Spur gear (? teeth)", "Hex Shaft (WCP)") count (5940-2025, a
    // view-only link share).
    : features.filter((f) => !BUILTIN_NAME_RE.test(f) && !parts.includes(f) && !/^#/.test(f) &&
      (/\s\d+$/.test(f) || /\(((\?|\d+)\s*\w+|[A-Z]{2,})\)$/.test(f)))).filter(makesParts);
  const tied = new Set(matched.map((m) => m.feature));
  const customUnmatched = parts.length > 1 ? [...new Set(customLooking.filter((f) => !tied.has(f)))] : [];
  const names = Object.fromEntries(customs.map((f) => [f.fid, f.ui]));  // Show-code fid -> feature-list name
  return { parts, matched, customUnmatched, ...(folders.length ? { folders } : {}), ...(usage ? { names, modifiers } : {}) };
}

// ---------- caveats ----------

const UNUSED_RE = /\b(old|unused|backup|copy|test|wip|scrap|archive|delete|temp|spare|do not use|ignore)\b/i;
const GENERIC_RE = /^(part|part studio|body|assembly)\s*\d+$/i;
const GAME_PIECE_RE = /^(fuel|frc game piece|game ?piece|note|coral|algae|cargo|power cell)(\s*\d+)?$/i;
const VENDOR_STYLE_RE = /\((?:[^)]*\b(bore|od|id|wd|wide|dp|durometer|\d+a)\b[^)]*)\)/i;

/** What a study should answer or ask about, as [{kind, where, detail, ask}]. `ask` is the question for the owner (or
 *  for the notes, for a public robot). Built from the derived study (see deriveStudy). */
export function caveats(study) {
  const out = [];
  // The same finding twice says nothing new (1678-2025: two gearboxes in one group split into the same bodies).
  const add = (kind, where, detail, ask = null) => {
    if (!out.some((c) => c.kind === kind && c.where === where && c.detail === detail)) out.push({ kind, where, detail, ask });
  };
  const rows = study.bom ?? [];
  const inst = study.instances ?? [];
  const offNames = new Set(rows.filter((r) => r.depth === 0 && r.offRobot).map((r) => baseName(r.name || r.description)));
  const onRobot = inst.filter((i) => !i.hidden && !i.suppressed && !offNames.has(baseName(i.name)));

  const dups = study.duplicates?.duplicates ?? [];
  for (const d of dups.filter((x) => !x.inside)) {
    const inner = dups.filter((x) => x.inside === d.name).map((x) => x.name);
    const src = d.sameSource === true ? `; every copy links to the same element (${d.sources[0].source}), so it is one part inserted ${d.sources.length} times`
      : d.sameSource === false ? "; the copies link to different elements, so they are different designs under one name" : "";
    add("duplicate subassembly", d.name, `appears in ${d.groups.join(", ")}${inner.length ? `, with ${inner.join(", ")} inside it` : ""}; BOM counts include every copy${src}`,
      d.sameSource === true ? `Is ${d.name} placed once on the robot (count one copy)?` : `Which copy of ${d.name} is the real one?`);
  }
  for (const v of study.duplicates?.versions ?? []) {
    add("two versions shown", v.name, `shown beside ${v.alsoShown.join(", ")}`, `Was ${v.name} built instead of ${v.alsoShown[0]}, or both?`);
  }
  const topParts = new Set(rows.filter((r) => r.depth === 0 && !r.isAssembly && !r.offRobot).map((r) => baseName(r.name || r.description)));
  const loose = onRobot.filter((i) => topParts.has(baseName(i.name)) || GENERIC_RE.test(baseName(i.name)));
  for (const i of loose) {
    add(GENERIC_RE.test(baseName(i.name)) ? "generic name" : "loose part at top level", i.name,
      topParts.has(baseName(i.name)) ? "a part placed straight into the robot assembly; see its context shot"
        : "a subassembly with a generic name; its isolated shots and contents say what it is",
      `What does ${i.name} do, and is it on the robot?`);
  }
  for (const i of onRobot.filter((x) => UNUSED_RE.test(x.name))) {
    add("name suggests unused", i.name, "visible, but its name suggests it is not on the robot", `Is ${i.name} on the robot?`);
  }
  const cut = (study.code ?? []).filter((c) => !c.error && study.features && featureListIncomplete(study.features[c.studio]));
  if (cut.length) {
    add("feature list incomplete", cut.map((c) => c.studio).join(", "),
      "empty, or fewer parts than its Parts folder says; feature-to-part ties are partial. Fix with --only features", null);
  }
  // One level down in the instance tree (`nestedInstances`): what the owner hid inside a subassembly, and copies shown
  // inside a subassembly of something hidden at the top level (469: DTN4481 hidden on its own, shown inside SHT0000).
  // Children the owner already placed off the robot (excluded BOM paths: their depth-1 rows are offRobot) need no caveat.
  const offChildren = new Set();
  let topName = "";
  for (const r of rows) {
    if (r.depth === 0) topName = baseName(r.name || r.description);
    if (r.depth === 1 && r.offRobot && !offNames.has(topName)) offChildren.add(`${topName}|${baseName(r.name || r.description)}`);
  }
  const nested = (study.nestedInstances ?? []).filter((n) => !offNames.has(baseName(n.parent)) &&
    !offChildren.has(`${baseName(n.parent)}|${baseName(n.name)}`));
  // Origin Cubes are layout references that teams hide and the BOM leaves out (2910-2026 hides one in each subassembly).
  const hiddenInside = nested.filter((n) => n.hidden && !/^origin cube\b/i.test(baseName(n.name)));
  if (hiddenInside.length) {
    add("hidden inside a subassembly", hiddenInside.map((n) => `${baseName(n.parent)} › ${n.name}`).join(", "),
      study.hiddenOffRobot ? "left out of the counts with the rest of what the owner hid" : "the BOM still counts these; hidden usually means not on the robot",
      study.hiddenOffRobot ? null : "Are the hidden parts inside subassemblies on the robot?");
  }
  const hiddenTop = new Set(inst.filter((i) => i.hidden || i.suppressed).map((i) => baseName(i.name)));
  // Generic names ("Part 1") repeat across documents without being the same part, and so do bought parts (a Limelight
  // in each camera mount while a loose one is hidden).
  const bought = new Set(rows.filter((r) => r.source === "cots").map((r) => baseName(r.name)));
  for (const n of nested.filter((x) => !x.hidden && !x.suppressed && hiddenTop.has(baseName(x.name)) && !GENERIC_RE.test(baseName(x.name)) &&
    !bought.has(baseName(x.name)))) {
    add("hidden at top level, shown inside", `${baseName(n.parent)} › ${n.name}`,
      `${baseName(n.name)} is hidden as a top-level instance but shown inside ${baseName(n.parent)}, so the BOM still counts it`,
      `Is the ${baseName(n.name)} inside ${baseName(n.parent)} on the robot?`);
  }
  // Part Studios named as old in the documents the robot links to (3005's "OLD - 4D: Camera Mount"): their parts are
  // probably not on the robot, though the BOM may still list some.
  const oldStudios = [...(study.tabs ?? []).filter((t) => t.type === "partstudio").map((t) => t.name),
    ...(study.linkedDocs ?? []).flatMap((d) => (d.partStudios ?? []).map((n) => `${d.title} › ${n}`))]
    .filter((n) => UNUSED_RE.test(n.split(" › ").at(-1)));
  if (oldStudios.length) add("Part Studios named as old", oldStudios.join(", "), "superseded designs kept in the documents; don't describe them as the robot", null);
  for (const i of onRobot.filter((x) => x.error || (x.badges ?? []).some((b) => /error/i.test(b)))) {
    add("CAD error", i.name, [i.errorText, ...(i.badges ?? []).filter((b) => /error/i.test(b))].filter(Boolean).join("; ") ||
      "error marker on the instance row (no reason in its tooltip)");
  }
  for (const e of (study.errors ?? []).filter((x) => /failed to resolve/i.test(x))) add("broken instance", e.split(":")[0], e);
  // "Versioned assembly/part from other document with newer version": this instance pins an old version.
  // "Instances in assembly have newer versions": something inside it does.
  const stale = onRobot.filter((x) => (x.badges ?? []).some((b) => /from other document with newer version/i.test(b))).map((x) => x.name);
  const staleInside = onRobot.filter((x) => (x.badges ?? []).some((b) => /instances in assembly have newer/i.test(b))).map((x) => x.name);
  if (stale.length || staleInside.length) {
    add("newer version available",
      [stale.length ? `pinned to an older version: ${stale.join(", ")}` : "", staleInside.length ? `containing older-version instances: ${staleInside.join(", ")}` : ""]
        .filter(Boolean).join("; "),
      "linked documents moved on after these were inserted; the newer versions may be what was built",
      "Which version was on the robot?");
  }
  for (const i of onRobot.filter((x) => (x.badges ?? []).some((b) => /degrees of freedom/i.test(b)))) {
    add("floating instance", i.name, "has degrees of freedom (not fixed)");
  }
  // A "Simplified …" or "Block …" stand-in for a COTS assembly (1987: "Simplified Swerve X2"; 1706: "Block Thrifty Swerve Narrow A") is one body: the motors and parts
  // inside the real thing are not in the BOM, so motor counts and mass come out low.
  const simplified = new Map();
  // Only assemblies that hold motors matter here; a "Simplified MPM" (469, 4946) hides nothing worth counting.
  const motorBearing = /swerve|module|gearbox|planetary|\bmk\d|\bx2i?\b|maxswerve|drive/i;
  // An assembly that still holds motors hides none (5940-2025: "Simplified Swerve X2i" with its Kraken X60s).
  const holdsMotor = (r) => r.isAssembly && rows.some((x) => String(x.item).startsWith(`${r.item}.`) && /kraken|falcon|\bneo\b|vortex|minion|brushless motor/i.test(x.name ?? ""));
  for (const r of rows.filter((x) => !x.offRobot && /\bsimplified\b|^block\b(?!\s*cad\b)/i.test(x.name ?? "") && motorBearing.test(x.name ?? "") && !holdsMotor(x) &&
    !rows.some((p) => p.isAssembly && String(x.item).startsWith(`${p.item}.`) && p.name === x.name && holdsMotor(p)))) {
    simplified.set(r.name, (simplified.get(r.name) ?? 0) + (r.pieces ?? r.qty ?? 1));
  }
  for (const [name, n] of simplified) {
    add("simplified COTS model", name, `${n} pieces modelled as single bodies: motors and parts inside them are not in the BOM, so motor counts are low`,
      null);
  }
  // A game piece modelled in the robot for reference (2910-2026: "Fuel" in the shooter) is in the BOM but not a part.
  const pieces = rows.filter((x) => !x.offRobot && GAME_PIECE_RE.test((x.name ?? "").trim()));
  if (pieces.length) {
    add("game piece in the BOM", [...new Set(pieces.map((x) => `${x.group} › ${x.name}`))].join(", "),
      `${pieces.reduce((t, x) => t + (x.pieces ?? x.qty ?? 1), 0)} game-piece models counted as parts; label them excluded by BOM path`, null);
  }
  // One model split into many same-name part rows under one parent: an imported STEP's bodies or a board's layers
  // (359-2026: 96 "REV-21-2120" in a climber kit; 3005-2024: 100 "REV-11-1956"; 4946-2026: 157 "new_MPM_silkscreen").
  const siblings = new Map();
  for (const x of rows.filter((r) => !r.isAssembly && !r.offRobot)) {
    const k = `${String(x.item).split(".").slice(0, -1).join(".")}|${(x.name ?? "").trim()}`;
    if (!siblings.has(k)) siblings.set(k, { first: x, n: 0 });
    siblings.get(k).n++;
  }
  for (const { first, n } of siblings.values()) {
    if (n < 20) continue;
    add("one model on many rows", `${first.group} › ${first.name}`,
      `${n} part rows named "${first.name}" under one parent: one model split into bodies, so row counts overstate it`, null);
  }
  const suppressed = inst.filter((x) => x.suppressed).map((x) => x.name);
  if (suppressed.length) add("suppressed instances", suppressed.join(", "), "suppressed, so left out of the BOM");

  const boards = new Map();
  for (const r of rows) if (r.ecad) boards.set(r.group, (boards.get(r.group) ?? 0) + 1);
  for (const [g, n] of boards) add("circuit board fragments", g, `${n} BOM rows are layers of an exported PCB; counted as one board, not as parts`);

  const el = study.electrics;
  if (el?.motorPieces > 24) {
    add("more motors than power channels", "BOM", `${el.motorPieces} motors counted; a PDP 2.0 has 24 channels and a REV PDH 23, so some are duplicates or not on the robot`,
      "Which motors were not on the robot?");
  }
  for (const pair of el?.sameMotorSets ?? []) {
    add("possible two versions (same motors)", `${pair.a} / ${pair.b}`, `both hold ${pair.motors}; hiding top-level instances can't hide a superseded child`,
      `Were ${pair.a.split(" › ").at(-1)} and ${pair.b.split(" › ").at(-1)} both on the robot, or is one an older version?`);
  }
  if (el?.cameraPieces > 0) {
    const where = Object.entries(el.byGroup).filter(([, v]) => v.cameras).map(([g, v]) => `${g} ${v.cameras}`).join(", ");
    add("cameras in the CAD", where, `${el.cameraPieces} cameras (${Object.entries(el.cameras).map(([m, n]) => `${n} ${m}`).join(", ")}); CAD often keeps cameras that never ran, or mounts them twice`,
      el.cameraPieces > 2 ? `Did all ${el.cameraPieces} cameras run at competition?` : null);
  }
  for (const part of (study.mass?.heaviestTeamParts ?? []).filter((x) => x.lb > 8)) {
    add("heavy team part", part.name, `${part.lb} lb each (${part.material || "no material"}, in ${part.group || "top level"}` +
      `${part.bumper ? "; a bumper part, left out of the robot mass" : ""}): a solid placeholder, or a material set too dense?`,
      null);
  }
  const robotLb = study.mass?.robotLb ?? study.mass?.totalLb;
  if (robotLb > 135) {
    add("BOM mass too high", "BOM", `${robotLb} lb without battery and bumpers (${study.mass.totalLb} lb in all): well over the weight limit, so duplicates or parts not on the robot are still in the BOM`,
      "Which subassemblies are not on the robot?");
  }
  // Tab folders hold Part Studios and assemblies the tab bar doesn't list (5460-2025: "Chassis - 1XX"); their ids
  // are not element ids.
  const opened = new Set((study.tabs ?? []).map((x) => x.folder).filter(Boolean));
  for (const t of (study.tabs ?? []).filter((x) => x.type === "other" && x.eid && !/^[0-9a-f]{24}$/.test(x.eid) && !/import/i.test(`${x.eid} ${x.name}`) && !opened.has(x.name))) {
    add("tab folders not opened", t.name, "a tab folder: the Part Studios and assemblies inside it were not read");
  }
  // An imported model (5460-2025, from SolidWorks) carries no masses: the BOM mass says nothing.
  const partRows = rows.filter((r) => !r.isAssembly);
  const noMass = partRows.filter((r) => !parseMass(r.mass)).length;
  if ((study.bomHeader ?? []).includes("Mass") && partRows.length >= 20 && noMass / partRows.length > 0.9) {
    add("masses missing", "BOM", `${noMass} of ${partRows.length} part rows have no mass (an imported model?): the BOM mass is not the robot's`);
  }
  if (rows.some((r) => r.isAssembly) && !rows.some((r) => r.depth > 0)) {
    add("BOM not expanded", "BOM", "assemblies but no child rows were read; counts cover top-level rows only", null);
  }
  const s = study.sourcing ?? {};
  if (!s.materialColumn) add("no Material column", "BOM", "materials not readable", "Can the Material column be shown (copy or link share)?");
  else if (s.teamPartsWithoutMaterial) {
    add("team parts without material", "BOM", `${s.teamPartsWithoutMaterial} team part rows have no material`);
  }
  for (const [family, spellings] of Object.entries(s.materialSpellings ?? {})) {
    add("material spelled several ways", family, spellings.join(" | "));
  }
  const unnamedPrint = s.families?.team?.["printed (plastic not given)"];
  if (unnamedPrint) add("printed parts without the plastic", "BOM", `${unnamedPrint} printed team pieces say only "3D printed"`);
  if (s.nonMaterials?.length) add("material field misused", "BOM", `team parts with a non-material: ${s.nonMaterials.join(", ")}`);
  // A material code in the name that the Material column contradicts (9470-2026: "…-PETGHF-…" and "…-PA6CF-…" parts
  // set to "3D Printed PLA"): the name is usually the real material, the column a default.
  const NAME_MATERIAL = [[/^PETG/i, (f) => f === "PETG"], [/^PLA$/i, (f) => f === "PLA"], [/^PA\d*CF$|^PACF$|^NYLON/i, (f) => /nylon/.test(f)],
    [/^TPU/i, (f) => f === "TPU"], [/^ABS$/i, (f) => f === "ABS"], [/^ALU\d*$/i, (f) => /aluminium/.test(f)],
    [/^POLY\d*$/i, (f) => f === "polycarbonate"], [/^SRPP\d*$/i, (f) => f === "polypropylene"]];
  const clashes = [];
  for (const r of rows) {
    if (r.source !== "team" || r.offRobot || r.isAssembly || !r.material) continue;
    const fam = materialFamily(r.material)?.family;
    if (!fam || fam === "not a material") continue;
    for (const token of String(r.name ?? "").split("-")) {
      const rule = NAME_MATERIAL.find(([re]) => re.test(token));
      if (rule && !rule[1](fam)) { clashes.push(`${r.name} (${token}, Material "${r.material}")`); break; }
    }
  }
  if (clashes.length) {
    add("material in the name differs", "BOM", `${clashes.length} team parts: ${[...new Set(clashes)].slice(0, 4).join("; ")}`,
      "The name likely gives the real material and the column a default; trust which?");
  }
  const vendorish = rows.filter((r) => r.source === "team" && !r.offRobot && !r.isAssembly && VENDOR_STYLE_RE.test(r.name ?? "") &&
    !/custom|print/i.test(`${r.name} ${r.description}`)).map((r) => r.name);
  if (vendorish.length) {
    add("team part with a vendor-style name", "BOM", [...new Set(vendorish)].slice(0, 6).join("; "), "Are these bought parts?");
  }
  if ((study.bomHeader ?? []).length && !(study.bomHeader ?? []).some((h) => /^name$/i.test(h))) add("no Name column", "BOM", "part names not readable");
  // A team's BOM template can leave out Quantity (1706-2026): every row then counts as one piece.
  if ((study.bomHeader ?? []).length && !(study.bomHeader ?? []).some((h) => /^(quantity|qty)$/i.test(h))) {
    add("no Quantity column", "BOM", "every row counts as one piece, so pieces, motors and mass come out low; rerun with --only bom to add the column");
  }
  for (const col of ["Mass", "Appearance"]) {
    if ((study.bomColumnsOffered ?? []).includes(col) && !(study.bomHeader ?? []).includes(col)) add(`no ${col} column`, "BOM", `${col} was offered but not added`);
  }
  for (const d of (study.linkedDocs ?? []).filter((x) => !x.accessible)) {
    add("linked document not readable", d.instance, d.reason ?? "could not open", "Can the subsystem documents be shared too?");
  }
  // A view-only link share offers no Show code in a Part Studio's tab menu (only "Open in new browser tab" and
  // "Applications"; 5940-2025, 2026-12-13), though public documents and our own do: one caveat per document.
  // Only when no studio of the document offered it: one missing entry among readable studios is a slow menu (469's
  // "the belts"), not the share.
  const NO_ENTRY_RE = /no Show code entry/i;
  const byDoc = new Map();
  for (const c of study.code ?? []) byDoc.set(c.doc, [...(byDoc.get(c.doc) ?? []), c]);
  const hiddenDocs = new Set([...byDoc].filter(([, cs]) => cs.every((c) => c.error && NO_ENTRY_RE.test(c.error))).map(([d]) => d));
  for (const doc of hiddenDocs) {
    add("Show code not offered", doc, `${byDoc.get(doc).length} Part Studios: the tab menu has no Show code, as in a view-only link share; their feature lists are read instead`);
  }
  for (const c of (study.code ?? []).filter((x) => x.error && !hiddenDocs.has(x.doc))) add("Part Studio code not read", c.studio, c.error);
  for (const c of study.code ?? []) {
    if (c.match?.customUnmatched?.length) {
      add("custom feature not tied to parts", c.studio, c.match.customUnmatched.join("; "), null);
    }
  }
  return out;
}

function countBy(list, key) {
  const out = {};
  for (const x of list) out[key(x)] = (out[key(x)] ?? 0) + 1;
  return out;
}

// ---------- ECAD fragments ----------

const ECAD_RE = /silkscreen|soldermask|solder ?mask|\bf\.cu\b|\bb\.cu\b|copper|courtyard|\bpaste\b|\bvia\b|^\d+-\d+$/i;

/** Items of assemblies holding an exported circuit board: at least 10 direct children named like PCB layers
 *  (4946's "new_MPM 1": 157 silkscreen and 2 soldermask bodies). Their leaves are one board, not hundreds of parts. */
export function ecadBoards(rows) {
  const count = new Map();
  const stack = [];
  for (const r of rows) {
    stack.length = r.depth;
    const parent = stack[r.depth - 1];
    if (parent && !r.isAssembly && ECAD_RE.test((r.name ?? "").trim())) count.set(parent.item, (count.get(parent.item) ?? 0) + 1);
    stack[r.depth] = r;
  }
  return new Set([...count].filter(([, n]) => n >= 10).map(([item]) => item));
}

// ---------- everything at once ----------

/** Add every derived field to a classified, off-robot-marked study (bom rows already carry `source` and `offRobot`):
 *  rows gain pieces, group, family, process, stock (team) and origin (cots); the study gains duplicates, hardware,
 *  numbering, mass, appearance, per-Part-Studio code usage and matches, and caveats. `sourcing` must be recomputed
 *  by the caller from the returned rows (sourcingSummary uses pieces). */
export function deriveStudy(study, { catalog = {} } = {}) {
  const ecadParents = ecadBoards(study.bom ?? []);
  const ancestors = [];
  const rows = withGroup(withPieces(study.bom ?? [])).map((r) => {
    ancestors.length = r.depth;
    const out = { ...r };
    if (ancestors.some((a) => ecadParents.has(a.item))) out.ecad = true;
    const printedAbove = ancestors.some((a) => /3[- ]?d[- ]?print|\bprinted\b/i.test(`${a.name} ${a.description}`));
    ancestors[r.depth] = r;
    const fam = materialFamily(r.material);
    if (fam) out.family = fam.family;
    if (!r.isAssembly && r.source === "team") {
      const stock = stockOf(r);
      if (stock) out.stock = stock;
      out.process = processOf(r, fam, stock);
      if (out.process === "unknown" && printedAbove) out.process = "printed";
    }
    if (!r.isAssembly && r.source === "cots") out.origin = cotsOrigin(r);
    return out;
  });
  const tabName = new Map((study.tabs ?? []).map((t) => [t.eid, t.name]));
  const usages = (study.code ?? []).map((c) => (c.text ? featureUsage(c.text, catalog) : c.usage ?? null));
  // Library names voted across the whole study, against today's catalog.
  const libNames = libraryNames(usages.flatMap((u) => u?.features ?? []), catalog);
  const code = (study.code ?? []).map((c, i) => {
    let usage = usages[i];
    if (usage) {
      const features = usage.features.map((f) => (f.did ? { ...f, library: libNames.get(libraryKey(f)) } : f));
      usage = { ...usage, features, custom: countBy(features.filter((f) => f.library), (f) => f.library) };
    }
    if (usage && c.doc === "main") {  // own Feature Studios: "drivetrainFrame (Feature Studio drivetrain)"
      const features = usage.features.map((f) => (f.sameDocument && tabName.has(f.eid)
        ? { ...f, library: `${f.call} (Feature Studio ${tabName.get(f.eid)})` } : f));
      usage = { ...usage, features, custom: countBy(features.filter((f) => f.library), (f) => f.library) };
    }
    const list = study.features?.[c.studio] ?? [];
    const match = matchPartsToFeatures(list, usage);
    if (c.apiMap && usage) {  // the API fallback's answer: feature id -> parts it made or touched
      const byFid = new Map(usage.features.map((f) => [f.fid, f]));
      for (const [fid, parts] of Object.entries(c.apiMap)) {
        const f = byFid.get(fid);
        const name = match.names?.[fid] ?? f?.nameTemplate ?? f?.call ?? fid;
        for (const part of parts) match.matched.push({ part, feature: name, library: f?.library ?? null, how: "API" });
        if (parts.length) match.customUnmatched = match.customUnmatched.filter((u) => u !== name && u !== f?.library);
      }
    }
    return { ...c, text: undefined, usage, match };
  });
  // A library tied anywhere in the study (by names or the API) is known everywhere: its untied calls in other studios
  // raise no caveat and need no API call (3005's shaft generator, tied once in 3A, is used in nine studios).
  const knownLibs = new Set(code.flatMap((c) => (c.match?.matched ?? []).map((m) => m.library)).filter(Boolean));
  for (const c of code) {
    if (!c.match?.customUnmatched?.length) continue;
    const libOf = new Map();
    for (const f of c.usage?.features ?? []) {
      if (!f.library) continue;
      libOf.set(f.library, f.library);
      const ui = c.match.names?.[f.fid];
      if (ui) libOf.set(ui, f.library);
    }
    const known = c.match.customUnmatched.filter((u) => knownLibs.has(libOf.get(u) ?? u));
    if (known.length) {
      c.match.knownElsewhere = known;
      c.match.customUnmatched = c.match.customUnmatched.filter((u) => !known.includes(u));
    }
  }
  // Part Studios with only a UI feature list (no code read) still get name matching.
  const withCode = new Set(code.map((c) => c.studio));
  for (const [studio, list] of Object.entries(study.features ?? {})) {
    if (!withCode.has(studio)) code.push({ studio, usage: null, match: matchPartsToFeatures(list, null), fromList: true });
  }
  const derives = deriveSources(code, study);
  const derived = {
    ...study, bom: rows, code, ...(derives.length ? { derives } : {}),
    duplicates: duplicateAssemblies(rows, { nested: study.nestedInstances ?? [], instances: study.instances ?? [] }),
    hardware: hardwareSummary(rows),
    electrics: { ...electricsInventory(rows), sameMotorSets: sameMotorSets(rows) },
    numbering: numberingScheme(rows),
    mass: massSummary(rows, study.bomHeader),
    appearance: appearanceSummary(rows, study.bomHeader),
    counts: { note: "Pieces multiply each row's quantity by its parents' (a structured BOM gives quantity per parent)." },
  };
  return derived;
}

// ---------- API fallback for the feature -> part map ----------

/** Part Studios worth one evalFeatureScript call: Show code read, custom features the names left untied, no apiMap
 *  yet. Most untied first, at most `max` (the user's cap: 5 per study). */
export function featureMapCandidates(study, max = 5) {
  return (study.code ?? [])
    .filter((c) => c.usage && !c.apiMap && c.match?.customUnmatched?.length)
    .map((c) => ({ studio: c.studio, untied: c.match.customUnmatched, entry: c }))
    .sort((a, b) => b.untied.length - a.untied.length).slice(0, max);
}

/** The onshape_api_call request for one candidate (api-recipes.md recipe 12): the Part Studio's document and
 *  version come from the linked document's URL, or from the studied document for the main one. */
export function featureMapRequest(study, candidate) {
  const c = candidate.entry;
  const docUrl = c.doc === "main" ? (study.studiedFrom ?? study.url)
    : (study.linkedDocs ?? []).find((d) => d.title === c.doc)?.url;
  const m = /\/documents\/([0-9a-f]{24})\/([wvm])\/([0-9a-f]{24})/.exec(docUrl ?? "");
  const fids = c.usage.features.filter((f) => f.library).map((f) => f.fid);
  const script = "function(context is Context, queries is map) { var out = {}; for (var fid in " + JSON.stringify(fids) +
    ") { var names = []; for (var b in evaluateQuery(context, qBodyType(qOwnerBody(qCreatedBy(makeId(fid))), BodyType.SOLID))) " +
    "{ names = append(names, getProperty(context, { \"entity\" : b, \"propertyType\" : PropertyType.NAME })); } out[fid] = names; } return out; }";
  return { endpoint: "evalFeatureScript",
    path_params: m ? { did: m[1], wvm: m[2], wvmid: m[3], eid: c.eid } : null, body: { script } };
}

/** True when a Part Studio's saved feature list needs reading again: empty, only "Parts (0)", or with a different
 *  number of parts after "Parts (n)" than n (the list is virtualised, so a read without scrolling stops at about 45
 *  rows: 3005's 1A Chassis gave 18 of 45). Duplicate part names count once, so such a list may read as short. */
export function featureListIncomplete(list) {
  if (!list?.length) return true;
  const at = list.findIndex((t) => /^parts \(\d+\)$/i.test(t));
  if (at < 0) return false;
  if (at === 0) return true;  // "Parts (0)" alone: read before the studio regenerated (3005's 7A Structure)
  const parts = list.length - at - 1, n = Number(/\((\d+)\)/.exec(list[at])[1]);
  // Far fewer: cut short. Far more: rows from the feature pane landed after the parts folder. A few either way are
  // repeated part names (read once) or another folder in the parts pane.
  return parts < n * 0.75 || parts > n * 1.5 + 2;
}
