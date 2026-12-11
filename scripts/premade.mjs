#!/usr/bin/env node
// Premade (public custom) features: keep onshape/catalog/features.json's defaults and the wrappers in our
// FeatureScript files in step. No browser and no Onshape API: it only reads and writes local files.
//
//   node scripts/premade.mjs harvest <show-code.fs>              exact UI defaults from a Part Studio's "Show code" text
//                                                                (scripts/onshape_show_code.mjs saves it)
//   node scripts/premade.mjs precondition <key> <source.fs> [--force]
//                                                                defaults parsed from the feature's precondition, for a
//                                                                feature whose dialog cannot be accepted empty
//   node scripts/premade.mjs sync <file.fs> ...                  rewrite each file's generated wrapper blocks
//   node scripts/premade.mjs check <file.fs> ...                 exit 2 if any file's wrapper blocks are out of date
//
// Exit 0 on success, 2 when something needs attention (printed), 1 on bad arguments.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";
import { parseShowCode, simplifyLiteral, parseNamespace, namespaceOf, defaultsFromPrecondition, syncText } from "./lib/premade.mjs";

const CATALOG = join(REPO_ROOT, "onshape", "catalog", "features.json");
const USAGE = "usage: node scripts/premade.mjs harvest <show-code.fs> | precondition <key> <source.fs> [--force] | sync <file.fs>... | check <file.fs>...";

const loadCatalog = () => JSON.parse(readFileSync(CATALOG, "utf8"));
const saveCatalog = (catalog) => writeFileSync(CATALOG, JSON.stringify(catalog, null, 2) + "\n");
const aliasesOf = (catalog) => Object.fromEntries(Object.values(catalog).filter((e) => e.did).map((e) => [namespaceOf(e), e.alias]));

function harvest(file) {
  const catalog = loadCatalog();
  const aliases = aliasesOf(catalog);
  let problems = 0;
  for (const call of parseShowCode(readFileSync(file, "utf8"))) {
    const ref = parseNamespace(call.namespace);
    const found = Object.entries(catalog).find(([, e]) => e.did === ref.did && e.eid === ref.eid && e.symbol === call.symbol);
    if (!found) {
      console.log(`not in the catalog: ${call.namespace}::${call.symbol} ("${call.name}"); add an entry (did, vid, eid, microversion, alias, symbol), then harvest again`);
      problems++;
      continue;
    }
    const [key, entry] = found;
    if (entry.vid !== ref.vid || entry.microversion !== ref.microversion) {
      console.log(`${key}: the Part Studio uses version ${ref.vid}/${ref.microversion}, the catalog ${entry.vid}/${entry.microversion}; skipped`);
      problems++;
      continue;
    }
    entry.defaults = Object.fromEntries(call.entries.map(([k, v]) => [k, simplifyLiteral(v, aliases)]));
    entry.defaultsFrom = "show-code";
    console.log(`${key}: ${call.entries.length} defaults from "${call.name}"`);
  }
  saveCatalog(catalog);
  return problems ? 2 : 0;
}

function precondition(key, file, force) {
  const catalog = loadCatalog();
  const entry = catalog[key];
  if (!entry) throw new Error(`no catalog entry "${key}"`);
  if (entry.defaultsFrom === "show-code" && !force) {
    console.log(`${key} already has exact defaults from Show code; pass --force to replace them`);
    return 2;
  }
  const r = defaultsFromPrecondition(readFileSync(file, "utf8"), entry.symbol, entry.alias);
  entry.defaults = Object.fromEntries(r.defaults);
  entry.defaultsFrom = "precondition";
  if (Object.keys(r.arrayItems).length) entry.arrayItems = Object.fromEntries(
    Object.entries(r.arrayItems).map(([k, fields]) => [k, Object.fromEntries(fields)]));
  else delete entry.arrayItems;
  saveCatalog(catalog);
  console.log(`${key}: ${r.defaults.length} defaults from the precondition`);
  for (const u of r.unknown) console.log(`  check by hand (may declare parameters): ${u}`);
  return r.unknown.length ? 2 : 0;
}

function sync(files, write) {
  const catalog = loadCatalog();
  let status = 0;
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    const r = syncText(text, catalog);
    for (const e of r.errors) console.log(`${file}: ${e}`);
    if (r.errors.length) status = 2;
    if (r.text === text) {
      console.log(`${file}: up to date (${r.wrapped.join(", ") || "no premade imports"})`);
    } else if (write) {
      writeFileSync(file, r.text);
      console.log(`${file}: wrappers written (${r.wrapped.join(", ") || "none"})`);
    } else {
      console.log(`${file}: wrapper blocks are out of date; run node scripts/premade.mjs sync ${file}`);
      status = 2;
    }
  }
  return status;
}

const [cmd, ...args] = process.argv.slice(2);
try {
  let status;
  if (cmd === "harvest" && args.length === 1) status = harvest(args[0]);
  else if (cmd === "precondition" && (args.length === 2 || (args.length === 3 && args[2] === "--force"))) {
    status = precondition(args[0], args[1], args.length === 3);
  } else if ((cmd === "sync" || cmd === "check") && args.length > 0) status = sync(args, cmd === "sync");
  else {
    console.error(USAGE);
    status = 1;
  }
  process.exit(status);
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
