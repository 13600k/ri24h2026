// Pure helpers for browser robot studies (scripts/kb_study.mjs). No browser access here.

export const USAGE = "usage: node scripts/kb_study.mjs --url <onshape document url> --key <team-year[-suffix]> [--max-elements N]";
const KEY_RE = /^(\d+-\d{4}|[a-z][a-z0-9]*)(-[a-z0-9]+)*$/;

/** {url, key, maxElements}: url must be an Onshape document on onshape.com (enterprise hosts included). */
export function parseStudyArgs(argv) {
  const out = { maxElements: 12 };
  const flags = { "--url": "url", "--key": "key", "--max-elements": "maxElements" };
  for (let i = 0; i < argv.length; i++) {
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
  if (!Number.isInteger(out.maxElements) || out.maxElements < 0) throw new Error(`--max-elements must be an integer\n${USAGE}`);
  return out;
}

/** The tab most likely to be the whole robot: an assembly named full/robot/main/comp/final/top, else the first one. */
export function pickMainAssembly(tabs) {
  const assemblies = tabs.filter((t) => t.type === "assembly");
  return assemblies.find((t) => /full|robot|main|comp|final|top/i.test(t.name)) ?? assemblies[0] ?? null;
}

const BOM_FIELDS = { item: /^item$/i, qty: /^quantity$|^qty$/i, partNumber: /^part ?number$/i,
  description: /^description$/i, name: /^name$/i, vendor: /^vendor$/i };

/** BOM table rows (strings, in header order) to {item, depth, isAssembly, qty, partNumber, description, name, vendor}. */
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
    };
  });
}

export function studyRecord({ url, key, tabs, mainAssembly = null, instances, bom, features, variables, shots, errors }) {
  return { version: 1, key, url, takenAt: new Date().toISOString(), tabs, mainAssembly, instances, bom, features,
    variables, shots, errors };
}

/** File-name-safe slug. */
export function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "x";
}
