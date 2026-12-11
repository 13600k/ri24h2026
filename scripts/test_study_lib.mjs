import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug } from "./lib/study.mjs";

const URL = "https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9";

test("parseStudyArgs reads url and key, defaults maxElements to 12", () => {
  assert.deepEqual(parseStudyArgs(["--url", URL, "--key", "4946-2026"]), { url: URL, key: "4946-2026", maxElements: 12 });
  assert.equal(parseStudyArgs(["--url", URL, "--key", "469-2026-intake", "--max-elements", "4"]).maxElements, 4);
  assert.equal(parseStudyArgs(["--url", URL.replace("cad.", "1678."), "--key", "kyle-dumper"]).key, "kyle-dumper");
});

test("parseStudyArgs rejects bad keys, non-Onshape URLs and unknown flags", () => {
  assert.throws(() => parseStudyArgs(["--url", URL, "--key", "Bad Key"]), /--key/);
  assert.throws(() => parseStudyArgs(["--url", "https://evil.example/documents/x", "--key", "1-2024"]), /--url/);
  assert.throws(() => parseStudyArgs(["--url", URL]), /--key/);
  assert.throws(() => parseStudyArgs(["--url", URL, "--key", "1-2024", "--bogus"]), /unknown argument --bogus/);
});

test("pickMainAssembly prefers a full-robot assembly name, else the first assembly", () => {
  const tabs = [{ name: "Intake", type: "assembly", eid: "a" }, { name: "Full Robot", type: "assembly", eid: "b" },
    { name: "Layout", type: "partstudio", eid: "c" }];
  assert.equal(pickMainAssembly(tabs).name, "Full Robot");
  assert.equal(pickMainAssembly([{ name: "Arm", type: "assembly", eid: "x" }]).name, "Arm");
  assert.equal(pickMainAssembly([{ name: "Layout", type: "partstudio", eid: "c" }]), null);
});

test("normalizeBomRows maps headers case-insensitively and reads structure from Item", () => {
  const header = ["Item", "Quantity", "Part number", "Description", "Name"];
  const rows = [["⌄ 1", "1", "", "", "Intake v3"],
    ["1.1.3", "12", "FR8ZZ-HexHD", "FR8ZZ-HexHD", "1/2\" Hex Bore Bearing"],
    ["› 4.2", "2", "", "", "SDS MK5n"]];
  assert.deepEqual(normalizeBomRows(rows, header), [
    { item: "1", depth: 0, isAssembly: true, qty: 1, partNumber: "", description: "", name: "Intake v3", vendor: "" },
    { item: "1.1.3", depth: 2, isAssembly: false, qty: 12, partNumber: "FR8ZZ-HexHD", description: "FR8ZZ-HexHD",
      name: "1/2\" Hex Bore Bearing", vendor: "" },
    { item: "4.2", depth: 1, isAssembly: true, qty: 2, partNumber: "", description: "", name: "SDS MK5n", vendor: "" }]);
});

test("studyRecord stamps version and time; slug makes safe file names", () => {
  const r = studyRecord({ url: URL, key: "4946-2026", tabs: [], instances: [], bom: [], features: {}, variables: [],
    shots: [], errors: [] });
  assert.equal(r.version, 1);
  assert.match(r.takenAt, /^\d{4}-\d\d-\d\dT/);
  assert.equal(slug("!V5.0 Assembly Main <1>"), "v5-0-assembly-main-1");
});
