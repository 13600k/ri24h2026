<!-- kb: {"key": "469-2026", "role": "team-reference",
 "subsystems": {"SHT0000": ["turret", "shooter"], "SHT1100": ["shooter"], "SHT4000_V2": ["indexer"], "Hopper": ["indexer"],
                "INT_1000": ["intake-ground"],
                "469_2026A_DTN_0000": ["swerve", "electronics", "bumper"],
                "DTN3339": ["electronics"], "DTN3647": ["electronics"], "kevin shi": ["electronics"]},
 "instances": {"SHT0000": "as-built", "SHT1100": "as-built", "SHT4000_V2": "as-built", "Hopper": "as-built",
               "INT0000": "superseded", "INT_1000": "as-built", "469_2026A_DTN_0000": "as-built",
               "SHT0000 › SHT1000 Shooter": "superseded", "SHT0000 › SHT4000 Indexer": "superseded", "SHT0000 › DTN4481": "superseded",
               "SHT0000 › SHT2000 Turret › DTN4004": "superseded", "SHT0000 › SHT2000 Turret › DTN3339": "duplicate",
               "DTN3339": "as-built", "DTN3647": "as-built", "kevin shi": "as-built",
               "Part 2 <1>": "as-built", "Part 3": "as-built", "Part 4": "as-built", "CLM1010": "excluded",
               "CLM0000": "excluded", "CLM5000": "excluded", "DTN4481": "excluded", "what": "excluded", "whit": "excluded",
               "Limelight 4 Camera": "excluded", "Part 1": "excluded", "Faaaa": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "4x SDS MK5n (Kraken X60 drive, X44 steer) on a 29 x 25 in (module to module) frame of holed 2x1 tube with MK5 corner blocks, lattice-pocketed bellypan, sized from masterVariables",
  "params": {"modules": "SDS MK5n", "count": 4, "chassis_in": [29, 25], "source": "masterVariables chassisWidth/chassisLength"}},
 {"kind": "turret", "summary": "turreted shooter on a round plate atop the superstructure, Kraken X44-driven, 20 DP gears up to a 42t pocketed gear",
  "params": {"motors": [{"model": "Kraken X44", "n": 6, "note": "whole SHT0000 group: turret, hood, feed"}]}},
 {"kind": "shooter", "summary": "flywheel module SHT1100: 4 in solid urethane wheels (45A) and a 4 in brass flywheel, five Kraken X44s through HTD 5 mm 9 mm belts (18-30t pulleys, 37T-53T belts)",
  "params": {"wheels": "TTB 4 in solid urethane 45A x2", "flywheel": "4 in brass", "motors": [{"model": "Kraken X44", "n": 5}], "pulleys": "HTD 5 mm 18-30 t", "belts": "37T, 53T 5M 9 mm"}},
 {"kind": "indexer", "summary": "roller floor SHT4000_V2: stub rollers on 1/2 in shafts with 1-1/8 in hubs, 1 in urethane wheels, polycarbonate floor plates and carbon-fiber tubes, three Kraken X60s through 41T/45T 5M belts",
  "params": {"motors": [{"model": "Kraken X60", "n": 3}], "rollers": "stub rollers, 1 in urethane wheels 45A", "belts": "41T, 45T 5M 9 mm"}},
 {"kind": "intake-ground", "summary": "pivoting ground intake (INT_1000, the new version; INT0000 is the old one): Kraken X60s, pivot through #25 chain 12T:42T, rollers through 14T:48T 20 DP gears, printed glass-filled-nylon and PETG brackets",
  "params": {"motors": [{"model": "Kraken X60", "n": 4}], "pivot": "#25 chain 12T:42T", "gears": "14T steel : 48T pocketed 20 DP"}},
 {"kind": "electronics", "summary": "PDP 2.0 with 24 ATO breakers, roboRIO, Pigeon 2, five Pololu regulators; Limelight 4s (BOM: 3 in DTN3647, 1 in kevin shi, 3 in SHT0000) and a Limelight 3G (DTN3339) on redesigned mounts",
  "params": {"cameras": ["Limelight 4 (up to 7 in the BOM)", "Limelight 3G"], "regulators": "Pololu S18V20x x5, D42V55F"}},
 {"kind": "bumper", "summary": "rectangular bumpers on birch backing with XPE foam, ground clearance set as a master variable",
  "params": {"backing": "birch", "ground_clearance_in": 1.75}}
]} -->
# 469 Robotics Team 469, 2026 (CORNELIUS XXVI), team reference

**Role: team reference, not a best-practice exemplar.** Much of this CAD, including the camera mounts, was designed by the user (469), who says it is not necessarily the best example. Use it to see how 469 structures a robot document (top-down layout, master variables, part numbering) and what was actually built. For how to design a mechanism well, prefer the exemplar studies.

Re-studied on 2026-12-11 (study.json version 3, the one-sweep study) from the team's **Main** workspace, after the user hid every top-level instance that was not on the real robot. To leave the team document untouched:
1. With the user's go-ahead, a version **"As-built view (study)"** was created in Main. This study's `url` points at it.
2. Main was copied to a private document in Claude FRC Robots and studied with `--hidden-off-robot`; the copy was trashed afterwards.

The sweep read:
- the 976-row structured BOM with Name, Material, Mass and Appearance;
- the Show code of 30 Part Studios: 13 in this document, and 17 in five linked team documents (469_2026_SHT, _DTN, _INT, _SHT_MK2, _INT_MK2);
- 62 shots, among them drivetrain-framed `robot-*` and context shots of the loose parts.

Off the robot, and left out of every count (446 BOM rows):
- the instances the user hid, at the top level and inside subassemblies;
- CLM1010, which the user forgot to hide;
- INT0000, the old intake;
- DTN4004's camera mount;
- the turret's copy of DTN3339, which is fixed to the chassis (the top-level DTN3339).

Inside SHT0000, the user had already hidden the old SHT1000 Shooter, the SHT4000 Indexer and DTN4481, and inside SHT4000_V2 a second copy of the turret. The first sweep missed those flags because the instance tree only renders about 45 rows at a time. The fix-up run `--only nested` (2026-12-12) scrolls the whole tree and found them. The header also labels them, recording the user's answers.

The CAD keeps several robot versions at once. DTN4481, for example, was on the post-Troy robot only.

## Overview

A square swerve robot with:
- a turreted flywheel shooter (the turret SHT2000 and the shooter module SHT1100) on top of a holed-tube superstructure (SHT0000);
- a roller floor (SHT4000_V2) and a hopper (Hopper) feeding the turret;
- a pivoting ground intake (INT_1000);
- six Limelights at competition (the team's pit-stop video, "6 Limelights | 469 Las Guerrillas", https://www.youtube.com/shorts/apHuSv7LxyQ). The user named them on 2026-12-12: three in DTN3647, one in kevin shi, and one each in DTN4002 and DTN3339 on the turret.

Top-level instances and how they relate to the real robot:

- **As-built:**
  - SHT0000 (superstructure and turret), less the old versions inside it
  - SHT1100 (the shooter, the new version from 469_2026_SHT_MK2)
  - SHT4000_V2 (roller floor; the new indexer)
  - Hopper
  - INT_1000 (the intake, the new version, with INT_MK2 parts)
  - 469_2026A_DTN_0000 (drivetrain, electronics, bumpers)
  - DTN3339, DTN3647 and "kevin shi" (the current camera mounts)
  - the loose gussets and plates Part 2 <1>, Part 3 <2>, Part 3 <3> and Part 4 <1> (identified from context shots; see Caveats)
- **Superseded** (old versions; the user, 2026-12-12):
  - INT0000, the old intake (INT3000 rollers), which also holds a copy of INT_1000 and the unused intake Limelight;
  - inside SHT0000: SHT1000 Shooter (the old shooter), SHT4000 Indexer (the old indexer), DTN4481 (a camera mount on the post-Troy robot only);
  - DTN4004 in the turret, whose camera moved into DTN3647 (the implied mount spot facing out the right plane).
- **Excluded:**
  - hidden by the user: DTN4481, what and whit (the V16 camera mounts), Limelight 4 Camera, CLM5000, "Part 1" and "Part 2 <2>";
  - CLM1010, which the user forgot to hide (2026-12-11).
- **Suppressed:** CLM0000.
- **Broken:** "Faaaa" fails to resolve.

## How it fits

- **Top-down layout.** `469_2026A_GEO` is a layout-only Part Studio of sketches and planes:
  - "Game Manual Defined Variables";
  - locked "[DO NOT EDIT]" chassis-plus-bumper sketches;
  - a "ball path" sketch;
  - shooter planning on `SHT_TOP` and `SHT_SIDE`;
  - "Camera Plane" and "Fixed Position Limelight";
  - "Intake Side".
- **Master variables drive the chassis.** `chassisWidth` 29 in and `chassisLength` 25 in (module to module), plus `bumperGroundClearance`.
- **Frame and electronics.**
  - The frame is holed 2x1 and 1x1 tube with aluminium tube plugs and SDS MK5 corner blocks.
  - The bellypan is pocketed in a diamond lattice.
  - On it sit a PDP 2.0 with 24 ATO breakers, a roboRIO, a Pigeon 2 and five Pololu S18V20x regulators (vendor STEP imports, COTS).
- **Shooter and turret.**
  - The shooter uses 4 in solid urethane wheels with a 4 in brass flywheel.
  - Shafts are WCP 1/2 in hex (29 in SHT0000 alone) in 1.125 in OD rounded-hex bearings, retained by snap rings.
  - Kraken X44s drive through SplineXS hex adapters, 20 DP gears (18–42t, pocketed) and HTD 5 mm 9 mm belts.
- **Roller floor.** Rows of stub rollers on short 1/2 in shafts with 1-1/8 in hubs and 1 in urethane wheels. They sit under polycarbonate floor plates (RLF02xx) with 1 in carbon-fiber tubes, and three Kraken X60s drive them through 41T and 45T belts.
- **Intake (INT_1000, the new version).**
  - The pivot runs through #25 chain (12T steel to 42T SplineXL, a 54-link loop).
  - The rollers run through a 14T steel to 48T pocketed 20 DP stage.
  - Glass-filled nylon brackets are printed, and bronze flanged bushings are used where a hex bearing would not fit.
  - The old INT0000 used the same drive, plus 13 McMaster stainless ball bearings.
- **Cameras.** The old intake INT0000 carries an intake Limelight's field-of-view frustum, modelled as a large surface that dwarfs the robot in `main-*` and `int0000-*`. That Limelight was **not used at competition** (the user, 2026-12-11). Judge proportions from the drivetrain-framed `robot-*` shots and the subsystem shots.
- **Tree health.**
  - Four linked subsystems are pinned to older versions of their documents, and four more contain instances that are.
  - SHT0000 and INT_1000 carry mate errors, and SHT4000_V2 an error.
  - Part 2 <1>, Part 3 <3> and Part 4 <1> are unconstrained (degrees of freedom).

  See Caveats.

## Made vs bought

From the BOM. Counts are **pieces**: each row's quantity times its parents' (a structured BOM gives quantities per parent). The `source`, `process` and `origin` tags were checked against the shots. Rows off the robot are left out. After the user's answers, no subassembly is counted twice.

- **Bought (COTS): 234 part rows, 596 pieces.** By origin:
  - vendor part numbers, 330: FRCDesignLib or vendor CAD (WCP shafts, bearings, gears, pulleys, stub rollers and tube plugs; SDS MK5n; Kraken X60/X44; CTRE and REV electronics);
  - Onshape Standard Content fasteners, 92;
  - McMaster, 46;
  - FeatureScript-generated belts, 24;
  - vendor STEP files, 6: the Pololu regulators, COTS though not from FRCDesignLib (the user, 2026-12-11);
  - other, 98: Limelights, SDS assemblies without part numbers.

  **Fasteners are modelled thoroughly:** 158 screws, 111 standoffs and spacers, 17 nuts, 14 retainers and 3 washers, a third of all pieces.
- **Made by the team: 266 part rows, 331 pieces.** 61% of team rows carry a subsystem code: SHT1101A, INT_MK2_1100-C, RLF0201, DTN1001. 61 rows keep generic "Part N" names, among them the birch and foam pieces of the bumpers (BMP0000).
  - **By process (guessed from material, name and stock):**
    - router-cut plate, 149: 6061 plates and gussets, polycarbonate floor plates and hopper walls, birch bumper backing;
    - printed, 104;
    - cut tube, 5: `Tube 1"x1"x23"`, `Tube 2"x1"x11.688"` and 1 in OD carbon-fibre tubes;
    - bent 5052 sheet, 4;
    - soft goods, 1;
    - unknown, 67, mostly parts without a material.
  - **By material family:**
    - 6061 aluminium, 100;
    - PETG, 57;
    - generic "3D Printed", 39;
    - polycarbonate, 26;
    - PLA, 8;
    - acetal, 8;
    - 7075, 5;
    - birch bumper backing, 5;
    - 5052, 4;
    - carbon fibre, 4;
    - nylon, 4;
    - glass-filled nylon, 3;
    - none, 60.
  - **Spelling drift:** PETG is also "3D Printed PETG", 6061 is also "6061-T6", 7075 is also "7075 Aluminum", and 39 printed pieces name no plastic. A design should use one name per material (see the Materials table in the skill's push-loop reference).
  - **Appearance:**
    - printed PETG parts are dark grey (`rgb(77, 74, 67)`);
    - 6061 parts mostly keep Onshape's light-grey aluminium look;
    - polycarbonate is translucent grey.

    So 469 colours prints, and leaves metal at the default.
- **Mass (BOM):** 127.1 lb in total. Without the battery (12.9 lb) and the bumpers (12.6 lb, BMP0000 inside the drivetrain: birch backing and XPE foam), that is **101.6 lb**.
  - By subsystem: drivetrain 27.2 kg (with the battery and bumpers), SHT4000_V2 10.2, SHT0000 5.9, SHT1100 5.6, INT_1000 5.2, Hopper 2.6.
  - 69 rows have no mass, so the real robot is heavier.
- **Motors and cameras:** 20 motors (11 Kraken X44, 9 Kraken X60), within the PDP 2.0's 24 channels: drivetrain 8, shooter SHT1100 5, roller floor SHT4000_V2 4, intake 2, turret 1. 6 Limelights (4 Limelight 4, 2 Limelight 3G), the 6 that ran.

## Feature scripts

From Show code in 31 Part Studios, plus every studio's full feature and part list (scrolled, since the lists are virtualised; Roller Floor alone has 105 parts). Re-read 2026-12-14 after a parser fix: it had missed calls nested after other feature blocks (94 features, among them every belt generator call), and "the belts", whose code view had timed out, was read. Not read:
- 9 more studios in 469_2026_SHT and 3 in 469_2026_SHT_MK2 (over the cap; named studios were read first);
- the climber document (excluded).

- **Custom FeatureScripts by number of features:**
  - **Part Lighten**, 51: lattice pocketing of plates, on almost every machined plate;
  - **Fillet All Edges**, 27: edge breaks on plates;
  - **Tube Converter**, 5: in Roller Floor, turning the team's own blanks into `Tube 1"x1"x23"` and `Tube 2"x1"x11.688"`;
  - **Origin Cube**, 2;
  - **Belt & Pulley Gen**, 1: "23t pulley", a printed 23t HTD pulley with a printed hex insert ("3D-Print Insert" → `3D-Print Adapter (1/2" Hex Bore, VEX/WCP Profile)`);
  - **Spur gear**, 1: in SHT1100, it made **SHT1103**, a 6061 gear plate;
  - an unnamed custom feature (`myFeature [ee182af]`, one use) in Roller Floor; not tied, and not worth an API call.
- **Belts are generated** by **Belt & Chain Gen** (22 calls, found by the re-read): "45T 5M Belt - 224.25mm"-style features make the "45T 5M 9mm Wide Belt" parts. There are 19 belts in "Part Studio 3", "the belts" and 469_2026_SHT_MK2 › belts, each tied by its size, plus 2 in Roller Floor.
- **The exact map from the one API call** (469_2026_SHT_MK2 › SHT1100, evalFeatureScript, 2026-12-11):
  - Part Lighten pocketed SHT1101A, SHT1102A/B, SHT1103, SHT1104A/B/C, SHT1105A/B and SHT1110;
  - Fillet All Edges rounded SHT1104A/B/C, SHT1105A/B and SHT1110;
  - Spur gear made SHT1103.

  Every other tie came from names and context, at no cost.
- **Lesson for our designs:** 469 builds plates by extrude, then Part Lighten and Fillet All Edges, and cuts frame tube with Tube Converter. Belts and pulleys come from generators and gears from Spur gear, all premade features we have catalogued.

## Caveats

The sweep's caveats list (study.json `caveats`), answered. The user's answers of 2026-12-12 resolved most of the first sweep's questions.

- **Old and new versions shown together (resolved, the user):** the motor inventory found SHT0000 › SHT1000 Shooter beside SHT1100 (5 Kraken X44 each), and INT0000 beside INT_1000 (2 Kraken X60 each). The user confirmed these are old and new versions; SHT1100 and INT_1000 are the new ones. The SHT4000 Indexer inside SHT0000 is the old SHT4000_V2. The old ones inside SHT0000 turned out to be hidden there already (see the intro). INT0000 is labelled superseded, which also settles INT_1000's copy inside it. Tracing the sources showed that copy links to the old intake document, while the top-level INT_1000 links to the MK2 one.
- **Duplicate turret (resolved, traced and the user):** SHT2000 Turret is inside both SHT0000 and SHT4000_V2. The study traced each copy's linked source: both are element `723ea151…` of document `f5c8080d…`, at two different versions, so it is one turret inserted twice. The user agreed ("the same turret just duplicated in both places"). The SHT4000_V2 copy is hidden, so only the SHT0000 copy counts.
- **DTN3339 (resolved, the user):** the camera mount is fixed to the chassis, not on the turret. The top-level DTN3339 is the real one, and the copy inside the turret is labelled duplicate.
- **Cameras (resolved, the user):** six ran: three in DTN3647, one in kevin shi, one in DTN4002 on the turret, and DTN3339 on the chassis. The study now counts exactly these 6. Not on the robot:
  - the old SHT1000 Shooter's Limelight;
  - DTN4481's (post-Troy version only);
  - the intake camera in INT0000;
  - DTN4004's, which moved into DTN3647 at the implied mount spot facing out the right plane.
- **Generic names and loose parts (resolved from context shots):**
  - Part 2 <1>: a stepped side plate beside the shooter feed rollers, inserted from another document;
  - Part 3 <2>: a holed L-gusset at a superstructure tube corner;
  - Part 3 <3>: a triangular strip gusset at the foot of an upright;
  - Part 4 <1>: a pocketed 6061 triangular gusset at the turret base.

  Parts 2, 3 <3> and 4 are not constrained in the assembly (degrees of freedom).
- **Geometry outside the robot (resolved, the user):** the small rounded four-hole plate floating below the frame (`robot-iso`, `main-front`) belongs on the intake, across from its matching plate. It is displaced in the CAD; INT_1000's mate error is the likely cause. A part far outside the robot is usually a failed mate, not a spare.
- **CAD errors (noted):**
  - SHT0000 and INT_1000 contain mate errors;
  - SHT4000_V2 contains an error;
  - Faaaa, an in-context part ("Context 1") with degrees of freedom, fails to resolve ("Failed to resolve instance.").
- **Newer versions available (noted):**
  - pinned to older versions of their documents: SHT0000, 469_2026A_DTN_0000, SHT1100 and DTN3339;
  - containing instances that are: SHT4000_V2, DTN3647, INT_1000 and kevin shi.

  So the robot assembly may lag what was built.
- **Nested instances (noted):** one level of the tree under each subassembly, 92 instances.
  - Hidden inside: in SHT0000, SHT1000 Shooter, SHT4000 Indexer, DTN4481, SHT3200 and Part 1; in SHT4000_V2, the turret copy and RFLO297.
  - Suppressed: SHT3000 Feeder (in SHT0000), and RLF0259 and RLF0268 (in SHT4000_V2).
- **Suppressed:** CLM0000, the climber (never on the robot).
- **Materials (noted):** 63 team part rows have none, mostly "Part N" leftovers, hopper parts and camera-mount pieces. The spelling drift is above.
- **Vendor-style team part:** `4" Brass Flywheel (1/2" Triangle Bore)` is probably bought (the user can confirm).
- **Part Studios named as old (noted):** "SPACER Copy 1" in 469_2026_DTN.
- **Tab folders not opened, "CAM" and "Stub Rollers" (open; caveat added 2026-12-13):** two tab folders in Main. The sweep reads only the tab bar, so the Part Studios and assemblies inside them were not read (no feature lists or Show code). The BOM and shots don't depend on them.
- **Features not tied (noted):** `myFeature [ee182af]` in Roller Floor (one use). "The belts", whose Show code timed out in the first sweep, was read on 2026-12-14.

## Dimensions seen

- Chassis 29 × 25 in module to module (masterVariables); bumper ground clearance from masterVariables (1.75 in in V16).
- Shooter wheels 4 in, flywheel 4 in brass (BOM). Roller-floor wheels 1 in urethane on 1-1/8 in stub-roller hubs (BOM).
- Belts 37T, 41T, 45T and 53T HTD 5 mm, all 9 mm wide (BOM).

## Reference shots

- **Whole robot:** `robot-iso`, `robot-front`, `robot-right` and `robot-top`, framed on the drivetrain; and `main-*`, zoom-to-fit, which shows the intake camera frustum and the floating plate.
- **Isolated:** `sht0000-*`, `sht1100-*`, `sht4000-v2-*`, `hopper-*`, `int0000-*`, `int-1000-*`, `469-2026a-dtn-0000-*`, and the camera mounts `dtn3339-*`, `dtn3647-*` and `kevin-shi-*`.
- **Context:** `context-part-2-*`, `context-part-3-*`, `context-part-3-2-*` and `context-part-4-*`.
- **Layout and Part Studios:** `tab-469-2026a-geo-*`, `tab-roller-floor-*`, `tab-sht4000-v2-*`, `tab-the-belts-*` and others.
