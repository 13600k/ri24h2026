#!/usr/bin/env node
// Recompute everything a study derives from its saved data (made vs bought, off-robot rows, pieces, material
// families, processes, origins, duplicates, hardware, numbering, Show-code usage, caveats) after the rules in
// scripts/lib/study.mjs and study_insights.mjs improve. Instances the study's notes.md header labels "excluded" count
// as off the robot. No browser, no API calls. Then re-ingest: uv run scripts/kb.py ingest study <key>
//
//   node scripts/kb_reclassify.mjs <key> [<key> ...]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";
import { excludedInstances, finishStudy, parseNotesHeader } from "./lib/study.mjs";

const keys = process.argv.slice(2);
if (!keys.length) {
  console.error("usage: node scripts/kb_reclassify.mjs <key> [<key> ...]");
  process.exit(1);
}
const catalogFile = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "catalog", "features.json"), "utf8"));
const catalog = catalogFile.features ?? catalogFile;
for (const key of keys) {
  const file = join(REPO_ROOT, "kb", "studies", key, "study.json");
  const study = JSON.parse(readFileSync(file, "utf8"));
  if ((study.version ?? 1) < 2) { console.error(`${key}: version 1 study; re-run kb_study.mjs instead`); process.exitCode = 1; continue; }
  const notes = join(REPO_ROOT, "kb", "studies", key, "notes.md");
  const excluded = existsSync(notes) ? excludedInstances(parseNotesHeader(readFileSync(notes, "utf8"))) : [];
  const done = finishStudy(study, { catalog, excluded });
  writeFileSync(file, JSON.stringify(done, null, 1) + "\n");
  console.log(JSON.stringify({ key, parts: done.sourcing?.parts ?? null, offRobotRows: done.sourcing?.offRobotRows ?? 0,
    caveats: (done.caveats ?? []).map((c) => `${c.kind}: ${c.where}`) }, null, 1));
}
