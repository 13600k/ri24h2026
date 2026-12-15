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

function stripComments(text) {
  return text
    .replace(/\/\/ BEGIN premade[\s\S]*?\/\/ END premade[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
}

/** Exported helpers in a robot's other Feature Studios (same-document imports): which make bodies, which set a material.
 *  A helper makes bodies if its text does, or if it calls another exported helper that does. */
export function sharedHelpers(texts) {
  const fns = {};
  for (const text of texts) {
    const code = stripComments(text);
    for (const m of code.matchAll(/\bexport function (\w+)\s*\(/g)) {
      const rest = code.slice(m.index);
      const end = rest.search(/\n}\s*\n/);
      fns[m[1]] = end < 0 ? rest : rest.slice(0, end);
    }
  }
  const bodies = new Set(Object.keys(fns).filter((n) => BODY_OPS.test(fns[n])));
  for (let grew = true; grew;) {
    grew = false;
    for (const [n, body] of Object.entries(fns)) {
      if (!bodies.has(n) && [...bodies].some((b) => new RegExp(`\\b${b}\\s*\\(`).test(body))) { bodies.add(n); grew = true; }
    }
  }
  const materials = new Set(Object.keys(fns).filter((n) => /PropertyType\.MATERIAL\b/.test(fns[n])));
  return { bodies, materials };
}

/** Problems with one FeatureScript source: a file that models parts must give them a material. `helpers` (from sharedHelpers) counts
 *  namespaced calls such as Layout::cuboid( as modelling and Layout::nameAndMaterial( as setting a material. */
export function materialProblems(text, helpers = { bodies: new Set(), materials: new Set() }) {
  const code = stripComments(text);
  const calls = [...code.matchAll(/\b\w+::(\w+)\s*\(/g)].map((m) => m[1]);
  const models = BODY_OPS.test(code) || calls.some((n) => helpers.bodies.has(n));
  if (!models) return [];
  const sets = /PropertyType\.MATERIAL\b|\bprinted3d\s*\(/.test(code) || calls.some((n) => helpers.materials.has(n));
  return sets ? [] : ["models parts but never sets PropertyType.MATERIAL (or calls printed3d): give every modelled part a material"];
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

test("materialProblems follows shared helpers from a robot's other Feature Studios", () => {
  const layout = [
    "export function cylX(context is Context, id is Id) {\n    fCylinder(context, id, {});\n}\n",
    "export function tubeX(context is Context, id is Id) {\n    cylX(context, id);\n}\n",
    "export function polar(c, r, a) {\n    return c;\n}\n",
    "export function nameAndMaterial(context is Context, q is Query) {\n    setProperty(context, { \"propertyType\" : PropertyType.MATERIAL });\n}\n",
  ].join("");
  const helpers = sharedHelpers([layout]);
  assert.deepEqual([...helpers.bodies].sort(), ["cylX", "tubeX"]);
  assert.deepEqual([...helpers.materials], ["nameAndMaterial"]);
  assert.equal(materialProblems('Layout::tubeX(context, id + "t");', helpers).length, 1);
  assert.deepEqual(materialProblems('Layout::tubeX(context, id + "t");\nLayout::nameAndMaterial(context, q);', helpers), []);
  assert.deepEqual(materialProblems('const p = Layout::polar(c, r, a);', helpers), []);
});

// FeatureScript reserves these words (the parser rejects them as names: "mismatched input 'box' expecting ID"), and they read like
// ordinary names, so they keep coming back. Each cost a failed push (2026-12-14, twice for `box`).
const RESERVED_NAMES = ["box", "case", "catch", "default", "switch", "try", "typecheck", "undefined", "operator", "in", "as", "new"];

/** Reserved words used as a const, var, parameter or function name. */
export function reservedNameProblems(text) {
  const code = stripComments(text).replace(/"(?:[^"\\]|\\.)*"/g, '""');
  const names = [...code.matchAll(/\b(?:const|var|function)\s+(\w+)/g)].map((m) => m[1]);
  return [...new Set(names.filter((n) => RESERVED_NAMES.includes(n)))].map((n) => `uses the reserved word '${n}' as a name`);
}

test("reservedNameProblems catches reserved words used as names", () => {
  assert.deepEqual(reservedNameProblems("const box = evBox3d(context, {});"), ["uses the reserved word 'box' as a name"]);
  assert.deepEqual(reservedNameProblems("function box(context is Context) {}"), ["uses the reserved word 'box' as a name"]);
  assert.deepEqual(reservedNameProblems('const bb = evBox3d(context, {}); // const box in a comment\nconst s = "var box";'), []);
});

test("robot FeatureScript uses no reserved words as names", () => {
  const registry = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "registry.json"), "utf8"));
  const bad = {};
  for (const [key, robot] of Object.entries(registry.robots ?? {})) {
    if (robot.status !== "active") continue;
    const dir = join(REPO_ROOT, "onshape", "featurescript", key);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".fs"))) {
      const problems = reservedNameProblems(readFileSync(join(dir, f), "utf8"));
      if (problems.length) bad[`${key}/${f}`] = problems;
    }
  }
  assert.deepEqual(bad, {});
});

test("active robots give every modelled part a material", () => {
  const registry = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "registry.json"), "utf8"));
  const bad = {};
  for (const [key, robot] of Object.entries(registry.robots ?? {})) {
    if (robot.status !== "active") continue;
    const dir = join(REPO_ROOT, "onshape", "featurescript", key);
    if (!existsSync(dir)) continue;  // test_registry checks that the directory exists
    const files = readdirSync(dir).filter((n) => n.endsWith(".fs"));
    const helpers = sharedHelpers(files.map((f) => readFileSync(join(dir, f), "utf8")));
    for (const f of files) {
      const problems = materialProblems(readFileSync(join(dir, f), "utf8"), helpers);
      if (problems.length) bad[`${key}/${f}`] = problems;
    }
  }
  assert.deepEqual(bad, {});
});
