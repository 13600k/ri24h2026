// Design rules that npm test can check in a robot's FeatureScript. Applies to robots with status "active" only:
// Test Robot ("test"), archived robots and scratch predate the rules (user review, 2026-12-11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";

// Operations that make new solid bodies in our own code. addInstance is left out: FRCDesignLib COTS bring their own
// material. Premade blocks are stripped first; their features set their own properties.
const BODY_OPS = /\b(opExtrude|opRevolve|opSweep|opLoft|opThicken|opExtrudeSurface|fCuboid|fCylinder|fCone|fSphere|fEllipsoid)\s*\(/;

/** Problems with one FeatureScript source: a file that models parts must give them a material. */
export function materialProblems(text) {
  const code = text
    .replace(/\/\/ BEGIN premade[\s\S]*?\/\/ END premade[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  if (!BODY_OPS.test(code)) return [];
  return /PropertyType\.MATERIAL\b|\bprinted3d\s*\(/.test(code) ? [] :
    ["models parts but never sets PropertyType.MATERIAL (or calls printed3d): give every modelled part a material"];
}

test("materialProblems flags modelled parts without a material, and nothing else", () => {
  const plate = 'fCuboid(context, id + "plate", { "corner1" : vector(0, 0, 0) * inch, "corner2" : vector(1, 1, 1) * inch });';
  const mat = 'setProperty(context, { "entities" : q, "propertyType" : PropertyType.MATERIAL, "value" : material("6061-T6", 2.7 * gram / centimeter ^ 3) });';
  assert.equal(materialProblems(plate).length, 1);
  assert.deepEqual(materialProblems(plate + "\n" + mat), []);
  assert.deepEqual(materialProblems(plate + '\nprinted3d(context, id + "p", { "parts" : q });'), []);
  assert.deepEqual(materialProblems('addInstance(inst, Kraken::build, { "transform" : t });'), []);  // COTS
  assert.deepEqual(materialProblems("// BEGIN premade x\nfCuboid(context, id, {});\n// END premade x\n"), []);
  assert.equal(materialProblems(plate + "\n// PropertyType.MATERIAL in a comment does not count\n").length, 1);
});

test("active robots give every modelled part a material", () => {
  const registry = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "registry.json"), "utf8"));
  const bad = {};
  for (const [key, robot] of Object.entries(registry.robots ?? {})) {
    if (robot.status !== "active") continue;
    const dir = join(REPO_ROOT, "onshape", "featurescript", key);
    if (!existsSync(dir)) continue;  // test_registry checks that the directory exists
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".fs"))) {
      const problems = materialProblems(readFileSync(join(dir, f), "utf8"));
      if (problems.length) bad[`${key}/${f}`] = problems;
    }
  }
  assert.deepEqual(bad, {});
});
