import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  withPieces, withGroup, materialFamily, stockOf, processOf, cotsOrigin, hardwareSummary, numberingScheme,
  duplicateAssemblies, ecadBoards, parseMass, featureMapCandidates, featureMapRequest, colorName, electricsInventory, sameMotorSets, massSummary, appearanceSummary, featureUsage, matchPartsToFeatures, caveats, deriveStudy, deriveSources,
} from "./lib/study_insights.mjs";

const row = (item, extra = {}) => {
  const clean = item.replace(/[^\d.]/g, "");
  return { item: clean, depth: (clean.match(/\./g) || []).length, isAssembly: false, qty: 1, partNumber: "", description: "",
    name: "", vendor: "", material: "", ...extra };
};

test("withPieces multiplies quantities down the tree (a structured BOM counts per parent)", () => {
  const rows = withPieces([row("1", { isAssembly: true, qty: 2, name: "MAXSwerve" }), row("1.1", { qty: 1, name: "NEO" }),
    row("1.2", { isAssembly: true, qty: 3, name: "Wheel set" }), row("1.2.1", { qty: 4, name: "Bolt" }), row("2", { qty: 5, name: "Plate" })]);
  assert.deepEqual(rows.map((r) => r.pieces), [2, 2, 6, 24, 5]);
  assert.deepEqual(withGroup(rows).map((r) => r.group), ["MAXSwerve", "MAXSwerve", "MAXSwerve", "MAXSwerve", "Plate"]);
  // 359 (2026) wraps the robot in one assembly, "Main": its subassemblies are the groups.
  const wrapped = withGroup([row("1", { isAssembly: true, name: "Main" }), row("1.1", { isAssembly: true, name: "Drivebase Assembly" }),
    row("1.1.1", { name: "Kraken X60" }), row("1.2", { isAssembly: true, name: "Turret Assembly" }), row("1.2.1", { name: "Ring" }),
    row("1.3", { name: "Loose plate" })]);
  assert.deepEqual(wrapped.map((r) => r.group), ["Main", "Drivebase Assembly", "Drivebase Assembly", "Turret Assembly", "Turret Assembly", "Main"]);
});

test("materialFamily groups the spellings teams use (469, 3005, 4946 BOMs)", () => {
  const fam = (m) => materialFamily(m)?.family ?? null;
  for (const m of ["Aluminum - 6061", "6061-T6", "6061-T6 Aluminum"]) assert.equal(fam(m), "6061 aluminium");
  for (const m of ["Aluminum - 7075", "7075 Aluminum", "Aluminum 7075"]) assert.equal(fam(m), "7075 aluminium");
  assert.equal(fam("Aluminum"), "aluminium (alloy not given)");
  // 316 (2026) set a bumper backing to Onshape's "Aluminum - 2024": an alloy, not a spelling of plain aluminium.
  assert.equal(fam("Aluminum - 2024"), "2024 aluminium");
  assert.equal(fam("Aluminum - 6063"), "6063 aluminium");
  // 1987 (2026): drivetrain tube set to Onshape's "Aluminum - 1060", bumper boards to "Walnut, Black".
  assert.equal(fam("Aluminum - 1060"), "1060 aluminium");
  assert.equal(fam("Walnut, Black"), "wood");
  assert.equal(fam("Pine"), "wood");
  assert.equal(fam("1018 Steel"), "steel");
  // 2910 (2026): a carbon-fibre foam-core panel is carbon fibre, not foam; 316's printed "Carbon Fiber Nylon" is filled nylon.
  assert.equal(fam("CF Foam Sandwhich Board"), "carbon fibre");
  assert.equal(fam("Carbon Fiber Nylon"), "filled nylon");
  assert.equal(fam("WCP Bumper Foam"), "foam");
  assert.equal(fam("Pool Noodle"), "foam", "359 (2026) names its bumper noodles' material");
  // 9470 (2026): bumper foam set to "crosslinked hdpe foam" is foam (soft goods), not HDPE plate.
  assert.equal(fam("crosslinked hdpe foam"), "foam");
  assert.equal(processOf({ name: "9470-2026-DRI-FOAM", material: "crosslinked hdpe foam", source: "team" }), "soft goods");
  assert.equal(fam("HDPE (High-Density Polyethylene)"), "polyethylene (HDPE/UHMW)");
  // 359 (2026): polycarbonate roller tubes named by length; birch bumper plywood.
  assert.equal(processOf({ name: "Deadaxle Tube_24.75_in", material: "Polycarbonate" }), "cut tube");
  assert.notEqual(processOf({ name: "Tube Plug", material: "Aluminum - 6061" }), "cut tube");
  assert.equal(processOf({ name: "bumperwood front-sides", material: "Birch" }), "router-cut plate");
  assert.equal(fam("3D Printed PLA"), "PLA");
  assert.equal(fam("3D Printed PETG"), "PETG");
  assert.equal(fam("3D Printed"), "printed (plastic not given)");
  assert.equal(materialFamily("Onyx").printed, true);
  assert.equal(fam("Glass-filled nylon (35%)"), "filled nylon");
  assert.equal(fam("Acetal (Delrin)"), "acetal (Delrin)");
  assert.equal(fam("HDPE (High-Density Polyethylene)"), "polyethylene (HDPE/UHMW)");
  assert.equal(fam("Carbon fiber epoxy (61%)"), "carbon fibre");
  assert.equal(fam("300 Series Stainless Steel"), "stainless steel (300 series)");
  assert.equal(fam("Stainless Steel 304"), "stainless steel (300 series)");
  assert.equal(fam("400 Series Stainless Steel"), "stainless steel (400 series)");
  assert.equal(fam("Stainless Steel"), "stainless steel");
  assert.equal(fam("Hardened Alloy Steel"), "steel");
  assert.equal(fam("Foam Factory XPE"), "foam");
  assert.equal(fam("Viton Rubber"), "Viton");
  assert.equal(fam("Neoprene"), "neoprene");
  assert.equal(fam("Balsa"), "wood");
  for (const m of ["SDS MK5 Components", "Timing Belt", "Roborio", "thunderhex flanged"]) assert.equal(fam(m), "not a material");
  for (const m of ["", "N/A", "- None -"]) assert.equal(materialFamily(m), null);
});

test("stockOf reads tube and plate stock from names (469 Roller Floor, 3005 climber, WCP tube)", () => {
  assert.deepEqual(stockOf({ name: 'Tube 1"x1"x23"' }), { kind: "box tube", size: "1x1", length: 23 });
  // 2910 (2026) gives stock as OD, ID and length in Description: a thin wall is tube, a thick one a turned spacer.
  assert.deepEqual(stockOf({ name: "32-01-05", description: '4"OD 3.875" ID (23"L)' }), { kind: "round tube", od: 4, id: 3.875, length: 23 });
  assert.deepEqual(stockOf({ name: "32-01-11", description: '0.375"OD 0.196"ID (0.625"L)' }), { kind: "spacer", od: 0.375, id: 0.196, length: 0.625 });
  assert.deepEqual(stockOf({ name: "32-01-12", description: '3/8" Round Stock (26"L)' }), { kind: "rod", diameter: 0.375, length: 26 });
  assert.deepEqual(stockOf({ name: 'Tube 2"x1"x11.688"' }), { kind: "box tube", size: "2x1", length: 11.688 });
  assert.deepEqual(stockOf({ name: "7A02: 1.5x1.5 Tube" }), { kind: "box tube", size: "1.5x1.5" });
  assert.deepEqual(stockOf({ name: '2" x 1" x 0.0625" Aluminum Box Tube (3" L, Full' }), { kind: "box tube", size: "2x1", wall: 0.0625, length: 3 });
  assert.deepEqual(stockOf({ name: '12.625" 1" od tube' }), { kind: "round tube", od: 1 });
  assert.deepEqual(stockOf({ name: "cross tube left" }), { kind: "tube" });
  assert.deepEqual(stockOf({ name: '1/8" plate' }), { kind: "plate", thickness: 0.125 });
  // 9470 (2026) codes material and thickness into names: ALU25 is 1/4" aluminium, POLY125 1/8" polycarbonate.
  assert.deepEqual(stockOf({ name: "9470-2026-SHO-ALU25-MAIN" }), { kind: "plate", thickness: 0.25 });
  assert.deepEqual(stockOf({ name: "9470-2026-DCMP-INT-SRPP25-MAINPLATE" }), { kind: "plate", thickness: 0.25 });
  assert.deepEqual(stockOf({ name: "9470-2026-SHO-POLY125-HOODROLLER" }), { kind: "round tube", wall: 0.125 });
  assert.equal(stockOf({ name: "9470-2026-SHO-PETGHF-HOODHUB" }), null);
  assert.deepEqual(stockOf({ name: "9470-2026-DCMP-INT-ALU25-ROLLERMOUNTINGPLATE" }), { kind: "plate", thickness: 0.25 });
  // 1706 (2026): "C-RB-20-101_PLATE_INTAKE" is plate number 101, not 101" thick.
  assert.deepEqual(stockOf({ name: "C-RB-20-101_PLATE_INTAKE" }), { kind: "plate" });
  assert.deepEqual(stockOf({ name: "C-RB-20-106_PLATE_GEARBOX" }), { kind: "plate" });
  assert.deepEqual(stockOf({ name: "Left Side Primary Plate" }), { kind: "plate" });
  assert.equal(stockOf({ name: "Spacer A" }), null);
});

test("processOf guesses how a team part is made", () => {
  const p = (name, material) => processOf({ name, material });
  assert.equal(p("RLF0010", "PETG"), "printed");
  assert.equal(p('0.196" ID Custom Spacer', "3D Printed"), "printed");
  assert.equal(p("7A04: Hook side plate", "Aluminum - 5052"), "bent sheet");
  assert.equal(p('Tube 1"x1"x23"', "Aluminum - 6061"), "cut tube");
  assert.equal(p("Custom hex shaft", "Aluminum - 7075"), "turned");
  assert.equal(p('3/8" ThunderHex (1.875 in)', "7075 Aluminum"), "turned", "1987 cuts its hex stock to length");
  const pd = (description, material) => processOf({ name: "32-01-05", description, material });
  assert.equal(pd('4"OD 3.875" ID (23"L)', "Aluminum - 6061"), "cut tube");
  assert.equal(pd('0.375"OD 0.196"ID (0.625"L)', "Aluminum - 6061"), "turned");
  assert.equal(pd('3/8" Round Rod (24.5"L)', "Aluminum - 6061"), "turned");
  assert.equal(p("Intake inner plates", "Aluminum - 6061"), "router-cut plate");
  assert.equal(p("Roller floor plate", "Polycarbonate"), "router-cut plate");
  assert.equal(p("Bumper backing", "Birch"), "router-cut plate");
  assert.equal(p("Mystery", ""), "unknown");
});

test("cotsOrigin tells vendor numbers, McMaster, Standard Content, generated and STEP imports apart", () => {
  assert.equal(cotsOrigin({ partNumber: "WCP-0914", name: '1/2" Rounded Hex (0.963" L, 13.75mm OD)' }), "vendor-number");
  assert.equal(cotsOrigin({ name: "REV-11-1956" }), "vendor-number");
  assert.notEqual(cotsOrigin({ name: "21-01-04" }), "vendor-step", "2910's part numbers are not file names");
  assert.equal(cotsOrigin({ name: "3in MAXSwerve Module (REV-21-3005)", partNumber: "REV-21-3005" }), "vendor-number");
  assert.equal(cotsOrigin({ partNumber: "90631A411", name: "#10-32 Nylon-Insert Locknut" }), "mcmaster");
  assert.equal(cotsOrigin({ name: "6138K24_Stainless Steel Ball Bearing" }), "mcmaster");
  assert.equal(cotsOrigin({ name: "Socket button head cap screw #10-32 x 1.25" }), "onshape-standard");
  assert.equal(cotsOrigin({ name: "Hex head screw grade A & B M3x0.50 x 8" }), "onshape-standard");
  assert.equal(cotsOrigin({ name: "45T 5M 9mm Wide Belt" }), "generated");
  assert.equal(cotsOrigin({ name: "60T GT2 Belt" }), "generated");
  assert.equal(cotsOrigin({ name: "Chain with 115 links" }), "generated");
  assert.equal(cotsOrigin({ name: "s18v20x-step-up-step-down-voltage-regulator" }), "vendor-step");
  assert.equal(cotsOrigin({ name: "Limelight 4 Camera", partNumber: "N/A" }), "other");
});

test("ecadBoards finds exported PCBs so their layer bodies don't count as parts (4946 new_MPM)", () => {
  const rows = [row("1", { isAssembly: true, name: "Drivetrain" }), row("1.1", { isAssembly: true, name: "new_MPM 1" }),
    ...Array.from({ length: 10 }, (_, i) => row(`1.1.${i + 1}`, { name: i % 2 ? "new_MPM_silkscreen" : "3-4" })),
    row("1.2", { name: "Bellypan" })];
  assert.deepEqual([...ecadBoards(rows)], ["1.1"]);
  const d = deriveStudy({ bom: rows.map((r) => ({ ...r, source: "team" })) });
  assert.equal(d.bom.filter((r) => r.ecad).length, 10);
  assert.ok(!d.bom.at(-1).ecad);
});

test("hardwareSummary counts fasteners in pieces per subsystem", () => {
  const rows = withGroup(withPieces([row("1", { isAssembly: true, qty: 2, name: "Module" }),
    row("1.1", { qty: 4, name: "#10-32 x 1/2\" L BHCS (Steel, Black Oxide)" }), row("1.2", { qty: 2, name: "#10-32 Nylock Nut" }),
    row("1.3", { name: "Plate" }), row("2", { qty: 6, name: '3/16" Blind Rivet' })]));
  const h = hardwareSummary(rows);
  assert.deepEqual(h.total, { screws: 8, nuts: 4, rivets: 6 });
  assert.deepEqual(h.bySubsystem.Module, { screws: 8, nuts: 4 });
  assert.equal(h.partPieces, 20);
  assert.equal(h.share, 0.9);
});

test("numberingScheme finds 469- and 3005-style codes and generic names", () => {
  const rows = ["SHT1101A", "INT_MK2_1100-C", "RLF0201", "3A35: Pivot Sprocket", "7A04: Hook side plate", "Part 3", "Left Side Primary Plate"]
    .map((name) => ({ name, source: "team" }));
  const n = numberingScheme(rows);
  assert.equal(n.patterns[0].count, 3);
  assert.equal(n.patterns[1].count, 2);
  assert.equal(n.generic, 1);
  assert.equal(n.coverage, 0.71);
  // 1987 (2026) numbers parts in the Part number column ("PRT-077"): the examples show the codes, not the names.
  const pn = numberingScheme([{ name: "arm plate", partNumber: "PRT-077", source: "team" }, { name: "Hopper", partNumber: "ASM-070", source: "team" }]);
  assert.deepEqual(pn.patterns[0].examples, ["PRT-077 (arm plate)", "ASM-070 (Hopper)"]);
  // 2910 (2026): "21-01-04" (subsystem, assembly, part) in the Name, "32-17 Hood Assembly" for assemblies.
  const digits = numberingScheme(["21-01-04", "32-10-1", "32-17 Hood Assembly", "Part 2", "Bumper Assembly"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(digits.patterns.map((p) => [p.pattern, p.count]), [["digit groups (21-01-04, 32-17 …)", 3], ["generic (Part 3, Part Studio 2)", 1]]);
  assert.equal(digits.coverage, 0.6);
  assert.equal(digits.generic, 1);
  // 1678 (2025): team, year, kind letter and number ("1678-25-P-0701" parts, "1678-2025-B-0101" assemblies).
  const team = numberingScheme(["1678-25-P-0701", "1678-2025-B-0101", "1678-25-P-124", "1678-25-1128", "Part 31"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(team.patterns.map((p) => [p.pattern, p.count]), [["team-year-kind-number (1678-25-P-0701)", 4], ["generic (Part 3, Part Studio 2)", 1]]);
  assert.equal(team.coverage, 0.8);
  // 9470 (2026): team, year, subsystem, then material and thickness ("9470-2026-SHO-ALU25-MAIN", "…-DCMP-INT-…").
  const mat = numberingScheme(["9470-2026-SHO-ALU25-MAIN", "9470-2026-DCMP-INT-SRPP25-MAINPLATE", "9470-2026-DRUMROLLER", "Part 1"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(mat.patterns.map((p) => [p.pattern, p.count]), [["team-year-subsystem-material (9470-2026-SHO-ALU25-MAIN)", 3], ["generic (Part 3, Part Studio 2)", 1]]);
  // 1706 (2026): robot, subsystem and number, with a revision letter in front ("A-RB-10-001-BACK", "RB-70-105").
  const rb = numberingScheme(["A-RB-10-001-BACK", "C-RB-20-101_PLATE_INTAKE", "RB-70-105", "RB-50-A-7.281-TT", "Part 37"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(rb.patterns.map((p) => [p.pattern, p.count]), [["robot-subsystem-number (1706: A-RB-10-001, RB-70-105)", 4], ["generic (Part 3, Part Studio 2)", 1]]);
  // A team code in the name wins over the stock SKU in Part number (1706: "A-RB-10-001-BACK" cut from "WCP-1428").
  const cut = numberingScheme([{ name: "A-RB-10-001-BACK", partNumber: "WCP-1428", source: "team" }]);
  assert.deepEqual(cut.patterns.map((p) => [p.pattern, p.count]), [["robot-subsystem-number (1706: A-RB-10-001, RB-70-105)", 1]]);
  // 6800 (2026): prefix, season, kind and number with a revision letter in Part number ("VR26P-2044E"), often on a "Part 1".
  const vr = numberingScheme([{ name: "Part 1", partNumber: "VR26P-2044E", source: "team" }, { name: "SB120 Mount", partNumber: "VR26P-1139B", source: "team" },
    { name: "VR26A-2000E Shooter", source: "team" }, { name: "Part 2", source: "team" }]);
  assert.deepEqual(vr.patterns.map((p) => [p.pattern, p.count]), [["prefix-season-kind-number-revision (6800: VR26P-2044E)", 3], ["generic (Part 3, Part Studio 2)", 1]]);
  // 5940 (2025): a kind letter and four digits, "P-0101" parts and "A-0100 Drivebase" assemblies.
  const letter = numberingScheme(["P-0101", "P-0140", "A-0100 Drivebase", "Rio Shroud"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(letter.patterns.map((p) => [p.pattern, p.count]), [["kind letter and number (P-0101, A-0100)", 3]]);
  // 5460 (2025): team, season, subsystem number, kind letter and number.
  const season = numberingScheme(["5460-FRC25-101-D20", "5460-FRC25-304-A02", "Part 1"].map((name) => ({ name, source: "team" })));
  assert.deepEqual(season.patterns.map((p) => [p.pattern, p.count]), [["team-season-subsystem-kind (5460-FRC25-101-D20)", 2], ["generic (Part 3, Part Studio 2)", 1]]);
});

test("duplicateAssemblies flags 469's repeated turret, the top-level intake gearbox and two indexer versions", () => {
  const rows = withGroup([
    row("1", { isAssembly: true, name: "SHT0000", source: "team" }),
    row("1.1", { isAssembly: true, name: "SHT2000 Turret", source: "team" }),
    row("1.2", { isAssembly: true, name: "SHT4000 Indexer", source: "team" }),
    row("2", { isAssembly: true, name: "SHT4000_V2", source: "team" }),
    row("2.1", { isAssembly: true, name: "SHT2000 Turret", source: "team" }),
    row("3", { isAssembly: true, name: "INT0000", source: "team" }),
    row("3.1", { isAssembly: true, name: "INT_1000", source: "team" }),
    row("3.2", { isAssembly: true, name: "Kraken X60 Powered by Talon FX", source: "cots" }),
    row("4", { isAssembly: true, name: "INT_1000", source: "team" }),
    row("4.1", { isAssembly: true, name: "Kraken X60 Powered by Talon FX", source: "cots" })]);
  const d = duplicateAssemblies(rows);
  assert.deepEqual(d.duplicates.map((x) => x.name).sort(), ["INT_1000", "SHT2000 Turret"]);
  assert.deepEqual(d.versions, [{ name: "SHT4000_V2", alsoShown: ["SHT4000 Indexer"] }]);
  // 2910 (2026): "Custom Spacer Stack" is a generator's generic name, in the shooter and the intake: not one design twice.
  const gen = withGroup([row("1", { isAssembly: true, name: "32 - R2 Shooter & Feeder", source: "team" }),
    row("1.1", { isAssembly: true, name: "Custom Spacer Stack", source: "team" }),
    row("2", { isAssembly: true, name: "42 - R2 Intake Assembly", source: "team" }),
    row("2.1", { isAssembly: true, name: "Custom Spacer Stack", source: "team" })]);
  assert.deepEqual(duplicateAssemblies(gen).duplicates, []);
});

test("parseMass, massSummary and appearanceSummary read the optional BOM columns", () => {
  assert.equal(parseMass("2 lb").toFixed(3), "0.907");
  assert.equal(parseMass("1,200 g"), 1.2);
  assert.equal(parseMass("N/A"), null);
  const rows = withGroup(withPieces([row("1", { isAssembly: true, qty: 2, name: "Module", mass: "5 lb" }),
    row("1.1", { qty: 2, name: "Plate", mass: "1 lb", material: "PLA", appearance: "Blue", source: "team" })]));
  assert.equal(massSummary(rows, ["Item"]), null);
  const m = massSummary(rows, ["Item", "Mass"]);
  assert.equal(m.totalLb, 4);
  assert.deepEqual(m.heaviestTeamParts, [{ name: "Plate", material: "PLA", lb: 1, group: "Module" }]);
  const withBattery = massSummary([row("1", { name: "Robot Battery", mass: "13 lb", source: "cots" }), row("2", { name: "Battery Bracket", mass: "1 lb", source: "team" }),
    row("3", { name: "Bumper backing", mass: "20 lb", source: "team", group: "Bumpers" }), row("4", { name: "Frame", mass: "100 lb", source: "team" })], ["Mass"]);
  assert.deepEqual([withBattery.totalLb, withBattery.batteryLb, withBattery.bumpersLb, withBattery.robotLb], [134, 13, 20, 101]);
  const block = massSummary([row("1", { name: "Block", mass: "12 lb", material: "Steel", source: "team" })], ["Mass"]);
  assert.deepEqual(caveats({ instances: [], bom: [], mass: block }).filter((c) => c.kind === "heavy team part").map((c) => c.where), ["Block"]);
  // 316 (2026): 29 lb of "Foamcore" and 9 lb of "Aluminum - 2024" are bumper parts (Drivetain Assembly › Bumpers),
  // already left out of the robot mass: the caveat says so instead of pointing at the drivetrain.
  const bump = massSummary(withGroup([row("1", { isAssembly: true, name: "Drivetain Assembly", source: "team" }),
    row("1.1", { isAssembly: true, name: "Bumpers", source: "team" }),
    row("1.1.1", { name: "Part 1", mass: "29 lb", material: "Foamcore", source: "team" })]), ["Mass"]);
  assert.deepEqual(bump.heaviestTeamParts, [{ name: "Part 1", material: "Foamcore", lb: 29, group: "Drivetain Assembly", bumper: true }]);
  const heavy = caveats({ instances: [], bom: [], mass: bump }).find((c) => c.kind === "heavy team part");
  assert.match(heavy.detail, /bumper part, left out of the robot mass/);
  assert.deepEqual(appearanceSummary(rows, ["Appearance"]), { PLA: { Blue: 4 } });
  assert.equal(colorName("rgb(77, 74, 67)"), "dark grey");
  assert.equal(colorName("rgb(207, 219, 229)"), "light grey");
  assert.equal(colorName("rgba(234, 234, 234, 0.33)"), "translucent light grey");
  assert.equal(colorName("rgb(0, 0, 255)"), "blue");
  assert.equal(colorName("rgb(246, 214, 129)"), "light orange");
  assert.equal(colorName("Default"), "Default");
});

test("featureUsage names catalogued libraries and counts built-ins (premade survey Show code)", () => {
  const code = readFileSync(new URL("../onshape/catalog/raw/premade-survey-showcode-2026-12-11.fs", import.meta.url), "utf8");
  const catalog = JSON.parse(readFileSync(new URL("../onshape/catalog/features.json", import.meta.url), "utf8"));
  const u = featureUsage(code, catalog.features ?? catalog);
  assert.ok(u.features.length >= 5);
  assert.equal(u.features[0].library, "Origin Cube");
  assert.ok(Object.keys(u.custom).length >= 3, JSON.stringify(u.custom));
  const builtin = featureUsage('features.F1 = function(id)\n{ annotation { "Feature Name" : "Extrude 1" }\n extrude(context, id + "F1", {}); };');
  assert.deepEqual(builtin.builtin, { extrude: 1 });
  assert.equal(builtin.features[0].library, null);
  // A Feature Studio in the same document: e<eid>::m<mv>::symbol (Test Robot, 2026-12-11).
  const own = featureUsage('features.F6 = function(id)\n{ e385d3899347ba9728f6708ff::m250e0ec3d5e0c798ca91a83f::drivetrainFrame(context, id + "F6", {}); };');
  assert.deepEqual(own.features[0], { fid: "F6", call: "drivetrainFrame", library: "drivetrainFrame", did: null,
    eid: "385d3899347ba9728f6708ff", sameDocument: true, nameTemplate: null });
  const d = deriveStudy({ tabs: [{ eid: "385d3899347ba9728f6708ff", name: "drivetrain" }],
    features: { Drivetrain: ["drivetrainFrame 1", "Parts (2)", "Front rail", "Back rail"] },
    code: [{ studio: "Drivetrain", doc: "main", usage: own }] });
  assert.deepEqual(d.code[0].usage.custom, { "drivetrainFrame (Feature Studio drivetrain)": 1 });
  assert.deepEqual(d.code[0].match.matched.map((m) => [m.part, m.feature, m.how]),
    [["Front rail", "drivetrainFrame 1", "only part-making feature"], ["Back rail", "drivetrainFrame 1", "only part-making feature"]]);
  // Templated names find their feature-list names, so tied features don't show up as unmatched.
  const tube = { features: [{ fid: "F1", call: "tubeConverter", library: "Tube Converter", did: "d", eid: "e", nameTemplate: "Tube Converter #n" },
    { fid: "F2", call: "extrude", library: null, nameTemplate: null }], builtin: { extrude: 1 }, custom: { "Tube Converter": 1 } };
  const m = matchPartsToFeatures(["Extrude 1", "Tube Converter 1", "Parts (2)", 'Tube 1"x1"x23"', "Plate"], tube);
  assert.deepEqual(m.matched.map((x) => x.feature), ["Tube Converter 1"]);
  assert.deepEqual(m.customUnmatched, []);
  assert.deepEqual(d.code[0].match.customUnmatched, []);
});

test("matchPartsToFeatures ties parts to features from names (469 Part Studios)", () => {
  const belts = matchPartsToFeatures(["Sketch 2", "45T 5M Belt - 224.25mm", "40T 5M Belt - 199.27mm", "Hex Shaft (WCP)", "Extrude 1",
    "Parts (3)", "45T 5M 9mm Wide Belt", "40T 5M 9mm Wide Belt", '1/2" Rounded Hex (3.563" L, 13.75mm OD)']);
  assert.deepEqual(belts.matched.map((m) => [m.part, m.feature]), [["45T 5M 9mm Wide Belt", "45T 5M Belt - 224.25mm"],
    ["40T 5M 9mm Wide Belt", "40T 5M Belt - 199.27mm"]]);
  assert.deepEqual(belts.customUnmatched, ["Hex Shaft (WCP)"]);
  const ribs = matchPartsToFeatures(["Sketch 5", "Extrude 6", "Part Lightening - 23 Ribs", "Parts (2)", "Part 1", "Part 2"]);
  assert.deepEqual(ribs.customUnmatched, [], "pocketing changes parts; the shots show which");
  const pulley = matchPartsToFeatures(["Sketch 1", "Single Pulley : ? Tooth Belt (HTD5 mm)", "Extrude 1", "3D-Print Insert", "Parts (2)",
    "23t pulley hex", '3D-Print Adapter (1/2" Hex Bore, VEX/WCP Profile)'],
  { features: [{ fid: "F1", call: "singlePulley", library: "Belt & Pulley Gen", did: "d", eid: "e", nameTemplate: "Single Pulley : #teeth Tooth Belt (#belt)" },
    { fid: "F2", call: "extrude", library: null }], builtin: { extrude: 1 }, custom: { "Belt & Pulley Gen": 1 } });
  assert.deepEqual(pulley.matched.map((m) => [m.part, m.how]), [['3D-Print Adapter (1/2" Hex Bore, VEX/WCP Profile)', "name signature"], ["23t pulley hex", "shared word"]]);
  assert.deepEqual(pulley.customUnmatched, []);
  const channel = matchPartsToFeatures(["Sketch 5", "Make Channel 1", "Parts (2)", "Part 1", "Part 2"]);
  assert.deepEqual(channel.customUnmatched, ["Make Channel 1"]);
  const one = matchPartsToFeatures(["Extrude 1", "Part Lightening - 4 Ribs", "Parts (1)", "Plate"]);
  assert.deepEqual(one.customUnmatched, [], "with one part every feature applies to it");
  const tubes = matchPartsToFeatures(["RLF0201", "Tube Converter 1", "Parts (2)", "RLF0201", 'Tube 1"x1"x23"']);
  assert.deepEqual(tubes.matched.map((m) => m.how), ["same name", "name signature"]);
});

test("caveats list what a study must answer: duplicates, loose parts, errors, materials, unread documents", () => {
  const study = deriveStudy({
    instances: [{ name: "SHT0000 <1>" }, { name: "Part 3 <2>" }, { name: "CLM1010 <1>" }, { name: "Faaaa <1>", error: true },
      { name: "Old intake <1>" }, { name: "CLM0000 <1>", suppressed: true }],
    bom: [row("1", { isAssembly: true, name: "SHT0000", source: "team" }), row("1.1", { name: "Plate", source: "team", material: "6061-T6" }),
      row("1.2", { name: '4" Brass Flywheel (1/2" Triangle Bore)', source: "team", material: "Brass" }),
      row("2", { name: "Part 3", source: "team" }), row("3", { name: "CLM1010", source: "team", material: "Aluminum - 6061" })],
    bomHeader: ["Item", "Name", "Material"], errors: ["isolate Faaaa <1> has error: Failed to resolve instance."],
    linkedDocs: [{ instance: "SHT0000 <1>", accessible: false, reason: "link share" }],
  });
  study.sourcing = { materialColumn: true, teamPartsWithoutMaterial: 1, materialSpellings: { "6061 aluminium": ["6061-T6", "Aluminum - 6061"] } };
  const kinds = caveats(study).map((c) => `${c.kind}: ${c.where}`);
  for (const k of ["loose part at top level: CLM1010 <1>", "generic name: Part 3 <2>", "CAD error: Faaaa <1>", "broken instance: isolate Faaaa <1> has error",
    "name suggests unused: Old intake <1>", "suppressed instances: CLM0000 <1>", "team parts without material: BOM",
    "material spelled several ways: 6061 aluminium", "team part with a vendor-style name: BOM", "linked document not readable: SHT0000 <1>"]) {
    assert.ok(kinds.includes(k), `missing ${k} in ${JSON.stringify(kinds)}`);
  }
  assert.match(caveats(study).find((c) => c.where === "Part 3 <2>").detail, /a part placed straight/);
  // 1987 (2026): four "Simplified Swerve X2" bodies stand in for the modules, so their 8 motors are not in the BOM.
  const simple = deriveStudy({ instances: [{ name: "Drive Train Assembly <1>" }],
    bom: [row("1", { isAssembly: true, name: "Drive Train Assembly", source: "team" }),
      row("1.1", { name: "Simplified Swerve X2", qty: 4, material: "X2 Module" })],
    bomHeader: ["Item", "Name", "Material"] });
  const split = deriveStudy({ ...simple, bom: [...simple.bom, ...Array.from({ length: 20 }, (_, i) => row(`1.${9 + i}`, { name: "REV-21-2120", source: "cots" }))] });
  assert.equal(caveats(split).find((c) => c.kind === "one model on many rows")?.where, "Drive Train Assembly › REV-21-2120");
  // 1678 (2025): two gearboxes in one group, each splitting "REV-21-2101" into 22 rows, gave the same caveat twice.
  const twice = deriveStudy({ ...simple, bom: [...simple.bom, row("1.5", { isAssembly: true, name: "MAX Planetary", source: "cots" }),
    ...Array.from({ length: 20 }, (_, i) => row(`1.5.${i + 1}`, { name: "REV-21-2101", source: "cots" })),
    row("1.6", { isAssembly: true, name: "MAX Planetary", source: "cots" }),
    ...Array.from({ length: 20 }, (_, i) => row(`1.6.${i + 1}`, { name: "REV-21-2101", source: "cots" }))] });
  assert.equal(caveats(twice).filter((c) => c.kind === "one model on many rows").length, 1);
  simple.bom.push(row("1.3", { name: "Fuel", source: "team" }));
  assert.equal(caveats(deriveStudy(simple)).find((c) => c.kind === "game piece in the BOM")?.where, "Drive Train Assembly › Fuel");
  simple.bom.pop();
  const sc = caveats(simple).find((c) => c.kind === "simplified COTS model");
  assert.equal(sc?.where, "Simplified Swerve X2");
  assert.match(sc.detail, /4 pieces/);
  simple.bom.push(row("1.2", { name: "Simplified MPM" }));
  assert.deepEqual(caveats(simple).filter((c) => c.kind === "simplified COTS model").map((c) => c.where), ["Simplified Swerve X2"]);
  // 5940 (2025): "Simplified Swerve X2i" is an assembly that still holds its Kraken X60s: nothing is missing.
  const withMotors = deriveStudy({ instances: [{ name: "A-0100 Drivebase <1>" }],
    bom: [row("1", { isAssembly: true, name: "A-0100 Drivebase", source: "team" }),
      row("1.1", { isAssembly: true, qty: 4, name: "Simplified Swerve X2i", source: "cots" }),
      row("1.1.1", { name: "Simplified Swerve X2i", source: "cots" }),
      row("1.1.2", { qty: 2, name: "Kraken X60 powered by Talon FX (WCP-0940)", source: "cots" })],
    bomHeader: ["Item", "Name", "Material"] });
  assert.deepEqual(caveats(withMotors).filter((c) => c.kind === "simplified COTS model"), []);
  // 316 (2026): its shooter is a subassembly left as "Assembly 1", not a loose part.
  const sub = deriveStudy({ instances: [{ name: "Assembly 1 <1>" }],
    bom: [row("1", { isAssembly: true, name: "Assembly 1", source: "team" }), row("1.1", { name: "Plate", source: "team", material: "6061" })],
    bomHeader: ["Item", "Name", "Material"] });
  const generic = caveats(sub).find((c) => c.kind === "generic name");
  assert.equal(generic.where, "Assembly 1 <1>");
  assert.match(generic.detail, /a subassembly with a generic name/);
  // 9470 (2026): names code the print material ("…-PETGHF-…", "…-PA6CF-…") while the Material column says PLA.
  const coded = deriveStudy({ instances: [{ name: "9470-2026-DTASSEM <1>" }],
    bom: [row("1", { isAssembly: true, name: "9470-2026-DTASSEM", source: "team" }),
      row("1.1", { name: "9470-2026-DRI-PETGHF-BATTERYMOUNTSPACER", source: "team", material: "3D Printed PLA" }),
      row("1.2", { name: "9470-2026-HOP-PA6CF-24tROLLERHUB", source: "team", material: "3D Printed PLA" }),
      row("1.3", { name: "9470-2026-SHO-PETGHF-HOODHUB", source: "team", material: "PETG" }),
      row("1.4", { name: "9470-2026-SHO-ALU25-MAIN", source: "team", material: "Aluminum - 6061" }),
      row("1.5", { name: "9470-2026-SHO-POLY125-RAMP", source: "team", material: "Polycarbonate" })],
    bomHeader: ["Item", "Name", "Material"] });
  const clash = caveats(coded).filter((c) => c.kind === "material in the name differs");
  assert.equal(clash.length, 1);
  assert.equal(clash[0].where, "BOM");
  assert.match(clash[0].detail, /^2 team parts/);
  assert.match(clash[0].detail, /PETGHF.*3D Printed PLA/);
  // 1706 (2026): block stand-ins for swerve modules ("Block Thrifty Swerve Narrow A") hold no motors; and a BOM template
  // with no Quantity column counts every row as one piece.
  const blocks = deriveStudy({ instances: [{ name: "A-RB-10-CHASSIS <1>" }],
    bom: [row("1", { isAssembly: true, name: "A-RB-10-CHASSIS", source: "team" }),
      row("1.1", { name: "Block Thrifty Swerve Narrow A", source: "cots" }), row("1.2", { name: "Block Thrifty Swerve Narrow B", source: "cots" })],
    bomHeader: ["Item", "Name", "Material", "Part number", "Mass", "Appearance"] });
  assert.deepEqual(caveats(blocks).filter((c) => c.kind === "simplified COTS model").map((c) => c.where),
    ["Block Thrifty Swerve Narrow A", "Block Thrifty Swerve Narrow B"]);
  assert.match(caveats(blocks).find((c) => c.kind === "no Quantity column")?.detail ?? "", /one piece/);
  // 3005-2025-block: "BLOCK CAD - DRIVETRAIN" is the team's block-CAD body, not a COTS stand-in.
  const blockCad = deriveStudy({ ...blocks, bom: [blocks.bom[0], row("1.1", { name: "BLOCK CAD - DRIVETRAIN", source: "team" })] });
  assert.deepEqual(caveats(blockCad).filter((c) => c.kind === "simplified COTS model"), []);
  assert.equal(caveats({ ...blocks, bomHeader: ["Item", "Quantity", "Name"] }).find((c) => c.kind === "no Quantity column"), undefined);
});

test("caveats skip off-robot instances and tell pinned versions from stale contents", () => {
  const pinned = "Versioned assembly from other document with newer version";
  const study = deriveStudy({
    instances: [{ name: "SHT0000 <1>", badges: [pinned, "Subassembly contains mate error"] },
      { name: "DTN3647 <1>", badges: ["Instances in assembly have newer versions"] },
      { name: "CLM1010 <1>", badges: ["Versioned part from other document with newer version", "Has degrees of freedom"] },
      { name: "What <1>", hidden: true, badges: [pinned, "Subassembly contains error"] }],
    bom: [row("1", { isAssembly: true, name: "SHT0000", source: "team" }), row("1.1", { name: "Plate", source: "team", material: "6061" }),
      row("2", { isAssembly: true, name: "DTN3647", source: "team" }), row("3", { name: "CLM1010", source: "team", material: "6061", offRobot: true })],
    bomHeader: ["Item", "Name", "Material"],
  });
  // 2910 (2026) hides the Origin Cube in every subassembly: a layout reference the BOM leaves out, not a robot part.
  study.nestedInstances = [{ parent: "SHT0000 <1>", name: "What <1>", rigid: true }, { parent: "SHT0000 <1>", name: "Bracket <2>", hidden: true },
    { parent: "SHT0000 <1>", name: "Origin Cube <1>", hidden: true }];
  const nestedKinds = caveats(study).filter((c) => /inside/.test(c.kind)).map((c) => `${c.kind}: ${c.where}`);
  assert.deepEqual(nestedKinds, ["hidden inside a subassembly: SHT0000 › Bracket <2>", "hidden at top level, shown inside: SHT0000 › What <1>"]);
  study.linkedDocs = [{ instance: "4: Pivot <1>", accessible: true, title: "4: Pivot", partStudios: ["4A: Superstructure", "OLD - 4D: Camera Mount"] }];
  const found = caveats(study);
  assert.equal(found.find((c) => c.kind === "Part Studios named as old")?.where, "4: Pivot › OLD - 4D: Camera Mount");
  const stale = found.find((c) => c.kind === "newer version available");
  assert.equal(stale.where, "pinned to an older version: SHT0000 <1>; containing older-version instances: DTN3647 <1>");
  assert.deepEqual(found.filter((c) => c.kind === "CAD error").map((c) => c.where), ["SHT0000 <1>"]);
  assert.ok(!found.some((c) => c.where.includes("CLM1010")), "an excluded instance raises nothing");
});

test("featureMapCandidates and featureMapRequest prepare the capped API fallback; apiMap ties the parts", () => {
  const usage = { features: [{ fid: "Fa", call: "makeChannel", library: "Channel Maker", did: "d", eid: "e", nameTemplate: "Channel #size" },
    { fid: "Fb", call: "extrude", library: null }], builtin: { extrude: 1 }, custom: { "Channel Maker": 1 } };
  const study = { url: "https://cad.onshape.com/documents/" + "1".repeat(24) + "/v/" + "2".repeat(24) + "/e/" + "3".repeat(24),
    features: { "Deflector Plate": ["Extrude 1", "Channel 2x1", "Parts (2)", "Part 1", "Part 2"] },
    code: [{ studio: "Deflector Plate", doc: "main", eid: "4".repeat(24), usage }] };
  const d = deriveStudy(study);
  assert.deepEqual(d.code[0].match.customUnmatched, ["Channel 2x1"]);
  const [cand] = featureMapCandidates(d);
  const req = featureMapRequest(d, cand);
  assert.deepEqual(req.path_params, { did: "1".repeat(24), wvm: "v", wvmid: "2".repeat(24), eid: "4".repeat(24) });
  assert.match(req.body.script, /\["Fa"\]/);
  const mapped = deriveStudy({ ...study, code: [{ ...study.code[0], apiMap: { Fa: ["Part 1"] } }] });
  assert.deepEqual(mapped.code[0].match.customUnmatched, []);
  assert.deepEqual(mapped.code[0].match.matched.at(-1), { part: "Part 1", feature: "Channel 2x1", library: "Channel", how: "API" });
  assert.equal(featureMapCandidates(mapped).length, 0);
});

test("electricsInventory counts motors and cameras once each, per group (469, 3005, 4946 BOM rows)", () => {
  const rows = withGroup(withPieces([
    row("1", { isAssembly: true, name: "Drivetrain" }),
    row("1.1", { isAssembly: true, name: "Kraken X44 Brushless Motor" }), row("1.1.1", { name: "Kraken X44 Brushless Motor" }),
    row("1.2", { name: "Kraken X60 Back Cap (WCP)" }), row("1.3", { name: "Limelight 4 Camera", qty: 2 }),
    row("1.4", { name: "Limelight mount", qty: 2 }),
    // 2910 (2026): a numbered part whose words are in Description is a mount, not a camera.
    row("1.5", { name: "32-01-38", description: "Limelight Mount" }), row("1.6", { name: "32-16-02", description: "Limelight Cover" }),
    row("2", { isAssembly: true, name: "Launcher", qty: 1 }),
    row("2.1", { isAssembly: true, name: "Neo Vortex and Spark Flex (REV-21-1652 & REV-11-2159)", qty: 2 }),
    row("2.1.1", { name: "NEO Vortex Brushless Motor (REV-21-1652)" }), row("2.1.2", { name: "SPARK Flex Motor Controller (REV-11-2159)" }),
    row("2.2", { name: "20DP NEO Pinion Gear - 11 Tooth (REV-21-1999)" }), row("2.3", { name: "ArduCam UC-844" }),
    row("3", { name: "Limelight 3G Camera", offRobot: true }),
  ]));
  const e = electricsInventory(rows);
  assert.deepEqual(e.motors, { "Kraken X44": 1, "NEO Vortex": 2 });
  assert.deepEqual(e.cameras, { "Limelight 4": 2, Arducam: 1 });
  assert.deepEqual(e.byGroup, { Drivetrain: { motors: 1, cameras: 2 }, Launcher: { motors: 2, cameras: 1 } });
  const kinds = caveats({ instances: [], bom: rows, electrics: e }).map((c) => [c.kind, c.where, c.ask]);
  assert.deepEqual(kinds.find((k) => k[0] === "cameras in the CAD"), ["cameras in the CAD", "Drivetrain 2, Launcher 1", "Did all 3 cameras run at competition?"]);
});

test("sameMotorSets finds two versions of a mechanism by their motors (469 shooter and intake)", () => {
  const rows = [
    row("1", { isAssembly: true, name: "SHT0000" }), row("1.1", { isAssembly: true, name: "SHT1000 Shooter" }),
    row("1.1.1", { name: "Kraken X44 Powered by TalonFX (WCP-0941)", qty: 5 }), row("1.2", { isAssembly: true, name: "SHT2000 Turret" }),
    row("1.2.1", { name: "Kraken X60 Brushless Motor" }),
    row("2", { isAssembly: true, name: "SHT1100" }), row("2.1", { name: "Kraken X44 Powered by TalonFX (WCP-0941)", qty: 5 }),
    row("3", { isAssembly: true, name: "Drivetrain" }), row("3.1", { isAssembly: true, name: "SDS MK5n", qty: 4 }),
    row("3.1.1", { name: "Kraken X60 Brushless Motor" }), row("3.1.2", { name: "Kraken X44 Brushless Motor" }),
    row("4", { isAssembly: true, name: "Old SDS", offRobot: true }), row("4.1", { name: "Kraken X44 Brushless Motor", qty: 5, offRobot: true }),
  ];
  assert.deepEqual(sameMotorSets(rows), [{ motors: "5 Kraken X44", a: "SHT0000 › SHT1000 Shooter", b: "SHT1100" }]);
  const two = (a, b) => [row("1", { isAssembly: true, name: a }), row("1.1", { name: "Kraken X60 Brushless Motor", qty: 2 }),
    row("2", { isAssembly: true, name: b }), row("2.1", { name: "Kraken X60 Brushless Motor", qty: 2 })];
  assert.equal(sameMotorSets(two("INT0000", "INT_1000")).length, 1, "two motors and a shared code");
  assert.equal(sameMotorSets(two("Intake v3", "GAv3")).length, 0, "two motors by chance (4946)");
  // 1987 (2026): the drivetrain (its rotor hopper) and the intake hold 3 Kraken X60 each: different mechanisms by name.
  const three = (a, b) => [row("1", { isAssembly: true, name: a }), row("1.1", { name: "Kraken X60 Brushless Motor", qty: 3 }),
    row("2", { isAssembly: true, name: b }), row("2.1", { name: "Kraken X60 Brushless Motor", qty: 3 })];
  assert.equal(sameMotorSets(three("Drive Train Assembly", "V5 intake")).length, 0, "named for different mechanisms");
  assert.equal(sameMotorSets(three("V3 shooter", "Shooter MK2")).length, 1, "both shooters");
  assert.equal(sameMotorSets(three("SHT1000", "V5 intake")).length, 1, "a code alone says nothing about the mechanism");
});

test("featureUsage names an uncatalogued Feature Studio by its commonest descriptive name (3005 Surface Text)", () => {
  const did = "4285e3" + "0".repeat(18), eid = "41b873" + "0".repeat(18), did2 = "95c004" + "0".repeat(18);
  const call = (fid, name, sym = "surfaceText", d = did, e = eid) =>
    `  features.${fid} = function(id)\n  {\n    d${d}::v${"1".repeat(24)}::e${e}::m${"2".repeat(24)}::${sym}(context, id + "${fid}", { "Feature Name" : "${name}" });\n  };\n`;
  const code = call("F1", "Surface Text 1") + call("F2", "Surface Text 2") + call("F3", "3A09") +
    call("F4", "#_name", "myFeature", did2, "8db1f4" + "0".repeat(18)) + call("F5", "#_name", "myFeature", did2, "a2c7ce" + "0".repeat(18));
  const u = featureUsage(code, {});
  assert.deepEqual(u.features.map((f) => f.library), ["Surface Text", "Surface Text", "Surface Text", "myFeature [e8db1f4]", "myFeature [ea2c7ce]"]);
  assert.deepEqual(u.custom, { "Surface Text": 3, "myFeature [e8db1f4]": 1, "myFeature [ea2c7ce]": 1 });
});

test("matchPartsToFeatures sees features inside folders through Show code, and ties part-number labels (3005 5B Rollers)", () => {
  const list = ["Default geometry", "BELTS & PULLEY BASES (14)", "SINGLE PULLEY (6)", "ST\nSurface Text 1", "Parts (3)", "70T GT2 Belt", "5B01", "5B02: Roller Plate"];
  const usage = { features: [
    { fid: "F1", call: "beltGenerator", library: "Robot belt", did: "d", eid: "e", nameTemplate: "Robot belt 1" },
    { fid: "F2", call: "surfaceText", library: "Surface Text", did: "d2", eid: "e2", nameTemplate: "5B02" },
    { fid: "F3", call: "extrude", library: null, nameTemplate: "Extrude 1" }], builtin: { extrude: 1 }, custom: {} };
  const m = matchPartsToFeatures(list, usage);
  assert.deepEqual(m.matched.map((x) => [x.part, x.feature, x.how]),
    [["70T GT2 Belt", "Robot belt 1", "name signature"], ["5B02: Roller Plate", "5B02", "same name"]]);
  assert.deepEqual(m.folders, ["BELTS & PULLEY BASES (14)", "SINGLE PULLEY (6)"]);
  assert.deepEqual(m.customUnmatched, []);
});

test("deriveStudy treats a library tied in one studio as known in the others (3005 shaft generator)", () => {
  const f = (fid) => ({ fid, call: "myFeature", library: null, did: "a".repeat(24), eid: "8db1f4" + "0".repeat(18), nameTemplate: "#_name" });
  const usage = (fid) => ({ features: [f(fid), { fid: "Fx", call: "extrude", library: null, nameTemplate: "Extrude 1" }], builtin: { extrude: 1 }, custom: {} });
  const d = deriveStudy({ bom: [], instances: [],
    features: { A: ["Extrude 1", "Parts (2)", "3A13: Shooter Shaft", "Plate"], B: ["Extrude 1", "Parts (2)", "1A20", "1A21"] },
    code: [{ studio: "A", usage: usage("F1"), apiMap: { F1: ["3A13: Shooter Shaft"] } }, { studio: "B", usage: usage("F2") }] });
  assert.deepEqual(d.code[0].match.customUnmatched, []);
  assert.deepEqual(d.code[1].match.customUnmatched, []);
  assert.deepEqual(d.code[1].match.knownElsewhere, ["myFeature [e8db1f4]"]);
});

test("duplicateAssemblies folds duplicates inside a duplicate and compares linked sources (469 turret)", () => {
  const a = (item, name) => row(item, { isAssembly: true, name, source: "team" });
  const rows = withGroup(withPieces([a("1", "SHT0000"), a("1.1", "SHT2000 Turret"), a("1.1.1", "DTN4002"), a("1.1.2", "DTN3339"),
    a("2", "SHT4000_V2"), a("2.1", "SHT2000 Turret"), a("2.1.1", "DTN4002"), a("2.1.2", "DTN3339"), a("3", "DTN3339")]));
  const turret = "https://cad.onshape.com/documents/" + "a".repeat(24) + "/v/" + "b".repeat(24) + "/e/" + "c".repeat(24);
  const d = duplicateAssemblies(rows, { nested: [{ parent: "SHT0000 <1>", name: "SHT2000 Turret <1>", linkedUrl: turret },
    { parent: "SHT4000_V2 <1>", name: "SHT2000 Turret <1>", linkedUrl: turret.replace("b".repeat(24), "d".repeat(24)) }] });
  const by = Object.fromEntries(d.duplicates.map((x) => [x.name, x]));
  assert.equal(by["SHT2000 Turret"].sameSource, true, "same document and element, versions aside");
  assert.equal(by.DTN4002.inside, "SHT2000 Turret");
  assert.equal(by.DTN3339.inside, undefined, "also placed on its own at the top level");
  const kinds = caveats({ instances: [], bom: rows, duplicates: d }).filter((c) => c.kind === "duplicate subassembly");
  assert.deepEqual(kinds.map((c) => c.where), ["SHT2000 Turret", "DTN3339"]);
  assert.match(kinds[0].detail, /with DTN4002 inside it; .*one part inserted 2 times/);
});

test("massSummary finds bumpers nested inside the drivetrain (469's BMP0000)", () => {
  const rows = withGroup(withPieces([row("1", { isAssembly: true, name: "469_2026A_DTN_0000" }), row("1.1", { isAssembly: true, name: "BMP0000" }),
    row("1.1.1", { name: "Part 4", material: "Birch", mass: "2.595 lb" }), row("1.1.2", { name: "Part 7", material: "Foam Factory XPE", mass: "2.669 lb" }),
    row("1.2", { name: "Battery", mass: "12.89 lb" }), row("1.3", { name: "Frame rail", mass: "3 lb" })]));
  const m = massSummary(rows, ["Item", "Name", "Mass"]);
  assert.equal(m.bumpersLb, 5.26);
  assert.equal(m.batteryLb, 12.89);
  assert.equal(m.robotLb, 3);
});

test("featureUsage traces Derived features to their source document and counts extrude end bounds (3005 block CAD)", () => {
  const block = "ae9f878df96e104c784e1b6d", v = "1".repeat(24), e = "2".repeat(24), m = "3".repeat(24);
  const code = [
    `features.F1 = function(id)\n{ annotation { "Feature Name" : "Derived 1" }\n importDerived(context, id + "F1", { "buildFunction" : d${block}::v${v}::e${e}::m${m}::build, "parts" : qUnion([]) }); };`,
    'features.F2 = function(id)\n{ annotation { "Feature Name" : "Extrude 1" }\n extrude(context, id + "F2", { "endBound" : BoundingType.UP_TO_FACE }); };',
    'features.F3 = function(id)\n{ annotation { "Feature Name" : "Extrude 2" }\n extrude(context, id + "F3", { "endBound" : BoundingType.BLIND }); };',
    'features.F4 = function(id)\n{ annotation { "Feature Name" : "Extrude 3" }\n extrude(context, id + "F4", { "endBound" : BoundingType.UP_TO_FACE }); };',
  ].join("\n");
  const u = featureUsage(code);
  assert.deepEqual(u.features[0].derivedFrom, { did: block, vid: v, eid: e });
  assert.equal(u.features[0].library, null);  // a built-in, not a custom feature
  assert.deepEqual(u.extrudeBounds, { UP_TO_FACE: 2, BLIND: 1 });
  assert.equal(featureUsage('features.F9 = function(id)\n{ extrude(context, id + "F9", {}); };').extrudeBounds, undefined);
  const own = "be7ecb57773083221899273d";
  const study = { url: `https://cad.onshape.com/documents/${own}/w/${"4".repeat(24)}/e/${"5".repeat(24)}`,
    tabs: [{ eid: "6".repeat(24), name: "Layout" }],
    linkedDocs: [{ url: `https://cad.onshape.com/documents/${block}/v/${v}/e/x`, title: "3005 2025 Block CAD" }] };
  const sameDoc = featureUsage(`features.F5 = function(id)\n{ importDerived(context, id + "F5", { "buildFunction" : e${"6".repeat(24)}::m${m}::build }); };`);
  const src = deriveSources([{ studio: "7A: Elevator", usage: u }, { studio: "8A: Intake", usage: u }, { studio: "1A: Chassis", usage: sameDoc }], study);
  assert.deepEqual(src.map((x) => [x.doc, x.studios]), [["3005 2025 Block CAD", ["7A: Elevator", "8A: Intake"]], ["this document › Layout", ["1A: Chassis"]]]);
  const d = deriveStudy({ ...study, code: [{ studio: "7A: Elevator", doc: "x", text: code }] });
  assert.equal(d.derives[0].did, block);
  assert.equal(d.code[0].text, undefined);
});

test("a view-only link share hides Show code: one caveat per document, not per Part Studio (5940-2025, 1678-2025)", () => {
  const no = "no Show code entry for this tab";
  const study = { code: [{ studio: "A-0200 Elevator › carriage", doc: "A-0200 Elevator", error: no },
    { studio: "A-0200 Elevator › elevator main", doc: "A-0200 Elevator", error: no },
    { studio: "A-0600 Climber › main", doc: "A-0600 Climber", error: no },
    { studio: "Intake › Rollers", doc: "Intake", error: "the Show code view did not appear within 20 s" }] };
  const c = caveats(study);
  assert.deepEqual(c.filter((x) => x.kind === "Show code not offered").map((x) => [x.where, x.detail.split(":")[0]]),
    [["A-0200 Elevator", "2 Part Studios"], ["A-0600 Climber", "1 Part Studios"]]);
  assert.deepEqual(c.filter((x) => x.kind === "Part Studio code not read").map((x) => x.where), ["Intake › Rollers"]);
  // 469-2026: one studio without the entry among readable ones stays a per-studio caveat.
  const one = caveats({ code: [{ studio: "main › the belts", doc: "main", error: no }, { studio: "main › Part Studio 3", doc: "main", usage: { features: [] } }] });
  assert.deepEqual(one.filter((x) => /Show code|code not read/.test(x.kind)).map((x) => [x.kind, x.where]), [["Part Studio code not read", "main › the belts"]]);
});

test("with no Show code, only names shaped like a FeatureScript's default count as untied custom features (5940-2025)", () => {
  const list = ["Swerve outline", "Electronics layout", "#bumperSpacing = 3/16", "pivot attacher thingymajiggy", "Delete P-0208",
    "P-0226 (aka P-0215B)", "Finish sheet metal model 1", "Parametric Part Numbers 1", "Corner break 2", "Chain Generator 1",
    "Spur gear (? teeth)", "Robot belt 5", "Parts (3)", "P-0201", "P-0202", "P-0203"];
  assert.deepEqual(matchPartsToFeatures(list, null).customUnmatched, ["Chain Generator 1", "Spur gear (? teeth)", "Robot belt 5"]);
});

test("an imported model: tab folders not opened, and masses missing (5460-2025, imported from SolidWorks)", () => {
  const rows = Array.from({ length: 20 }, (_, i) => row(`1.${i + 1}`, { name: `5460-FRC25-101-D${i}`, source: "team", mass: "No value" }));
  const study = deriveStudy({ instances: [{ name: "5460-FRC25-101-A01 <1>" }],
    tabs: [{ name: "5460-FRC25-000-A00", eid: "13558d082f98b072d1624b4d", type: "assembly" }, { name: "Chassis - 1XX", eid: "lyhCOjVHXkOhZ1kG", type: "other" }],
    bom: [row("1", { isAssembly: true, name: "5460-FRC25-101-A01", source: "team" }), ...rows], bomHeader: ["Item", "Name", "Material", "Mass"] });
  const c = caveats(study);
  assert.deepEqual(c.filter((x) => x.kind === "tab folders not opened").map((x) => x.where), ["Chassis - 1XX"]);
  // A folder whose contents were read (tabs tagged with it) raises nothing (3005-2025's elevator TOWER).
  const read = caveats({ ...study, tabs: [...study.tabs, { name: "1A: Frame", eid: "a".repeat(24), type: "partstudio", folder: "Chassis - 1XX" }] });
  assert.equal(read.filter((x) => x.kind === "tab folders not opened").length, 0);
  assert.equal(c.filter((x) => x.kind === "masses missing").length, 1);
});

test("electricsInventory counts a model split into bodies once, and knows a Kraken X60 by its WCP number (5460-2025)", () => {
  const rows = [row("1", { isAssembly: true, name: "5460-FRC25-402-A02" }),
    ...["1.14", "1.15", "1.16"].map((i) => row(i, { name: "WCP-0940", group: "5460-FRC25-402-A02" })),
    row("1.17", { name: "5460-FRC25-402-D12", group: "5460-FRC25-402-A02" }),
    row("2", { isAssembly: true, name: "5460-FRC25-304-A02" }),
    ...Array.from({ length: 36 }, (_, i) => row(`2.${73 + i}`, { name: "VersaPlanetary v2 Two Stage 100_1 with BAG", group: "5460-FRC25-304-A02" })),
    row("3", { isAssembly: true, name: "5460-FRC25-201-A01" }),
    row("3.1", { isAssembly: true, name: "WCP-0940 - Kraken X60_Cypress Board", group: "5460-FRC25-201-A01" }),
    row("3.1.1", { name: "Body", group: "5460-FRC25-201-A01" }),
    row("3.2", { isAssembly: true, name: "WCP-0940 - Kraken X60_Cypress Board (1)", group: "5460-FRC25-201-A01" })];
  const e = electricsInventory(rows);
  assert.deepEqual(e.motors, { "Kraken X60": 3, BAG: 1 });
  assert.deepEqual(electricsInventory([row("1", { name: "Limelight 4_NO FOV", qty: 2, pieces: 2 })]).cameras, { "Limelight 4": 2 });
  // 3005-2025: a gearbox's motor input kit is not the motor.
  assert.deepEqual(electricsInventory([row("1", { name: "REV-21-2130", description: "Vortex MAXPlanetary Input Kit" }),
    row("2", { name: "NEO Vortex Brushless Motor (REV-21-1652)" })]).motors, { "NEO Vortex": 1 });
  // 6800 (2026): supports and billets are mounts, and an assembly named for its cameras ("VR26A-1400A Limelights") is a group.
  assert.deepEqual(electricsInventory([row("1", { isAssembly: true, name: "VR26A-1400A Limelights", group: "VR26A-1000A Chassis" }),
    row("1.1", { name: "Limelight 4 Camera", qty: 2, pieces: 2, group: "VR26A-1000A Chassis" }),
    row("1.2", { name: "Side Limelight Support", qty: 4, pieces: 4, group: "VR26A-1000A Chassis" }),
    row("1.3", { name: "Side Limelight Billet", qty: 2, pieces: 2, group: "VR26A-1000A Chassis" }),
    row("2", { name: "Front Limelight Support", qty: 2, pieces: 2, group: "VR26A-2000E Shooter" })]).cameras, { "Limelight 4": 2 });
  // 604 (2026): a camera's shield is not a camera; 604 models only the mounts.
  assert.deepEqual(electricsInventory([row("1", { name: "Rear Camera Shield", group: "Superstructure Assembly" }),
    row("2", { name: "Side Camera Shield", qty: 2, pieces: 2, group: "Superstructure Assembly" })]).cameras, {});
  // 1706 (2026): a motor modelled as an assembly holding itself, then a plain motor row of the same name: two motors.
  assert.deepEqual(electricsInventory([row("1", { isAssembly: true, name: "A-RB-70-Spindexer" }),
    row("1.14", { isAssembly: true, name: "Kraken X44 Brushless Motor", group: "A-RB-70-Spindexer" }),
    row("1.14.1", { name: "Kraken X44 Brushless Motor", group: "A-RB-70-Spindexer" }),
    row("1.15", { name: "Kraken X44 Brushless Motor", group: "A-RB-70-Spindexer" })]).motors, { "Kraken X44": 2 });
});

test("featureUsage finds a call that follows other feature blocks inside its own (3005-2025-block)", () => {
  const code = [
    "        features.FA_0 = function(id)",
    "            {",
    "                annotation { 'unused' : true }",
    "                var features = features;",
    "                if (true)",
    "                {",
    "                    features.FB_1 = function(id)",
    "                    {",
    "                        annotation { \"Feature Name\" : \"Extrude 1\" }",
    "                        extrude(context, id + \"FB_1\", { \"endBound\" : BoundingType.UP_TO_SURFACE });",
    "                    };",
    "                    annotation { \"Feature Name\" : \"Climber\" }",
    `                    dc57a832e944b213c9c260d03::v4a845f553c8f8a7cfa73883f::eab966e2f92057abc10669ebc::m614d1e951a2cb1756261b3ba::myFeature(context, id + "FA_0", { "title" : "Block CAD Wiring" });`,
    "                }",
    "            };"].join("\n");
  const u = featureUsage(code, {});
  assert.deepEqual(u.features.map((f) => [f.fid, f.call, f.nameTemplate]), [["FA_0", "myFeature", "Climber"], ["FB_1", "extrude", "Extrude 1"]]);
  assert.deepEqual(u.extrudeBounds, { UP_TO_SURFACE: 1 });
  assert.equal(u.features[0].eid, "ab966e2f92057abc10669ebc");
});

test("massSummary: a drivetrain named with its bumpers is not all bumper (3005-2025)", () => {
  const rows = [row("1", { isAssembly: true, name: "1: Drivetrain & Bumpers", group: "1: Drivetrain & Bumpers" }),
    row("1.1", { name: "1A01: Rear Tube", mass: "2 lb", group: "1: Drivetrain & Bumpers" }),
    row("1.2", { isAssembly: true, name: "1-03: Bumpers", group: "1: Drivetrain & Bumpers" }),
    row("1.2.1", { name: "1B01: Bumper Backing", mass: "3 lb", group: "1: Drivetrain & Bumpers" })];
  const m = massSummary(rows, ["Item", "Mass"]);
  assert.equal(m.bumpersLb, 3);
  assert.equal(m.robotLb, 2);
});

test("massSummary: bumper backing and foam loose in the drivetrain are bumper parts (9470-2026)", () => {
  // 9470 puts its bumpers straight into 9470-2026-DTASSEM, with no bumper assembly: 1/8" 5052 backing and foam.
  const g = "9470-2026-DTASSEM";
  const rows = [row("1", { isAssembly: true, name: g, group: g }),
    row("1.1", { name: "9470-2026-DRI-ALU125-BACKING", material: "Aluminum - 5052", mass: "3 lb", group: g, source: "team" }),
    row("1.2", { name: "9470-2026-DRI-FOAM", material: "crosslinked hdpe foam", mass: "1 lb", group: g, source: "team" }),
    row("1.3", { name: "Tube 2\"x1\"x18.5\"", material: "6061-T6", mass: "2 lb", group: g, source: "team" }),
    // Not bumpers: a foam-core composite panel (2910's board) and a foam intake wheel.
    row("1.4", { name: "Belly panel", material: "CF Foam Sandwhich Board", mass: "1 lb", group: g, source: "team" }),
    row("1.5", { name: "4\" Foam Wheel", material: "Foam", mass: "1 lb", group: g, source: "cots" })];
  const m = massSummary(rows, ["Item", "Mass"]);
  assert.equal(m.bumpersLb, 4);
  assert.equal(m.robotLb, 4);
  assert.deepEqual(m.heaviestTeamParts.filter((p) => p.bumper).map((p) => p.name), ["9470-2026-DRI-ALU125-BACKING", "9470-2026-DRI-FOAM"]);
  // 6800 (2026): the battery's panel and standoff are its mount, not the battery.
  const batt = massSummary([row("1", { name: "Robot Battery", mass: "12.89 lb", source: "cots" }),
    row("2", { name: "Battery Bottom Panel", mass: "0.637 lb", source: "team" }), row("3", { name: "Battery Standoff", mass: "0.073 lb", source: "team" })], ["Item", "Mass"]);
  assert.equal(batt.batteryLb, 12.89);
  // 6800 (2026): a shooter's "Feeder Backing" and "Hood Backing" are plates, not bumpers.
  const shooter = massSummary([row("1", { isAssembly: true, name: "VR26A-2000E Shooter", group: "VR26A-2000E Shooter" }),
    row("1.1", { name: "Feeder Backing", material: "Polycarbonate", mass: "2 lb", group: "VR26A-2000E Shooter", source: "team" }),
    row("1.2", { name: "Hood Backing", material: "Aluminum - 6061", mass: "1 lb", group: "VR26A-2000E Shooter", source: "team" })], ["Item", "Mass"]);
  assert.equal(shooter.bumpersLb, 0);
});

test("deriveSources: a linked document's derive from its own tabs names that document (3005-2025 molds)", () => {
  const code = [{ studio: "5: Coral Serializer (PUBLIC) › 5D: Flapper Mold", doc: "5: Coral Serializer (PUBLIC)",
    usage: { features: [{ fid: "F1", call: "importDerived", derivedFrom: { did: null, vid: null, eid: "d54ade2daa355b50a6895c8d" } }] } }];
  assert.deepEqual(deriveSources(code, { url: "https://cad.onshape.com/documents/" + "b".repeat(24) + "/w/" + "c".repeat(24) + "/e/" + "d".repeat(24) }).map((d) => d.doc),
    ["5: Coral Serializer (PUBLIC) (same document)"]);
});

test("featureUsage traces a Derived feature whose build function spans lines (3005-2024 1A: Chassis)", () => {
  const code = [
    "        features.F3fNkzABsHyAaea_0 = function(id)",
    "            {",
    "                    annotation { \"Feature Name\" : \"Derived 1\" }",
    "                    importDerived(context, id + \"F3fNkzABsHyAaea_0\", { \"parts\" : qUnion([q1]), \"buildFunction\" : function()",
    "                                    {",
    "                                        return d05587a7fc911364357e66321::va9fff8133655b040d702424c::ef1410e760305f009687d4169::m2c078474b6c7cdd860756c84::build();",
    "                                    } });",
    "            };",
    "        features.FB_1 = function(id)",
    "            {",
    "                    annotation { \"Feature Name\" : \"Extrude 1\" }",
    "                    extrude(context, id + \"FB_1\", { \"endBound\" : BoundingType.BLIND });",
    "            };"].join("\n");
  const u = featureUsage(code, {});
  assert.deepEqual(u.features[0].derivedFrom, { did: "05587a7fc911364357e66321", vid: "a9fff8133655b040d702424c", eid: "f1410e760305f009687d4169" });
  assert.deepEqual(u.extrudeBounds, { BLIND: 1 });
});

test("matchPartsToFeatures credits a belt tied by size to the studio's belt generator (469's \"Belt & Chain Gen\")", () => {
  const list = ["Sketch 1", "41T 5M Belt - 200.98mm", "Parts (1)", "41T 5M 9mm Wide Belt"];
  const usage = { features: [{ fid: "F1", call: "BeltChainGen", library: "Belt & Chain Gen", did: "d", eid: "e", nameTemplate: "#_name" }], builtin: {}, custom: { "Belt & Chain Gen": 1 } };
  const m = matchPartsToFeatures(list, usage);
  assert.deepEqual(m.customUnmatched, []);
});
