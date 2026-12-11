import { test } from "node:test";
import assert from "node:assert/strict";
import {
  splitTopLevel, parseMapLiteral, simplifyLiteral, parseShowCode, parseNamespace, importLine, parseImportLine,
  preconditionBlock, defaultsFromPrecondition, renderWrapper, syncText, premadeProblems,
} from "./lib/premade.mjs";

const NS = "d95c00401c440b44ad8799ef5::v8c57684b10a0dd810f1a0877::e7f62400703032fab9a7a3320::mfd1a825a7ff078f0d72ff512";
const PATH = "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/7f62400703032fab9a7a3320";

test("splitTopLevel ignores separators inside brackets and strings", () => {
  assert.deepEqual(splitTopLevel(`a, f(b, c), [d, e], { "x" : 1, "y" : 2 }, "g, h"`),
    ["a", "f(b, c)", "[d, e]", `{ "x" : 1, "y" : 2 }`, `"g, h"`]);
});

test("parseMapLiteral returns ordered [key, value] pairs", () => {
  assert.deepEqual(parseMapLiteral(`{ "a" : qUnion([]), "b" : { 'value' : try(1 * inch), 'expression' : "1 in" }.value }`),
    [["a", "qUnion([])"], ["b", `{ 'value' : try(1 * inch), 'expression' : "1 in" }.value`]]);
  assert.deepEqual(parseMapLiteral("{}"), []);
});

test("simplifyLiteral turns Show-code values into plain FeatureScript", () => {
  const aliases = { [NS]: "TubeConverter" };
  assert.equal(simplifyLiteral(`{ 'value' : try(0.125 * inch), 'expression' : "0.125 in" }.value`, aliases), "0.125 * inch");
  assert.equal(simplifyLiteral(`{ 'value' : try(roundWithinTolerance(25)), 'expression' : "25" }.value`, aliases), "25");
  assert.equal(simplifyLiteral(`{ 'value' : try(3.141592653589793 * millimeter), 'expression' : "3.141592653589793*mm" }.value`, aliases),
    "3.141592653589793 * millimeter");
  assert.equal(simplifyLiteral("qUnion([])", aliases), "qNothing()");
  assert.equal(simplifyLiteral(`qUnion([qCreatedBy(makeId("F1"), EntityType.BODY)])`, aliases), "qNothing()");
  assert.equal(simplifyLiteral(`${NS}::TwoInStyle.CITRUS`, aliases), "TubeConverter::TwoInStyle.CITRUS");
  assert.equal(simplifyLiteral("BoundingType.BLIND", aliases), "BoundingType.BLIND");
  assert.equal(simplifyLiteral(`[{ "a" : 1 }]`, aliases), "[]");
  assert.equal(simplifyLiteral(`""`, aliases), `""`);
  assert.equal(simplifyLiteral("true", aliases), "true");
});

test("parseShowCode finds each library feature call with its namespace and parameters", () => {
  const code = `
        features.F1 = function(id)
            {
                    annotation { "Feature Name" : "Tube Converter 1" }
                    ${NS}::myFeature(context, id + "F1", { "body" : qUnion([]), "wall" : { 'value' : try(0.125 * inch), 'expression' : "0.125 in" }.value, "TwoInStyle" : ${NS}::TwoInStyle.CITRUS });
            };
        features.F2 = function(id)
            {
                    extrude(context, id + "F2", { "depth" : 1 });
            };`;
  const calls = parseShowCode(code);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].namespace, NS);
  assert.equal(calls[0].symbol, "myFeature");
  assert.equal(calls[0].featureId, "F1");
  assert.equal(calls[0].name, "Tube Converter 1");
  assert.deepEqual(calls[0].entries.map(([k]) => k), ["body", "wall", "TwoInStyle"]);
});

test("parseNamespace and importLine round-trip with parseImportLine", () => {
  const ref = parseNamespace(NS);
  assert.deepEqual(ref, { did: "95c00401c440b44ad8799ef5", vid: "8c57684b10a0dd810f1a0877",
    eid: "7f62400703032fab9a7a3320", microversion: "fd1a825a7ff078f0d72ff512" });
  const line = importLine("TubeConverter", ref);
  assert.equal(line, `TubeConverter::import(path : "${PATH}", version : "fd1a825a7ff078f0d72ff512");`);
  assert.deepEqual(parseImportLine(line), { alias: "TubeConverter", ...ref });
  assert.deepEqual(parseImportLine(`import(path : "${PATH}", version : "fd1a825a7ff078f0d72ff512");`), { alias: null, ...ref });
  assert.equal(parseImportLine(`import(path : "onshape/std/common.fs", version : "3132.0");`), null);
  assert.equal(parseNamespace("not a namespace"), null);
});

const MODULE = `
FeatureScript 1589;
import(path : "onshape/std/geometry.fs", version : "1589.0");
// a comment with "quotes" and a { brace
const WALL_BOUNDS = { (meter) : [0.0001, 0.003175, 1], (inch) : 0.125 } as LengthBoundSpec;
export enum Shape
{
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "Square" }
    SQUARE
}
export enum Mode { A, B }
annotation { "Feature Type Name" : "Demo" }
export const demo = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Body", "Filter" : EntityType.BODY } /* inline { comment */
        definition.body is Query;
        annotation { "Name" : "Shape" }
        definition.shape is Shape;
        annotation { "Name" : "Mode", "Default" : Mode.B }
        definition.mode is Mode;
        if (definition.shape == Shape.SQUARE)
        {
            annotation { "Name" : "Wall" }
            isLength(definition.wall, WALL_BOUNDS);
        }
        annotation { "Name" : "Depth" }
        isLength(definition.depth, NONNEGATIVE_LENGTH_BOUNDS);
        annotation { "Name" : "Spin" }
        isAngle(definition.spin, { (degree) : [0, 30, 360] } as AngleBoundSpec);
        annotation { "Group Name" : "Options", "Collapsed By Default" : true }
        {
            annotation { "Name" : "Count" }
            isInteger(definition.count, { (unitless) : [1, 4, 100] } as IntegerBoundSpec);
            annotation { "Name" : "Flip", "Default" : true }
            definition.flip is boolean;
            annotation { "Name" : "Label", "Default" : "Hi, there" }
            definition.label is string;
        }
        annotation { "Name" : "End" }
        definition.endBound is BoundingType;
        annotation { "Name" : "Points", "Item name" : "Point" }
        definition.points is array;
        for (var p in definition.points)
        {
            annotation { "Name" : "At" }
            p.at is Query;
            annotation { "Name" : "Size" }
            isLength(p.size, { (meter) : [0, 0.01, 1], (millimeter) : 10 } as LengthBoundSpec);
        }
        annotation { "Name" : "Mystery" }
        isMystery(definition.mystery);
    }
    {
    });
`;

test("preconditionBlock extracts the precondition of the named feature", () => {
  const block = preconditionBlock(MODULE, "demo");
  assert.match(block, /^\{/);
  assert.match(block, /isMystery\(definition\.mystery\);\s*\}$/);
  assert.throws(() => preconditionBlock(MODULE, "missing"), /missing/);
});

test("defaultsFromPrecondition derives a default for every parameter, in source order", () => {
  const r = defaultsFromPrecondition(MODULE, "demo", "Demo");
  assert.deepEqual(r.defaults, [
    ["body", "qNothing()"],
    ["shape", "Demo::Shape.ROUND"],
    ["mode", "Demo::Mode.B"],
    ["wall", "0.125 * inch"],
    ["depth", "NONNEGATIVE_LENGTH_BOUNDS[meter][1] * meter"],
    ["spin", "30 * degree"],
    ["count", "4"],
    ["flip", "true"],
    ["label", `"Hi, there"`],
    ["endBound", "BoundingType.BLIND"],
    ["points", "[]"],
  ]);
  assert.deepEqual(r.arrayItems, { points: [["at", "qNothing()"], ["size", "10 * millimeter"]] });
  assert.deepEqual(r.unknown, ["isMystery(definition.mystery);"]);
});

const ENTRY = {
  name: "Tube Converter", source: "Julia's Featurescripts / V182 / Tube Converter",
  description: "Convert a solid prism-ish to an optionally hole-patterned tube.",
  alias: "TubeConverter", wrapper: "tubeConverter", symbol: "myFeature",
  did: "95c00401c440b44ad8799ef5", vid: "8c57684b10a0dd810f1a0877", eid: "7f62400703032fab9a7a3320",
  microversion: "fd1a825a7ff078f0d72ff512",
  defaults: { body: "qNothing()", wall: "0.125 * inch" },
};

test("renderWrapper emits a marked block whose function fills defaults and rejects unknown keys", () => {
  const block = renderWrapper("tube-converter", ENTRY);
  assert.match(block, /^\/\/ BEGIN premade tube-converter /);
  assert.match(block, /\/\/ END premade tube-converter$/);
  assert.match(block, /function tubeConverter\(context is Context, id is Id, overrides is map\)/);
  assert.match(block, /"body" : qNothing\(\),\n\s+"wall" : 0\.125 \* inch\n/);
  assert.match(block, /throw regenError\("tubeConverter: unknown parameter " ~ entry\.key\);/);
  assert.match(block, /TubeConverter::myFeature\(context, id, definition\);/);
});

const CATALOG = { "tube-converter": ENTRY };
const IMPORT = `TubeConverter::import(path : "${PATH}", version : "fd1a825a7ff078f0d72ff512");`;

test("syncText appends a wrapper for each catalogued import and is idempotent", () => {
  const src = `FeatureScript 3132;\nimport(path : "onshape/std/common.fs", version : "3132.0");\n${IMPORT}\n\nfunction mine() {}\n`;
  const once = syncText(src, CATALOG);
  assert.deepEqual(once.errors, []);
  assert.deepEqual(once.wrapped, ["tube-converter"]);
  assert.ok(once.text.startsWith(src.trimEnd()));
  assert.match(once.text, /\/\/ BEGIN premade tube-converter[\s\S]*\/\/ END premade tube-converter\n$/);
  const twice = syncText(once.text, CATALOG);
  assert.equal(twice.text, once.text);
});

test("syncText replaces a stale block and removes blocks whose import is gone", () => {
  const src = `${IMPORT}\n// BEGIN premade tube-converter (old)\nfunction tubeConverter() {}\n// END premade tube-converter\n`;
  const r = syncText(src, CATALOG);
  assert.doesNotMatch(r.text, /\(old\)/);
  const gone = syncText(r.text.replace(IMPORT, ""), CATALOG);
  assert.doesNotMatch(gone.text, /BEGIN premade/);
});

test("syncText reports a stale import version and a wrong alias", () => {
  const stale = syncText(IMPORT.replace("fd1a825a7ff078f0d72ff512", "000000000000000000000000"), CATALOG);
  assert.match(stale.errors.join("\n"), /tube-converter.*version/);
  const alias = syncText(IMPORT.replace("TubeConverter::", "Tube::"), CATALOG);
  assert.match(alias.errors.join("\n"), /alias/);
});

test("defaultsFromPrecondition prefixes enums that a re-exported module declares, when a Default names the member", () => {
  const src = `
export import(path : "46c9cd0e9e0251fdfad81849/188ceb95fb71162c02f421b0/d255cc1b72d83f613495f726", version : "8a57e21ba2d8ff5d38099f16");
export const t = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Align", "Default": Alignment.JUSTIFY }
        definition.alignment is Alignment;
        annotation { "Name" : "Font" }
        definition.font is FontFace;
    }
    {
    });`;
  const r = defaultsFromPrecondition(src, "t", "SurfaceText");
  assert.deepEqual(r.defaults, [["alignment", "SurfaceText::Alignment.JUSTIFY"]]);
  assert.deepEqual(r.unknown, ["definition.font is FontFace;"]);
});

test("premadeProblems is empty for a synced file and explains a stale one", () => {
  const synced = syncText(`${IMPORT}\n`, CATALOG).text;
  assert.deepEqual(premadeProblems(synced, CATALOG), []);
  assert.match(premadeProblems(`${IMPORT}\n`, CATALOG).join("\n"), /out of date.*premade\.mjs sync/);
  assert.deepEqual(premadeProblems("FeatureScript 3132;\n", CATALOG), []);
});
