#!/usr/bin/env node
// The API fallback for "which parts did each custom feature make or touch", when names can't tell (the user's rule,
// 2026-12-11: API only when the FeatureScript can't be discerned from context; cap 5 calls per study).
//
//   node scripts/kb_featuremap.mjs <key>                         list up to 5 Part Studios worth one call each, with
//                                                                the evalFeatureScript request (recipe 12, api-recipes.md)
//   node scripts/kb_featuremap.mjs <key> --apply <studio> <file> store a call's result ({fid: [part names]}) as apiMap
//
// Makes no API calls itself: Claude makes them with onshape_api_call after stating the cost. Re-ingest afterwards.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";
import { featureMapCandidates, featureMapRequest } from "./lib/study_insights.mjs";

const [key, flag, studio, file] = process.argv.slice(2);
if (!key || (flag && (flag !== "--apply" || !studio || !file))) {
  console.error("usage: node scripts/kb_featuremap.mjs <key> [--apply <studio> <result.json>]");
  process.exit(1);
}
const path = join(REPO_ROOT, "kb", "studies", key, "study.json");
const study = JSON.parse(readFileSync(path, "utf8"));
if (!flag) {
  const out = featureMapCandidates(study).map((c) => ({ studio: c.studio, untied: c.untied, request: featureMapRequest(study, c) }));
  console.log(JSON.stringify({ key, calls: out.length, cost: `${out.length} API call(s), 1 each`, candidates: out }, null, 1));
} else {
  const entry = (study.code ?? []).find((c) => c.studio === studio);
  if (!entry) { console.error(`no code entry for studio "${studio}"`); process.exit(1); }
  const raw = JSON.parse(readFileSync(file, "utf8"));
  // onshape_api_call returns typed values (BTFSValueMap of BTFSValueArray of BTFSValueString); a plain map works too.
  const plain = (v) => {
    if (!v || typeof v !== "object") return v;
    if (/BTFSValueMap/.test(v.btType ?? "")) return Object.fromEntries((v.value ?? []).map((e) => [plain(e.key), plain(e.value)]));
    if (/BTFSValueArray/.test(v.btType ?? "")) return (v.value ?? []).map(plain);
    if (/BTFSValue/.test(v.btType ?? "")) return v.value;
    return v;
  };
  const result = plain(raw.result ?? raw);
  entry.apiMap = Object.fromEntries(Object.entries(result).map(([fid, names]) => [fid, (Array.isArray(names) ? names : []).map(String)]));
  writeFileSync(path, JSON.stringify(study, null, 1) + "\n");
  console.log(JSON.stringify({ key, studio, apiMap: entry.apiMap }, null, 1));
}
