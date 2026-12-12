#!/usr/bin/env node
// Recompute a version 2 study's made-vs-bought tags and summary from its saved BOM, after the classifier in
// scripts/lib/study.mjs improves. No browser, no API calls. Then re-ingest: uv run scripts/kb.py ingest study <key>
//
//   node scripts/kb_reclassify.mjs <key> [<key> ...]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";
import { classifyBom, markOffRobot, normalizeMaterial, sourcingSummary } from "./lib/study.mjs";

const keys = process.argv.slice(2);
if (!keys.length) {
  console.error("usage: node scripts/kb_reclassify.mjs <key> [<key> ...]");
  process.exit(1);
}
for (const key of keys) {
  const file = join(REPO_ROOT, "kb", "studies", key, "study.json");
  const study = JSON.parse(readFileSync(file, "utf8"));
  if ((study.version ?? 1) < 2) { console.error(`${key}: version 1 study; re-run kb_study.mjs instead`); process.exitCode = 1; continue; }
  const plain = study.bom.map(({ source, offRobot, ...row }) => ({ ...row, material: normalizeMaterial(row.material) }));
  let bom = classifyBom(plain);
  if (study.hiddenOffRobot) bom = markOffRobot(bom, study.instances ?? []);
  study.bom = bom;
  study.sourcing = bom.length
    ? sourcingSummary(bom, { materialColumn: (study.bomHeader ?? []).some((h) => /^material$/i.test(h)) }) : null;
  writeFileSync(file, JSON.stringify(study, null, 1) + "\n");
  console.log(JSON.stringify({ key, parts: study.sourcing?.parts ?? null, offRobotRows: study.sourcing?.offRobotRows ?? 0 }));
}
