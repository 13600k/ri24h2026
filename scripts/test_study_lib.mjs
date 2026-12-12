import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug, needsReconnect, joinBomGroups, contentBox, isEditableWorkspace, tabType, orderTabs,
  parseInstanceTitle, classifyBom, classifySource, sourcingSummary, markOffRobot, uniqueSlug } from "./lib/study.mjs";

const URL = "https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9";

test("parseStudyArgs reads url and key, defaults maxElements to 12", () => {
  assert.deepEqual(parseStudyArgs(["--url", URL, "--key", "4946-2026"]),
    { url: URL, key: "4946-2026", maxElements: 12, copyOf: null, hiddenOffRobot: false });
  assert.equal(parseStudyArgs(["--url", URL, "--key", "469-2026-intake", "--max-elements", "4"]).maxElements, 4);
  assert.equal(parseStudyArgs(["--url", URL.replace("cad.", "1678."), "--key", "kyle-dumper"]).key, "kyle-dumper");
});

test("parseStudyArgs: --copy-of names the original of a private copy; --hidden-off-robot is a switch", () => {
  const copy = "https://cad.onshape.com/documents/204db6d4ca5f75a72d31062c/w/4ed8ca719ddc7f89ac7abffc/e/f87f7ef5dc983d61d518bb66";
  const o = parseStudyArgs(["--url", copy, "--key", "469-2026", "--copy-of", URL, "--hidden-off-robot"]);
  assert.equal(o.copyOf, URL);
  assert.equal(o.hiddenOffRobot, true);
  assert.equal(parseStudyArgs(["--url", URL, "--key", "4946-2026"]).hiddenOffRobot, false);
  assert.throws(() => parseStudyArgs(["--url", copy, "--key", "469-2026", "--copy-of", "https://evil.example/x"]), /--copy-of/);
  assert.throws(() => parseStudyArgs(["--url", URL, "--key", "469-2026", "--copy-of", URL]), /--copy-of/);  // a copy is another doc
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
    { item: "1", depth: 0, isAssembly: true, qty: 1, partNumber: "", description: "", name: "Intake v3", vendor: "", material: "" },
    { item: "1.1.3", depth: 2, isAssembly: false, qty: 12, partNumber: "FR8ZZ-HexHD", description: "FR8ZZ-HexHD",
      name: "1/2\" Hex Bore Bearing", vendor: "", material: "" },
    { item: "4.2", depth: 1, isAssembly: true, qty: 2, partNumber: "", description: "", name: "SDS MK5n", vendor: "", material: "" }]);
});

test("normalizeBomRows reads a Material column when the view has one", () => {
  const rows = normalizeBomRows([["1", "2", "", "Arm plate", "Polycarbonate"]], ["Item", "Quantity", "Part number", "Name", "Material"]);
  assert.equal(rows[0].material, "Polycarbonate");
  assert.equal(normalizeBomRows([["1", "1", "", "Shroud", "- None -"]], ["Item", "Quantity", "Part number", "Name", "Material"])[0].material, "");
});

const bomRow = (item, fields = {}) => ({ item, depth: (item.match(/\./g) || []).length, isAssembly: false, qty: 1,
  partNumber: "", description: "", name: "", vendor: "", material: "", ...fields });

test("classifySource: vendor SKUs and COTS words are cots, other named rows team, blank rows unknown", () => {
  for (const r of [{ partNumber: "WCP-0914", description: "Hex Shaft (WCP)" }, { partNumber: "217-5462" },
    { partNumber: "am-3949_green" }, { partNumber: "TTB-0263" }, { partNumber: "REV-21-2805" }, { partNumber: "91251A355" },
    { partNumber: "21-737785", description: "Pigeon 2.0 IMU" }, { partNumber: "N/A", description: "SDS MK5n" },
    { partNumber: "N/A", description: "Limelight 4 Camera" }, { name: "55T HTD Belt" }, { name: "1.61 Inch Standoff" },
    { description: "Socket button head cap screw #10-32 x 3 Stainless Steel" }, { name: "Kraken X44 Brushless Motor" },
    { description: "3/16\" Blind Rivet (.126\" - .250\" Grip Length, Aluminum)" },
    { name: "s18v20x-step-up-step-down-voltage-regulator" }, { name: "d42v55fx-step-down-voltage-regulator" },
    { name: "REV-21-2062" }, { name: "92395A515" }, { name: "6926K51_Compression Lug" }, { name: "ArduCam UC-844" },
    { name: "TP-Link LS1005G" }, { name: "NucBox PC" }]) {
    assert.equal(classifySource(bomRow("1.1", r)), "cots", JSON.stringify(r));
  }
  for (const r of [{ name: "Support Bracket" }, { name: "Ring Floor" }, { name: "Part 3" }, { name: "INT_MK2_1101C Gearbox" },
    { name: "Drivetrain" }, { name: "Drivetrain Frame" }, { name: "3A11: Side Crossbar" }, { name: "1A16" }, { name: "7A26: Camera Mount" },
    { name: "3A35: Pivot Sprocket" }, { name: "2-06: Short Shaft Pulley Roller" }, { name: "1-2: PDH assembly" },
    { description: "3D Printed Pulley" },
    { name: "36t Custom HTD 5mm Pulley (1.688\" Wide, 1/2\" Hex Bore w/ WCP Insert )" }, { name: "Tube 1\"x1\"x23\"" },
    { partNumber: "N/A", description: "Custom Spacer" }, { partNumber: "SHT1100-003", name: "Hood side plate" }]) {
    assert.equal(classifySource(bomRow("1.1", r)), "team", JSON.stringify(r));
  }
  assert.equal(classifySource(bomRow("1.1")), "unknown");
  assert.equal(classifySource(bomRow("1.1", { partNumber: "N/A" })), "unknown");
});

test("classifyBom: rows inside a COTS assembly are cots too; rows after it are classified on their own", () => {
  const bom = [bomRow("1", { isAssembly: true, name: "Intake v3" }),
    bomRow("1.1", { isAssembly: true, name: "Kraken X44 Brushless Motor" }), bomRow("1.1.1", { name: "Simplified MPM" }),
    bomRow("1.1.2"), bomRow("1.2", { name: "Intake inner plates" })];
  assert.deepEqual(classifyBom(bom).map((r) => r.source), ["team", "cots", "cots", "cots", "team"]);
  assert.equal(bom[1].source, undefined, "classifyBom returns new rows");
});

test("markOffRobot flags the rows of top-level groups whose instances are all hidden or suppressed", () => {
  const bom = [bomRow("1", { isAssembly: true, name: "SHT0000" }), bomRow("1.1", { name: "Hood plate" }),
    bomRow("2", { isAssembly: true, name: "CLM5000" }), bomRow("2.1", { name: "Hook" }),
    bomRow("3", { qty: 2, name: "Part 2" }), bomRow("4", { name: "Loose" })];
  const instances = [{ name: "SHT0000 <1>" }, { name: "CLM5000 <1>", hidden: true }, { name: "Part 2 <1>" },
    { name: "Part 2 <2>", hidden: true }];
  assert.deepEqual(markOffRobot(bom, instances).map((r) => Boolean(r.offRobot)), [false, false, true, true, false, false]);
  const summary = sourcingSummary(classifyBom(markOffRobot(bom, instances)), { materialColumn: false });
  assert.equal(summary.offRobotRows, 2);
  assert.equal(summary.parts.team.rows, 3);  // Hood plate, Part 2, Loose; Hook is left out
});

test("sourcingSummary counts parts by source, materials by source, and team parts with no material", () => {
  const bom = classifyBom([bomRow("1", { isAssembly: true, name: "Intake" }),
    bomRow("1.1", { qty: 2, name: "Arm plate", material: "Polycarbonate" }), bomRow("1.2", { qty: 1, name: "Pivot plate" }),
    bomRow("1.3", { qty: 12, partNumber: "FR8ZZ-HexHD", material: "Steel" }), bomRow("1.4")]);
  assert.deepEqual(sourcingSummary(bom, { materialColumn: true }), {
    materialColumn: true,
    assemblies: { cots: 0, team: 1, unknown: 0 },
    parts: { cots: { rows: 1, qty: 12 }, team: { rows: 2, qty: 3 }, unknown: { rows: 1, qty: 1 } },
    materials: { cots: { Steel: 12 }, team: { Polycarbonate: 2, "(none)": 1 }, unknown: { "(none)": 1 } },
    teamPartsWithoutMaterial: 1, offRobotRows: 0 });
  assert.equal(sourcingSummary([], { materialColumn: false }).teamPartsWithoutMaterial, 0);
});

test("studyRecord stamps version 2 and time, keeps sourcing; slug makes safe file names", () => {
  const r = studyRecord({ url: URL, key: "4946-2026", tabs: [], instances: [], bom: [], bomHeader: ["Item"], sourcing: { x: 1 },
    features: {}, variables: [], shots: [], errors: [] });
  assert.equal(r.version, 2);
  assert.deepEqual(r.sourcing, { x: 1 });
  assert.deepEqual(r.bomHeader, ["Item"]);
  assert.match(r.takenAt, /^\d{4}-\d\d-\d\dT/);
  assert.equal(slug("!V5.0 Assembly Main <1>"), "v5-0-assembly-main-1");
});

test("uniqueSlug keeps one file name per subject and suffixes collisions", () => {
  const used = new Map();
  assert.equal(uniqueSlug("Part 3 <2>", used), "part-3");
  assert.equal(uniqueSlug("Part 3 <3>", used), "part-3-2");
  assert.equal(uniqueSlug("Part 3 <2>", used), "part-3");  // the same subject again keeps its name
  assert.equal(uniqueSlug("tab Deflector Plate", used), "tab-deflector-plate");
  assert.equal(uniqueSlug("tab Deflector Plate ", used), "tab-deflector-plate-2");
});

test("needsReconnect spots Onshape's session-timeout notice and nothing else", () => {
  assert.equal(needsReconnect(["This document was shared via a link and is view only.",
    "Your Onshape session has timed out. Your document is saved. Click here to reconnect."]), true);
  assert.equal(needsReconnect(["This document was shared via a link and is view only."]), false);
  assert.equal(needsReconnect([]), false);
});

test("joinBomGroups joins column groups by row id, not position, and keeps first-seen order", () => {
  const rows = new Map();
  joinBomGroups(rows, [[{ id: "a", cells: ["⌄ 1"] }, { id: "b", cells: ["1.1"] }],
    [{ id: "b", cells: ["2", "P-1", "", "Bearing"] }, { id: "a", cells: ["1", "", "", "Intake"] }]]);
  joinBomGroups(rows, [[{ id: "b", cells: ["1.1"] }, { id: "c", cells: ["2"] }],
    [{ id: "c", cells: ["1", "", "", "Arm"] }]]);  // c's item group arrives before its data group: still joined
  assert.deepEqual([...rows.values()], [["⌄ 1", "1", "", "", "Intake"], ["1.1", "2", "P-1", "", "Bearing"],
    ["2", "1", "", "", "Arm"]]);
});

function canvas(w, h, dark) {  // RGBA white image with dark pixels at the given [x, y] points
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const [x, y] of dark) data.set([20, 20, 20, 255], (y * w + x) * 4);
  return data;
}

test("contentBox finds the dark-pixel bounds, pads them, and clamps to the image", () => {
  assert.deepEqual(contentBox(canvas(100, 80, [[40, 30], [59, 49]]), 100, 80, { pad: 5 }), { x: 35, y: 25, w: 30, h: 30 });
  assert.deepEqual(contentBox(canvas(100, 80, [[2, 1], [98, 78]]), 100, 80, { pad: 5 }), { x: 0, y: 0, w: 100, h: 80 });
});

test("contentBox ignores excluded rectangles (view cube) and returns null for a blank image", () => {
  const img = canvas(100, 80, [[40, 30], [59, 49], [95, 5]]);  // [95, 5] sits in the view-cube corner
  assert.deepEqual(contentBox(img, 100, 80, { pad: 0, exclude: [{ x: 80, y: 0, w: 20, h: 20 }] }), { x: 40, y: 30, w: 20, h: 20 });
  assert.equal(contentBox(canvas(10, 10, []), 10, 10, {}), null);
});

test("isEditableWorkspace: a /w/ URL whose page offers Create version is someone's live workspace", () => {
  const w = "https://cad.onshape.com/documents/538d11dfca97c80e4f1e1073/w/b8aee3c855e8d1801b4421e4/e/d17fd334947ea0fe6ee0e20d";
  assert.equal(isEditableWorkspace(w, ["Versions and history", "Create version…"]), true);
  assert.equal(isEditableWorkspace(w, ["Versions and history"]), false);  // view-only link share
  assert.equal(isEditableWorkspace(w.replace("/w/", "/v/"), ["Create version…"]), false);
});

test("tabType maps Onshape tab icons to kinds, unknown ones to other", () => {
  assert.equal(tabType("https://x/images/assembly-tab.svg"), "assembly");
  assert.equal(tabType("https://x/partstudio.svg"), "partstudio");
  assert.equal(tabType("variable-studio-element"), "variables");
  assert.equal(tabType("folder"), "other");
  assert.equal(tabType("drawing"), "other");
  assert.equal(tabType(null), "other");
});

test("orderTabs puts layout and variables first, drops the main tab and anything not CAD", () => {
  const tabs = [{ name: "Main", type: "assembly", eid: "m" }, { name: "Part Studio 4", type: "partstudio", eid: "a" },
    { name: "CAM", type: "other", eid: "b" }, { name: "SHT4000_V2", type: "assembly", eid: "c" },
    { name: "469_2026A_GEO", type: "partstudio", eid: "d" }, { name: "masterVariables", type: "variables", eid: "e" }];
  assert.deepEqual(orderTabs(tabs, "m").map((t) => t.eid), ["d", "e", "a", "c"]);
});

test("parseInstanceTitle reads suppressed, hidden and rigid flags from the tree row tooltip", () => {
  assert.deepEqual(parseInstanceTitle("CLM0000 <1> (Suppressed)"), { name: "CLM0000 <1>", suppressed: true, hidden: false, rigid: false });
  assert.deepEqual(parseInstanceTitle("INT0000 <1> (Hidden)"), { name: "INT0000 <1>", suppressed: false, hidden: true, rigid: false });
  assert.deepEqual(parseInstanceTitle("469_2026A_DTN_0000 <1> (Rigid)"),
    { name: "469_2026A_DTN_0000 <1>", suppressed: false, hidden: false, rigid: true });
  assert.deepEqual(parseInstanceTitle("SHT0000 <1>"), { name: "SHT0000 <1>", suppressed: false, hidden: false, rigid: false });
});
