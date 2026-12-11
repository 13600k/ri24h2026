// Premade (public custom) features: turn an Onshape feature's parameters into FeatureScript defaults, and generate
// short wrapper functions so robot code passes only the parameters it changes. Pure text work, no browser and no API.
// Used by scripts/premade.mjs; the catalog it reads and writes is onshape/catalog/features.json.

const CLOSE = { "(": ")", "[": "]", "{": "}" };
const NAMESPACE = /d([0-9a-f]{24})::v([0-9a-f]{24})::e([0-9a-f]{24})::m([0-9a-f]{24})/;
const NAMESPACE_G = new RegExp(NAMESPACE.source + "::", "g");
const KEYWORDS = new Set(["if", "for", "while", "else", "return", "annotation"]);

/** Index of the quote that closes the string starting at text[i]. */
function stringEnd(text, i) {
  const q = text[i];
  for (let j = i + 1; j < text.length; j++) {
    if (text[j] === "\\") j++;
    else if (text[j] === q) return j;
  }
  return text.length;
}

/** Index just past the bracket closing the one at text[start] ( "(", "[" or "{" ); strings and comments are skipped. */
export function matchBracket(text, start) {
  const stack = [];
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") i = stringEnd(text, i);
    else if (c === "/" && text[i + 1] === "/") i = (text.indexOf("\n", i) + 1 || text.length) - 1;
    else if (c === "/" && text[i + 1] === "*") i = (text.indexOf("*/", i + 2) + 2 || text.length) - 1;
    else if (CLOSE[c]) stack.push(CLOSE[c]);
    else if (c === ")" || c === "]" || c === "}") {
      if (stack.pop() !== c) throw new Error(`unbalanced "${c}" at offset ${i}`);
      if (stack.length === 0) return i + 1;
    }
  }
  throw new Error(`no closing bracket for "${text[start]}" at offset ${start}`);
}

/** The text with // and block comments removed (strings left intact). */
export function stripComments(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      const end = stringEnd(text, i);
      out += text.slice(i, end + 1);
      i = end;
    } else if (c === "/" && text[i + 1] === "/") {
      const nl = text.indexOf("\n", i);
      if (nl < 0) break;
      i = nl - 1;
    } else if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      if (end < 0) break;
      out += " ";
      i = end + 1;
    } else out += c;
  }
  return out;
}

/** Split on `sep` where it is not inside brackets or strings; parts are trimmed and empty ones dropped. */
export function splitTopLevel(text, sep = ",") {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") i = stringEnd(text, i);
    else if (CLOSE[c]) depth++;
    else if (c === ")" || c === "]" || c === "}") depth--;
    else if (c === sep && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter((p) => p !== "");
}

/** `{ "key" : value, ... }` -> [[key, valueText], ...] in source order. */
export function parseMapLiteral(text) {
  const t = text.trim();
  if (!t.startsWith("{") || !t.endsWith("}")) throw new Error(`not a map literal: ${t.slice(0, 60)}`);
  return splitTopLevel(t.slice(1, -1)).map((entry) => {
    const m = /^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*:\s*([\s\S]*)$/.exec(entry);
    if (!m) throw new Error(`not a "key" : value entry: ${entry.slice(0, 60)}`);
    return [m[1].slice(1, -1), m[2].trim()];
  });
}

/**
 * A parameter value as Onshape's "Show code" writes it -> plain FeatureScript for a defaults map.
 * Quantities lose their expression wrapper, every query becomes qNothing() (selections never carry over),
 * arrays become [], and library namespaces (d..::v..::e..::m..::) become their catalog alias.
 */
export function simplifyLiteral(value, aliases = {}) {
  let v = value.trim();
  if (/^\{\s*'value'\s*:\s*try\s*\(/.test(v)) {
    const open = v.indexOf("(", v.indexOf("try"));
    v = v.slice(open + 1, matchBracket(v, open) - 1).trim();
    const round = /^roundWithinTolerance\(([\s\S]*)\)$/.exec(v);
    if (round) v = round[1].trim();
  }
  if (/^q[A-Z]\w*\s*\(/.test(v)) return "qNothing()";
  if (v.startsWith("[")) return "[]";
  return v.replace(NAMESPACE_G, (ns) => {
    const alias = aliases[ns.slice(0, -2)];
    if (!alias) throw new Error(`no catalog alias for namespace ${ns.slice(0, -2)}`);
    return alias + "::";
  });
}

/** Every library-feature call in a Part Studio's "Show code" text: [{namespace, symbol, featureId, name, entries}]. */
export function parseShowCode(text) {
  const re = new RegExp(`(${NAMESPACE.source})::(\\w+)\\(context, id \\+ "([^"]+)", \\{`, "g");
  const calls = [];
  let last = 0;
  for (let m; (m = re.exec(text)); ) {
    const open = m.index + m[0].length - 1;
    const close = matchBracket(text, open);
    const before = text.slice(last, m.index);
    const names = [...before.matchAll(/"Feature Name" : "((?:[^"\\]|\\.)*)"/g)];
    calls.push({ namespace: m[1], symbol: m[6], featureId: m[7], name: names.length ? names.at(-1)[1] : null,
      entries: parseMapLiteral(text.slice(open, close)) });
    last = close;
    re.lastIndex = close;
  }
  return calls;
}

/** "d<did>::v<vid>::e<eid>::m<mv>" -> {did, vid, eid, microversion}, or null. */
export function parseNamespace(ns) {
  const m = new RegExp(`^${NAMESPACE.source}$`).exec(ns);
  return m ? { did: m[1], vid: m[2], eid: m[3], microversion: m[4] } : null;
}

export const namespaceOf = (ref) => `d${ref.did}::v${ref.vid}::e${ref.eid}::m${ref.microversion}`;

export const importLine = (alias, ref) =>
  `${alias}::import(path : "${ref.did}/${ref.vid}/${ref.eid}", version : "${ref.microversion}");`;

/** A cross-document import line -> {alias (or null), did, vid, eid, microversion}; null for anything else. */
export function parseImportLine(line) {
  const m = /^\s*(?:(\w+)::)?import\s*\(\s*path\s*:\s*"([0-9a-f]{24})\/([0-9a-f]{24})\/([0-9a-f]{24})"\s*,\s*version\s*:\s*"([0-9a-f]{24})"\s*\)\s*;/.exec(line);
  return m ? { alias: m[1] ?? null, did: m[2], vid: m[3], eid: m[4], microversion: m[5] } : null;
}

/** The `{ ... }` precondition block of `export const <symbol> = defineFeature(...)`. */
export function preconditionBlock(source, symbol) {
  const def = new RegExp(`export\\s+const\\s+${symbol}\\s*=\\s*defineFeature\\b`).exec(source);
  if (!def) throw new Error(`no feature "${symbol}" (export const ${symbol} = defineFeature) in the source`);
  const pre = source.indexOf("precondition", def.index);
  if (pre < 0) throw new Error(`feature "${symbol}" has no precondition`);
  const open = source.indexOf("{", pre);
  return source.slice(open, matchBracket(source, open));
}

/** Members of `enum <type> { ... }` in the source, with whether it is exported; null if the module has none. */
function findEnum(source, type) {
  const m = new RegExp(`(export\\s+)?enum\\s+${type}\\s*\\{`).exec(source);
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  let body = source.slice(open + 1, matchBracket(source, open) - 1);
  for (let a; (a = /annotation\s*\{/.exec(body)); ) {
    const o = a.index + a[0].length - 1;
    body = body.slice(0, a.index) + body.slice(matchBracket(body, o));
  }
  return { exported: !!m[1], members: splitTopLevel(body).filter((x) => /^\w+$/.test(x)) };
}

/** First member of std enums that preconditions commonly use without a "Default". */
const STD_ENUM_FIRST = {
  BoundingType: "BLIND", NewBodyOperationType: "NEW", BooleanOperationType: "UNION", ToolBodyType: "SOLID",
  ExtendEndType: "EXTEND_BLIND", FlatOperationType: "REMOVE", MateConnectorAxisType: "PLUS_X",
};
const UNIT_PREFERENCE = {
  length: ["inch", "millimeter", "meter", "centimeter", "foot", "yard"],
  angle: ["degree", "radian"],
  unitless: ["unitless"],
};
/** Where std bound specs keep their [min, default, max] triple. */
const STD_TRIPLE_UNIT = { length: "meter", angle: "degree", unitless: "unitless" };

/** A FeatureScript default for an isLength/isAngle/isInteger/isReal bound spec (inline, module const, or std name). */
function boundsDefault(spec, kind, source) {
  const s = spec.trim().replace(/\s+as\s+\w+\s*$/, "").trim();
  if (/^[A-Z_][A-Z0-9_]*$/.test(s)) {
    const c = new RegExp(`(?:export\\s+)?const\\s+${s}\\s*=\\s*\\{`).exec(source);
    if (!c) {
      const unit = STD_TRIPLE_UNIT[kind];
      return unit === "unitless" ? `${s}[unitless][1]` : `${s}[${unit}][1] * ${unit}`;
    }
    const open = c.index + c[0].length - 1;
    return boundsDefault(source.slice(open, matchBracket(source, open)), kind, source);
  }
  if (!s.startsWith("{")) throw new Error(`bound spec not understood: ${s.slice(0, 60)}`);
  const byUnit = {};
  for (const entry of splitTopLevel(s.slice(1, -1))) {
    const m = /^\(\s*(\w+)\s*\)\s*:\s*([\s\S]+)$/.exec(entry);
    if (m) byUnit[m[1]] = m[2].trim();
  }
  const unit = UNIT_PREFERENCE[kind].find((u) => byUnit[u] !== undefined);
  if (!unit) throw new Error(`no ${kind} unit in bound spec: ${s.slice(0, 60)}`);
  let v = byUnit[unit];
  if (v.startsWith("[")) v = splitTopLevel(v.slice(1, -1))[1];
  return unit === "unitless" ? v : `${v} * ${unit}`;
}

/**
 * Derive a default for every parameter the feature's precondition declares, the way the dialog would:
 * an annotation "Default", else the first enum member, false, "", qNothing(), [] or the bound spec's default.
 * Returns {defaults: [[param, literal]], arrayItems: {arrayParam: [[field, literal]]}, unknown: [statement]}.
 * `unknown` lists statements that may declare parameters it cannot see (std predicates, helpers): check them by hand.
 */
export function defaultsFromPrecondition(source, symbol, alias) {
  const src = stripComments(source);
  const block = stripComments(preconditionBlock(source, symbol));
  const defaults = [];
  const arrayItems = {};
  const unknown = [];
  const itemVars = {};
  let pending = null;

  const add = (owner, param, literal) => {
    const list = owner === "definition" ? defaults : itemVars[owner] ? (arrayItems[itemVars[owner]] ??= []) : null;
    if (!list || list.some(([k]) => k === param)) return;
    list.push([param, literal]);
  };
  const typeDefault = (param, type) => {
    const def = pending?.Default;
    switch (type) {
      case "Query": return "qNothing()";
      case "boolean": return def ?? "false";
      case "string": return def ?? `""`;
      case "array": return "[]";
      case "map": return "{}";
      case "number": return def ?? "0";
    }
    const e = findEnum(src, type);
    if (e) {
      if (!e.exported) throw new Error(`enum ${type} (parameter ${param}) is not exported, so it cannot be passed in`);
      const member = def ? def.split(".").pop() : e.members[0];
      if (!e.members.includes(member)) throw new Error(`default ${def} is not a member of ${type}`);
      return `${alias}::${type}.${member}`;
    }
    if (STD_ENUM_FIRST[type]) return def ?? `${type}.${STD_ENUM_FIRST[type]}`;
    // Declared in a module this one re-exports (`export import(...)` of another document): reachable through the
    // alias, but its members are not in this source, so only an annotation "Default" can name one.
    if (def && reexports) return `${alias}::${def}`;
    return null;
  };
  const reexports = /export\s+import\s*\(\s*path\s*:\s*"[0-9a-f]{24}/.test(src);
  const atStatementStart = (i) => /(^|[;{}])\s*$/.test(block.slice(Math.max(0, i - 200), i));

  for (let i = 0; i < block.length; ) {
    const at = (re) => { re.lastIndex = i; return re.exec(block); };
    let m;
    if ((m = at(/annotation\s*\{/y))) {
      const open = i + m[0].length - 1;
      const end = matchBracket(block, open);
      const map = Object.fromEntries(parseMapLiteral(block.slice(open, end)));
      pending = map["Group Name"] !== undefined ? null : map;
      i = end;
    } else if ((m = at(/for\s*\(\s*var\s+(\w+)\s+in\s+definition\.(\w+)\s*\)/y))) {
      itemVars[m[1]] = m[2];
      i += m[0].length;
    } else if ((m = at(/(\w+)\.(\w+)\s+is\s+(\w+)\s*;/y))) {
      const literal = typeDefault(m[2], m[3]);
      if (literal === null) unknown.push(m[0]);
      else add(m[1], m[2], literal);
      pending = null;
      i += m[0].length;
    } else if ((m = at(/(isLength|isAngle|isInteger|isReal|isAnything)\s*\(\s*(\w+)\.(\w+)\s*/y))) {
      const open = block.indexOf("(", i);
      const end = matchBracket(block, open);
      const args = splitTopLevel(block.slice(open + 1, end - 1));
      const kind = { isLength: "length", isAngle: "angle", isInteger: "unitless", isReal: "unitless" }[m[1]];
      const literal = m[1] === "isAnything" ? (pending?.Default ?? `""`)
        : args[1] ? boundsDefault(args[1], kind, src) : null;
      if (literal === null) unknown.push(block.slice(i, end) + ";");
      else add(m[2], m[3], literal);
      pending = null;
      i = end;
    } else if ((m = at(/([a-zA-Z_]\w*)\s*\(\s*definition\b/y)) && !KEYWORDS.has(m[1]) && atStatementStart(i)) {
      const semi = block.indexOf(";", i);
      unknown.push(block.slice(i, semi + 1).replace(/\s+/g, " "));
      i = semi + 1;
    } else if (block[i] === '"' || block[i] === "'") {
      i = stringEnd(block, i) + 1;
    } else {
      i++;
    }
  }
  return { defaults, arrayItems, unknown };
}

const BEGIN = (key) => `// BEGIN premade ${key} `;
const END = (key) => `// END premade ${key}`;

/** The generated wrapper block for one catalog entry: a function that fills every default, then applies `overrides`. */
export function renderWrapper(key, entry) {
  const clean = (s) => String(s ?? "").replace(/\*\//g, "* /").replace(/\s+/g, " ").trim();
  const params = Object.entries(entry.defaults);
  const body = params.map(([k, v], n) => `            ${JSON.stringify(k)} : ${v}${n < params.length - 1 ? "," : ""}`).join("\n");
  return [
    `${BEGIN(key)}(generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)`,
    "/**",
    ` * ${clean(entry.name)} (${clean(entry.source)}): ${clean(entry.description)}`,
    ` * Calls ${entry.alias}::${entry.symbol} with every parameter at its default; \`overrides\` replaces any of them by name.`,
    " */",
    `function ${entry.wrapper}(context is Context, id is Id, overrides is map)`,
    "{",
    "    var definition = {",
    body,
    "        };",
    "    for (var entry in overrides)",
    "    {",
    "        if (definition[entry.key] == undefined)",
    "        {",
    `            throw regenError("${entry.wrapper}: unknown parameter " ~ entry.key);`,
    "        }",
    "        definition[entry.key] = entry.value;",
    "    }",
    `    ${entry.alias}::${entry.symbol}(context, id, definition);`,
    "}",
    END(key),
  ].join("\n");
}

/**
 * Bring a FeatureScript file's premade wrapper blocks up to date with the catalog: one block per catalog entry
 * whose import the file contains, appended at the end (so line numbers of hand-written code never move).
 * Returns {text, wrapped: [key], errors: [message]}; an entry with an error gets no block.
 */
export function syncText(text, catalog) {
  const base = text.replace(/\n?\/\/ BEGIN premade ([\w-]+) [^\n]*\n[\s\S]*?\/\/ END premade \1[^\n]*(\n|$)/g, "\n").trimEnd();
  const wrapped = [];
  const errors = [];
  const imports = base.split("\n").map(parseImportLine).filter(Boolean);
  for (const [key, entry] of Object.entries(catalog)) {
    const imp = imports.find((r) => r.did === entry.did && r.eid === entry.eid);
    if (!imp) continue;
    if (imp.vid !== entry.vid || imp.microversion !== entry.microversion) {
      errors.push(`${key}: the file imports version ${imp.vid}/${imp.microversion} but the catalog has ` +
        `${entry.vid}/${entry.microversion}; use the catalog's import line or re-harvest the feature`);
    } else if (imp.alias !== entry.alias) {
      errors.push(`${key}: import it with the catalog alias: ${importLine(entry.alias, entry)}`);
    } else if (!entry.defaults || !entry.wrapper || !entry.symbol) {
      errors.push(`${key}: the catalog entry has no defaults, wrapper or symbol yet`);
    } else {
      wrapped.push(key);
    }
  }
  const blocks = wrapped.map((key) => "\n" + renderWrapper(key, catalog[key]) + "\n").join("");
  return { text: base + "\n" + blocks, wrapped, errors };
}

/** Why a FeatureScript file should not be pushed as it is (stale or broken premade wrappers), or [] if it is fine. */
export function premadeProblems(text, catalog) {
  const r = syncText(text, catalog);
  const problems = [...r.errors];
  if (r.text !== text) problems.push("premade wrapper blocks are out of date: run node scripts/premade.mjs sync on this file");
  return problems;
}
