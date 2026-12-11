import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAddArgs, dialogReady, parseToolSource, parseShowCodeArgs } from "./lib/addfeatures.mjs";

const PS = "https://cad.onshape.com/documents/196400c771818e55d175f702/w/1c4f33a9147957d3b1c743fa/e/424e460edeefa054730fe794";

test("parseAddArgs reads the Part Studio and repeated names", () => {
  assert.deepEqual(parseAddArgs(["--partstudio", PS, "--name", "Spur gear", "--name", "Part Lighten"]),
    { partstudio: PS, names: ["Spur gear", "Part Lighten"] });
});

test("parseAddArgs requires a workspace Part Studio URL and at least one name", () => {
  assert.throws(() => parseAddArgs(["--name", "Spur gear"]), /--partstudio/);
  assert.throws(() => parseAddArgs(["--partstudio", PS]), /--name/);
  assert.throws(() => parseAddArgs(["--partstudio", PS.replace("/w/", "/v/"), "--name", "x"]), /workspace/);
  assert.throws(() => parseAddArgs(["--partstudio", "https://evil.example/documents/a", "--name", "x"]), /--partstudio/);
});

test("parseAddArgs rejects unknown flags and missing values", () => {
  assert.throws(() => parseAddArgs(["--partstudio", PS, "--bogus", "x"]), /unknown argument --bogus/);
  assert.throws(() => parseAddArgs(["--partstudio", PS, "--name"]), /--name needs a value/);
});

test("dialogReady waits for the real feature title and the end of Preparing", () => {
  assert.equal(dialogReady({ title: "?", text: "Origin Object" }), false);
  assert.equal(dialogReady({ title: "", text: "" }), false);
  assert.equal(dialogReady({ title: "Spur gear", text: "Preparing…" }), false);
  assert.equal(dialogReady({ title: "Origin Cube", text: "Origin Object\nCube" }), true);
  assert.equal(dialogReady(null), false);
});

test("parseToolSource splits the search result's source line", () => {
  assert.deepEqual(parseToolSource("Feature from Origin Cube / V16.4 / Origin Cube"),
    { document: "Origin Cube", version: "V16.4", element: "Origin Cube" });
  assert.deepEqual(parseToolSource("Feature from A / B / C / V2 / Studio"),
    { document: "A / B / C", version: "V2", element: "Studio" });
  assert.equal(parseToolSource("Extrude"), null);
});

test("parseShowCodeArgs needs a Part Studio URL (workspace or version) and an output file", () => {
  assert.deepEqual(parseShowCodeArgs(["--partstudio", PS, "--out", "x.fs"]), { partstudio: PS, out: "x.fs" });
  assert.deepEqual(parseShowCodeArgs(["--partstudio", PS.replace("/w/", "/v/"), "--out", "x.fs"]).out, "x.fs");
  assert.throws(() => parseShowCodeArgs(["--partstudio", PS]), /--out/);
  assert.throws(() => parseShowCodeArgs(["--out", "x.fs"]), /--partstudio/);
  assert.throws(() => parseShowCodeArgs(["--partstudio", "https://evil.example/x", "--out", "x.fs"]), /--partstudio/);
  assert.throws(() => parseShowCodeArgs(["--partstudio", PS, "--out", "x.fs", "--x", "1"]), /unknown argument --x/);
});
