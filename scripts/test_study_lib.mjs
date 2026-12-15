import { test } from "node:test";
import assert from "node:assert/strict";
import { wrapperOf, wrappedBom, parseStudyArgs, pickMainAssembly, normalizeBomRows, studyRecord, slug, needsReconnect, joinBomGroups, contentBox, isEditableWorkspace, tabType, orderTabs,
  parseInstanceTitle, classifyBom, classifySource, sourcingSummary, markOffRobot, uniqueSlug,
  parseNotesHeader, excludedInstances, pickChassisInstance, linkedTargets, contextTargets, finishStudy, isOwnDocument,
  featureListIncomplete, isTabFolder } from "./lib/study.mjs";

const URL = "https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9";

test("a printed part is the team's, even inside a bought kit; molded ABS and SKUs are not (359, 1987, 3005)", () => {
  const rows = classifyBom([
    bomRow("1", { isAssembly: true, name: "rebuild-jeff V1 am-4667 1 Stage Climber in a Box" }),
    bomRow("1.1", { name: "3DP Climber Clamp Block", material: "3D Printed PLA" }),
    bomRow("1.2", { name: "am-4646 Climber In A Box Winch Plate", material: "Aluminum - 6061" }),
    bomRow("2", { name: "PDH Strain Reliever", material: "PLA" }),
    bomRow("3", { name: "REV-11-1956", material: "ABS" }),
    bomRow("4", { name: "WCP-0419-006", material: "Onyx" }),
  ]);
  assert.deepEqual(rows.map((r) => r.source), ["cots", "team", "cots", "team", "cots", "cots"]);
});

test("wrapperOf and wrappedBom find a robot wrapped in one top-level assembly (359 Main)", () => {
  const nested = [{ parent: "Main <1>", name: "Drivebase Assembly <1>" }, { parent: "Main <1>", name: "Turret Assembly <1>" },
    { parent: "Main <1>", name: "Old turret <1>", hidden: true }];
  assert.deepEqual(wrapperOf([{ name: "Main <1>" }, { name: "Fuel <1>", suppressed: true }], nested),
    { name: "Main <1>", children: [{ name: "Drivebase Assembly <1>" }, { name: "Turret Assembly <1>" }] });
  assert.equal(wrapperOf([{ name: "Main <1>" }, { name: "Intake <1>" }], nested), null, "two visible top-level instances");
  assert.equal(wrapperOf([{ name: "Main <1>" }], nested.slice(0, 1)), null, "one child is not a wrapper");
  const bom = [bomRow("1", { isAssembly: true, name: "Main" }), bomRow("1.1", { isAssembly: true, name: "Drivebase Assembly" }),
    bomRow("1.1.1", { name: "SDS MK5n" }), bomRow("1.1.2", { name: "Bellypan" }), bomRow("1.2", { isAssembly: true, name: "Turret Assembly" }),
    bomRow("1.2.1", { name: "Ring" })];
  assert.equal(wrappedBom(bom), true);
  assert.equal(wrappedBom(bom.slice(0, 4)), false);
  assert.equal(pickChassisInstance([{ name: "Drivebase Assembly <1>" }, { name: "Turret Assembly <1>" }], bom).name, "Drivebase Assembly <1>");
  assert.equal(parseStudyArgs(["--url", URL, "--key", "359-2026", "--only", "shots"]).only, "shots");
  assert.equal(parseStudyArgs(["--url", URL, "--key", "3005-2025-block", "--only", "code"]).only, "code");
  assert.equal(parseStudyArgs(["--url", URL, "--key", "3005-2025", "--only", "folders"]).only, "folders");
});

test("parseStudyArgs reads url and key, defaults maxElements to 12", () => {
  assert.deepEqual(parseStudyArgs(["--url", URL, "--key", "4946-2026"]),
    { url: URL, key: "4946-2026", maxElements: 12, copyOf: null, hiddenOffRobot: false, maxCode: 40, maxLinked: 12, maxPerLinked: 6, only: null });
  assert.equal(parseStudyArgs(["--url", URL, "--key", "4946-2026", "--max-code", "5", "--max-linked", "0"]).maxLinked, 0);
  assert.throws(() => parseStudyArgs(["--url", URL, "--key", "4946-2026", "--max-code", "x"]), /--max-code must be an integer/);
  assert.equal(parseStudyArgs(["--url", URL, "--key", "469-2026-intake", "--max-elements", "4"]).maxElements, 4);
  assert.equal(parseStudyArgs(["--url", URL.replace("cad.", "1678."), "--key", "kyle-dumper"]).key, "kyle-dumper");
});

test("parseStudyArgs: --max-per-linked caps the studios read in each linked document (3005-2025: every studio, to trace derives)", () => {
  assert.equal(parseStudyArgs(["--url", URL, "--key", "3005-2025", "--max-per-linked", "12"]).maxPerLinked, 12);
  assert.throws(() => parseStudyArgs(["--url", URL, "--key", "3005-2025", "--max-per-linked", "-1"]), /--max-per-linked must be an integer/);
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
    { name: "TP-Link LS1005G" }, { name: "NucBox PC" },
    // 1987 (2026): WCP Swerve X2 modules, simplified; a bought spring, a network switch and a constant-force spring.
    { name: "Simplified Swerve X2", partNumber: "N/A", material: "X2 Module" }, { name: "X2I + CANnect" }, { name: "10.6lb spring" },
    { name: "Brainboxes SW-005 Network Switch", partNumber: "SW-005" },
    { name: "Constant Force Spring (50\" Travel, 16.5 lbs)", partNumber: "ELEV-SPRING-002" },
    // 2910 (2026): an HTD belt named by its code (410 mm, 5M, 9 mm wide).
    { name: "410-5M-09" }, { name: "CANrange", description: "CANrange" }, { name: "Robot Signal Light (RSL) (Allen Bradley)" },
    // 359 (2026): AndyMark's kit, its SKU in the middle of the team's name for it.
    { name: "rebuild-jeff V1 am-4667 1 Stage Climber in a Box" }, { name: "10-32 Thin Jam Nut (WCP-0326)" }, { name: "10-24 Nylock" },
    // 1678 (2025): network and power connectors, a Limelight's fan, an e-chain and vendor CAD files with numeric names.
    { name: "Straight RJ45 Connector" }, { name: "terminal with cover_1" }, { name: "LL fan model" }, { name: "echain" },
    { name: "139700_EP01" }, { name: "141138_SW" }, { name: "VH-109" },
    // 5940 (2025): an Arducam module named by its OmniVision sensor.
    { name: "Simplified OV2311 Cam" },
    // 5460 (2025): the Brainboxes switch under a shorter name.
    { name: "SW-005 (Brainbox Switch)" }]) {
    assert.equal(classifySource(bomRow("1.1", r)), "cots", JSON.stringify(r));
  }
  for (const r of [{ name: "Support Bracket" }, { name: "Ring Floor" }, { name: "Part 3" }, { name: "INT_MK2_1101C Gearbox" },
    { name: "Drivetrain" }, { name: "Drivetrain Frame" }, { name: "3A11: Side Crossbar" }, { name: "1A16" }, { name: "7A26: Camera Mount" },
    { name: "3A35: Pivot Sprocket" }, { name: "2-06: Short Shaft Pulley Roller" }, { name: "1-2: PDH assembly" },
    { description: "3D Printed Pulley" },
    { name: "36t Custom HTD 5mm Pulley (1.688\" Wide, 1/2\" Hex Bore w/ WCP Insert )" }, { name: "Tube 1\"x1\"x23\"" },
    { partNumber: "N/A", description: "Custom Spacer" }, { partNumber: "SHT1100-003", name: "Hood side plate" },
    // A team's mount for a bought part carries the part's name (1987: "Limelight Plate"; "toob bearing plate").
    { name: "Limelight Plate" }, { name: "toob bearing plate" }, { name: "Battery Bracket" }, { name: "Spring Holder" },
    { name: "spring guide" }, { name: "Pigeon Mount" },
    // 2910 (2026) names parts by number (subsystem-assembly-part), with the words in Description: not STEP file names.
    { name: "21-01-04", description: "Inner Frame Rails", material: "Aluminum - 7050" }, { name: "32-10-1", description: "Hood Idler Pulley" },
    { name: "32-17 Hood Assembly" }, { name: "22-01-10", description: "1/16\" Swerve Lowering Kit Spacer" },
    // 1678 (2025): team, year, kind and number; a fan duct is the team's.
    { name: "1678-25-P-0701" }, { name: "1678-2025-B-0101" }, { name: "Fan Shroud" },
    // 1706 (2026): its own code on stock cut from a WCP tube, whose SKU sits in Part number; team-coded standoffs.
    { name: "A-RB-10-001-BACK", partNumber: "WCP-1428" }, { name: "C-RB-20-101_PLATE_INTAKE" }, { name: "RB-70-105" },
    { name: "RB-50-A-7.281-TT" },
    // 6800 (2026): a team part number beats COTS words in the name ("battery").
    { name: "Battery Bottom Panel", partNumber: "VR26P-1136B" }, { name: "Battery Standoff", partNumber: "VR26P-1137B" }]) {
    assert.equal(classifySource(bomRow("1.1", r)), "team", JSON.stringify(r));
  }
  // Vendor numbers that look alike stay bought.
  // 1706 (2026): a Kaydon Reali-Slim thin-section bearing named by its catalogue number is the turret bearing.
  for (const r of [{ name: "WCP-0972 Rev2" }, { name: "REV-21-2120" }, { name: "TTB-TUBE-008" }, { name: "KC080XP0" }, { name: "KA040CP0" }]) {
    assert.equal(classifySource(bomRow("1.1", r)), "cots", JSON.stringify(r));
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

test("markOffRobot also drops groups the notes label excluded, with or without hidden-off-robot", () => {
  const bom = [bomRow("1", { isAssembly: true, name: "SHT0000" }), bomRow("1.1", { name: "Hood plate" }),
    bomRow("2", { name: "CLM1010" }), bomRow("3", { isAssembly: true, name: "CLM5000" }), bomRow("3.1", { name: "Hook" })];
  const instances = [{ name: "SHT0000 <1>" }, { name: "CLM1010 <1>" }, { name: "CLM5000 <1>", hidden: true }];
  const off = (opts) => markOffRobot(bom, instances, opts).map((r) => Boolean(r.offRobot));
  assert.deepEqual(off({ excluded: ["CLM1010"] }), [false, false, true, true, true]);
  assert.deepEqual(off({ useHidden: false, excluded: ["CLM1010 <1>"] }), [false, false, true, false, false]);
  assert.deepEqual(off({ useHidden: false }), [false, false, false, false, false]);
});

test("parseNotesHeader and excludedInstances read a study's kb header", () => {
  const header = parseNotesHeader('<!-- kb: {"key": "469-2026",\n "instances": {"SHT0000": "as-built", "CLM1010": "excluded",' +
    ' "Part 3": "unknown"}} -->\n# 469');
  assert.equal(header.key, "469-2026");
  assert.deepEqual(excludedInstances(header), ["CLM1010"]);
  assert.equal(parseNotesHeader("# no header"), null);
  assert.deepEqual(excludedInstances(null), []);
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
  const sum = sourcingSummary(bom, { materialColumn: true });
  assert.equal(sum.countedAs, "qty");
  assert.deepEqual(sum.assemblies, { cots: 0, team: 1, unknown: 0 });
  assert.deepEqual(sum.parts, { cots: { rows: 1, qty: 12 }, team: { rows: 2, qty: 3 }, unknown: { rows: 1, qty: 1 } });
  assert.deepEqual(sum.materials, { cots: { Steel: 12 }, team: { Polycarbonate: 2, "(none)": 1 }, unknown: { "(none)": 1 } });
  assert.deepEqual(sum.families.team, { polycarbonate: 2, "(none)": 1 });
  assert.equal(sum.teamPartsWithoutMaterial, 1);
  assert.equal(sum.offRobotRows, 0);
  assert.equal(sourcingSummary([], { materialColumn: false }).teamPartsWithoutMaterial, 0);
});

test("sourcingSummary counts pieces when rows carry them, and flags material spellings and non-materials", () => {
  const rows = [
    { depth: 0, isAssembly: true, qty: 2, source: "team", name: "Module" },
    { depth: 1, isAssembly: false, qty: 3, pieces: 6, source: "team", name: "Plate", material: "Aluminum - 6061" },
    { depth: 1, isAssembly: false, qty: 1, pieces: 2, source: "team", name: "Rail", material: "6061-T6" },
    { depth: 1, isAssembly: false, qty: 1, pieces: 2, source: "team", name: "Gizmo", material: "SDS MK5 Components" },
    { depth: 1, isAssembly: false, qty: 1, pieces: 2, source: "team", name: "Cap", material: "N/A" }];
  const sum = sourcingSummary(rows, { materialColumn: true });
  assert.equal(sum.countedAs, "pieces");
  assert.deepEqual(sum.parts.team, { rows: 4, qty: 12 });
  assert.deepEqual(sum.materialSpellings, { "6061 aluminium": ["Aluminum - 6061", "6061-T6"] });
  assert.deepEqual(sum.nonMaterials, ["SDS MK5 Components"]);
  assert.equal(sum.teamPartsWithoutMaterial, 1);  // "N/A"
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
  assert.deepEqual(parseInstanceTitle("Faaaa <1> has error: Failed to resolve instance."),
    { name: "Faaaa <1>", suppressed: false, hidden: false, rigid: false });
  assert.deepEqual(parseInstanceTitle("INT0000 <1> (Hidden)"), { name: "INT0000 <1>", suppressed: false, hidden: true, rigid: false });
  assert.deepEqual(parseInstanceTitle("469_2026A_DTN_0000 <1> (Rigid)"),
    { name: "469_2026A_DTN_0000 <1>", suppressed: false, hidden: false, rigid: true });
  assert.deepEqual(parseInstanceTitle("SHT0000 <1>"), { name: "SHT0000 <1>", suppressed: false, hidden: false, rigid: false });
});

test("pickChassisInstance frames shots on the drivetrain, linkedTargets and contextTargets pick what to visit", () => {
  const bom = [bomRow("1", { isAssembly: true, name: "SHT0000", source: "team" }), bomRow("1.1", { name: "Hood", source: "team" }),
    bomRow("2", { isAssembly: true, name: "469_2026A_DTN_0000", source: "team" }), bomRow("2.1", { isAssembly: true, name: "SDS MK5n", source: "cots" }),
    bomRow("2.2", { name: "MK5 Corner Block", source: "cots" }), bomRow("3", { isAssembly: true, name: "Limelight 4 Camera", source: "cots" }),
    bomRow("4", { name: "Part 3", source: "team" }), bomRow("5", { name: "CLM1010", source: "team", offRobot: true })];
  const L = (did) => `/documents/${did.repeat(24).slice(0, 24)}/v/${"b".repeat(24)}/e/${"c".repeat(24)}`;
  const instances = [{ name: "SHT0000 <1>", linkedUrl: L("1") }, { name: "469_2026A_DTN_0000 <1>", linkedUrl: L("2") },
    { name: "Limelight 4 Camera <1>", linkedUrl: L("3") }, { name: "Part 3 <2>" }, { name: "CLM1010 <1>", linkedUrl: L("4") },
    { name: "Old <1>", hidden: true, linkedUrl: L("5") }, { name: "SHT0000 <2>", linkedUrl: L("1") }];
  assert.equal(pickChassisInstance(instances, bom).name, "469_2026A_DTN_0000 <1>");
  assert.equal(pickChassisInstance([{ name: "Shooter <1>" }], []), null);
  // 5460 (2025), a SolidWorks import named by codes, its modules by SKU ("WCP-1601 (FL)"): the group holding the
  // battery, roboRIO and bumpers is the drivetrain.
  const sw = [bomRow("1", { isAssembly: true, name: "5460-FRC25-402-A02" }), bomRow("1.1", { name: "REV-21-2104 (Max Planetary Output)" }),
    bomRow("2", { isAssembly: true, name: "5460-FRC25-101-A01" }), bomRow("2.1", { name: "WCP-1601 (FL)" }), bomRow("2.2", { name: "Battery-12V" }),
    bomRow("2.3", { name: "am-3000a (NI roboRIO 2)" }), bomRow("2.4", { name: "BUMPERS (2025)" })];
  assert.equal(pickChassisInstance([{ name: "5460-FRC25-402-A02 <1>" }, { name: "5460-FRC25-101-A01 <1>" }], sw).name, "5460-FRC25-101-A01 <1>");
  assert.deepEqual(linkedTargets(instances, bom).map((i) => i.name), ["SHT0000 <1>", "469_2026A_DTN_0000 <1>"]);
  assert.deepEqual(contextTargets(instances, bom).map((i) => i.name), ["Part 3 <2>"]);
});

test("finishStudy classifies, marks excluded rows, derives and lists caveats from a raw BOM", () => {
  const study = { hiddenOffRobot: false, instances: [{ name: "SHT0000 <1>" }, { name: "CLM1010 <1>" }], bomHeader: ["Item", "Name", "Material"],
    bom: [bomRow("1", { isAssembly: true, qty: 2, name: "SHT0000" }), bomRow("1.1", { qty: 3, name: "Hood plate", material: "- None -" }),
      bomRow("1.2", { qty: 4, partNumber: "WCP-0914", name: "Hex Shaft" }), bomRow("2", { name: "CLM1010", material: "Aluminum - 6061" })] };
  const done = finishStudy(study, { excluded: ["CLM1010"] });
  assert.deepEqual(done.bom.map((r) => [r.source, r.pieces, Boolean(r.offRobot)]), [["team", 2, false], ["team", 6, false], ["cots", 8, false], ["team", 1, true]]);
  assert.equal(done.bom[2].origin, "vendor-number");
  assert.deepEqual(done.sourcing.parts.team, { rows: 1, qty: 6 });
  assert.ok(done.caveats.some((c) => c.kind === "team parts without material"));
  assert.ok(!done.caveats.some((c) => c.where === "CLM1010 <1>"), "excluded instances raise no loose-part caveat");
});

test("isOwnDocument accepts documents in our registry only", () => {
  const reg = { robots: { "test-robot": { did: "885c29fec12d2f9c8cd0f9b3" } }, scratch: { did: "a".repeat(24) } };
  assert.ok(isOwnDocument("https://cad.onshape.com/documents/885c29fec12d2f9c8cd0f9b3/w/497cc439f630af5eb7bcc353", reg));
  assert.ok(isOwnDocument(`https://cad.onshape.com/documents/${"a".repeat(24)}/w/${"b".repeat(24)}`, reg));
  assert.ok(!isOwnDocument("https://cad.onshape.com/documents/538d11dfca97c80e4f1e1073/w/" + "c".repeat(24), reg));
  assert.ok(!isOwnDocument("https://cad.onshape.com/documents/885c29fec12d2f9c8cd0f9b3/w/x", null));
});

test("featureListIncomplete finds empty and virtualised (cut short) feature lists", () => {
  assert.equal(featureListIncomplete([]), true);
  assert.equal(featureListIncomplete(["Sketch 1", "Extrude 1", "Parts (2)", "Plate", "Spacer"]), false);
  assert.equal(featureListIncomplete(["Sketch 1", "Parts (45)", "1A01"]), true);
  assert.equal(featureListIncomplete(["Sketch 1", "Extrude 1"]), false, "no parts folder: nothing to compare");
  assert.equal(featureListIncomplete(["Parts (0)"]), true, "read before the studio regenerated");
  assert.equal(featureListIncomplete(["Sketch 1", "Parts (1)", "Plate", "Extrude 9", "Extrude 10", "Sketch 11", "Fillet 12"]), true,
    "feature rows after the parts folder");
  assert.equal(featureListIncomplete(["Sketch 1", "Parts (4)", "Tube", "Plate", "Spacer"]), false, "a repeated part name reads once");
});

test("markOffRobot leaves out a child hidden inside a visible subassembly, with its subtree", () => {
  const row = (item, name, depth) => ({ item, name, depth, qty: 1, isAssembly: false });
  const rows = [row("1", "SHT0000", 0), row("1.1", "SHT1000 Shooter", 1), row("1.1.1", "Kraken X44", 2), row("1.2", "DTN4481", 1),
    row("1.2.1", "Limelight 4 Camera", 2), row("2", "SHT1100", 0), row("2.1", "DTN4481", 1)];
  const out = markOffRobot(rows, [{ name: "SHT0000 <1>" }, { name: "SHT1100 <1>" }], {
    nested: [{ parent: "SHT0000 <1>", name: "DTN4481 <1>", hidden: true }, { parent: "SHT0000 <1>", name: "SHT1000 Shooter <1>" }] });
  assert.deepEqual(out.filter((r) => r.offRobot).map((r) => r.item), ["1.2", "1.2.1"]);
  assert.deepEqual(markOffRobot(rows, [], { useHidden: false, nested: [{ parent: "SHT0000 <1>", name: "DTN4481 <1>", hidden: true }] })
    .filter((r) => r.offRobot), [], "only with --hidden-off-robot");
});

test("markOffRobot takes excluded BOM paths for parts inside visible subassemblies (469 answers, 2026-12-12)", () => {
  const row = (item, name, depth) => ({ item, name, depth, qty: 1, isAssembly: false });
  const rows = [row("1", "SHT0000", 0), row("1.1", "SHT1000 Shooter", 1), row("1.1.1", "Kraken X44", 2), row("1.2", "SHT2000 Turret", 1),
    row("1.2.1", "DTN4004", 2), row("1.2.1.1", "Limelight 4 Camera", 3), row("1.2.2", "DTN4002", 2), row("2", "INT0000", 0), row("2.1", "INT3000", 1)];
  const out = markOffRobot(rows, [], { useHidden: false, excluded: ["INT0000", "SHT0000 › SHT1000 Shooter", "SHT0000 › SHT2000 Turret › DTN4004"] });
  assert.deepEqual(out.filter((r) => r.offRobot).map((r) => r.item), ["1.1", "1.1.1", "1.2.1", "1.2.1.1", "2", "2.1"]);
  assert.deepEqual(excludedInstances({ instances: { A: "as-built", B: "superseded", "C › D": "excluded", E: "duplicate" } }), ["B", "C › D", "E"]);
});

test("isTabFolder: a folder tab, not an element or the import folder (3005-2025, 5460-2025)", () => {
  assert.equal(isTabFolder({ name: "TOWER", eid: "Jc3UmZVKpeKjpVa+", type: "other" }), true);
  assert.equal(isTabFolder({ name: "CAD Imports", eid: "CADImportBlobs", type: "other" }), false);
  assert.equal(isTabFolder({ name: "2G: Tower Drag Chain", eid: "c5e8a8284a25268b21c2e81e", type: "partstudio" }), false);
});
