import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePushArgs, pushResult, isOnshapeElementUrl, elementIdFromUrl } from "./lib/push.mjs";

const FS = "https://cad.onshape.com/documents/196400c771818e55d175f702/w/1c4f33a9147957d3b1c743fa/e/efab01736aa0822529c18d39";
const PS = "https://cad.onshape.com/documents/196400c771818e55d175f702/w/1c4f33a9147957d3b1c743fa/e/5acef9f0a4d73647cccb081b";

test("parsePushArgs reads all flags", () => {
  assert.deepEqual(parsePushArgs(["--file", "a.fs", "--url", FS, "--partstudio", PS, "--shots", "out"]),
    { file: "a.fs", url: FS, partstudio: PS, shots: "out" });
});

test("parsePushArgs requires --file and --url", () => {
  assert.throws(() => parsePushArgs(["--file", "a.fs"]), /--url/);
  assert.throws(() => parsePushArgs(["--url", FS]), /--file/);
});

test("parsePushArgs rejects unknown flags and missing values", () => {
  assert.throws(() => parsePushArgs(["--file", "a.fs", "--url", FS, "--bogus", "x"]), /unknown argument --bogus/);
  assert.throws(() => parsePushArgs(["--file", "--url", FS]), /--file needs a value/);
});

test("parsePushArgs: --url must be a workspace element on onshape.com", () => {
  assert.throws(() => parsePushArgs(["--file", "a.fs", "--url", FS.replace("/w/", "/v/")]), /workspace/);
  assert.throws(() => parsePushArgs(["--file", "a.fs", "--url", FS.replace("cad.onshape.com", "evil.example")]), /--url/);
});

test("parsePushArgs: --shots needs --partstudio", () => {
  assert.throws(() => parsePushArgs(["--file", "a.fs", "--url", FS, "--shots", "out"]), /--partstudio/);
});

test("isOnshapeElementUrl accepts w/v/m element URLs and rejects others", () => {
  assert.equal(isOnshapeElementUrl(PS), true);
  assert.equal(isOnshapeElementUrl(PS.replace("/w/", "/v/")), true);
  assert.equal(isOnshapeElementUrl("http://cad.onshape.com/documents/a/w/b/e/c"), false);
  assert.equal(isOnshapeElementUrl("https://cad.onshape.com/documents"), false);
  assert.equal(isOnshapeElementUrl("not a url"), false);
});

test("pushResult is ok with only info and warning notices", () => {
  const r = pushResult({
    notices: [{ element: "Feature Studio 1", severity: "info", message: "x", location: "1:1" },
      { element: "Feature Studio 1", severity: "warning", message: "y", location: "2:1" }],
    features: [{ title: "Origin", error: false }, { title: "Spike Cube 1", error: false }],
    screenshots: ["s.png"],
  });
  assert.deepEqual(r, { ok: true, errors: [], screenshots: ["s.png"] });
});

test("pushResult reports error notices with element and location", () => {
  const r = pushResult({ notices: [{ element: "Feature Studio 1", severity: "error", message: "missing TOP_SEMI", location: "5:40" }] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, ["Feature Studio 1 5:40: missing TOP_SEMI"]);
});

test("pushResult ignores stale notices", () => {
  const r = pushResult({ notices: [{ element: "Part Studio 1", severity: "error", message: "old", location: "", stale: true }] });
  assert.equal(r.ok, true);
});

test("pushResult reports features that did not regenerate", () => {
  const bad = "Spike Cube 1 did not regenerate properly: Error regenerating.";
  const r = pushResult({ features: [{ title: "Origin", error: false }, { title: bad, error: false }] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, [bad]);
});

test("pushResult reports a row Onshape marks as an error even without the usual tooltip", () => {
  const r = pushResult({ features: [{ title: "Drivetrain frame 1", error: true }] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, ["Drivetrain frame 1: marked as an error in the feature list"]);
});

test("pushResult fails when the Part Studio feature list could not be read", () => {
  const r = pushResult({ features: [], partStudioChecked: true });
  assert.equal(r.ok, false);
  assert.match(r.errors[0], /feature list/);
});

test("pushResult fails when the Part Studio never finished regenerating", () => {
  const r = pushResult({ features: [{ title: "Origin", error: false }], partStudioChecked: true, regenSettled: false });
  assert.equal(r.ok, false);
  assert.match(r.errors.join("\n"), /did not finish regenerating/);
});

test("pushResult fails when the text was not committed", () => {
  const r = pushResult({ commitError: "Commit stayed enabled" });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, ["Feature Studio text was not committed: Commit stayed enabled"]);
});

test("elementIdFromUrl returns the element id or null", () => {
  assert.equal(elementIdFromUrl(FS), "efab01736aa0822529c18d39");
  assert.equal(elementIdFromUrl(FS + "?renderMode=0"), "efab01736aa0822529c18d39");
  assert.equal(elementIdFromUrl("https://cad.onshape.com/documents"), null);
  assert.equal(elementIdFromUrl("not a url"), null);
});
