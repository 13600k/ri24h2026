<!-- kb: {"key": "469-2026", "role": "team-reference",
 "subsystems": {"SHT0000": ["turret", "shooter"], "SHT1100": ["shooter"], "SHT4000_V2": ["indexer"], "Hopper": ["indexer"],
                "INT0000": ["intake-ground"], "INT_1000": ["intake-ground"],
                "469_2026A_DTN_0000": ["swerve", "electronics", "bumper"],
                "DTN3339": ["electronics"], "DTN3647": ["electronics"], "kevin shi": ["electronics"]},
 "instances": {"SHT0000": "as-built", "SHT1100": "as-built", "SHT4000_V2": "as-built", "Hopper": "as-built",
               "INT0000": "as-built", "INT_1000": "as-built", "469_2026A_DTN_0000": "as-built",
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
 {"kind": "intake-ground", "summary": "pivoting ground intake (INT0000 + INT_1000 gearbox): Kraken X60s, pivot through #25 chain 12T:42T, rollers through 14T:48T 20 DP gears, printed glass-filled-nylon and PETG brackets",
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

Instances hidden by the user, plus CLM1010 (a climber part the user forgot to hide), are off the robot: 54 BOM rows are left out of every count.

## Overview

A square swerve robot with:
- a turreted flywheel shooter (SHT0000, flywheel module SHT1100) on top of a holed-tube superstructure;
- a roller floor (SHT4000_V2) and a hopper (Hopper) feeding the turret;
- a pivoting ground intake (INT0000 with the INT_1000 gearbox);
- six Limelights at competition (the team's pit-stop video, "6 Limelights | 469 Las Guerrillas", https://www.youtube.com/shorts/apHuSv7LxyQ). The intake-mounted Limelight 4 in INT0000 was not used at comp.

Top-level instances and how they relate to the real robot:

- **As-built:**
  - SHT0000 (turret, shooter group and superstructure)
  - SHT1100 (flywheel)
  - SHT4000_V2 (roller floor)
  - Hopper
  - INT0000 and INT_1000 (intake and its gearbox)
  - 469_2026A_DTN_0000 (drivetrain, electronics, bumpers)
  - DTN3339, DTN3647 and "kevin shi" (the current camera mounts)
  - the loose gussets and plates Part 2 <1>, Part 3 <2>, Part 3 <3> and Part 4 <1> (identified from context shots; see Caveats)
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
- **Intake.**
  - The pivot runs through #25 chain (12T steel to 42T SplineXL).
  - The rollers run through a 14T steel to 48T pocketed 20 DP stage.
  - 13 McMaster stainless ball bearings and bronze flanged bushings are used where a hex bearing would not fit.
- **Cameras.** INT0000 carries the intake Limelight's field-of-view frustum, modelled as a large surface that dwarfs the robot in `main-*` and `int0000-*`. That Limelight was **not used at competition** (the user, 2026-12-11). Judge proportions from the drivetrain-framed `robot-*` shots and the subsystem shots.
- **Tree health.**
  - Five linked subsystems are pinned to older versions of their documents, and four more contain instances that are.
  - SHT0000 and INT_1000 carry mate errors, and SHT4000_V2 an error.
  - Part 2 <1>, Part 3 <3> and Part 4 <1> are unconstrained (degrees of freedom).

  See Caveats.

## Made vs bought

From the BOM. Counts are **pieces**: each row's quantity times its parents' (a structured BOM gives quantities per parent). The `source`, `process` and `origin` tags were checked against the shots. Rows off the robot are left out. The SHT2000 Turret and INT_1000 are counted twice (see Caveats), so these totals run high.

- **Bought (COTS): 416 part rows, 1,157 pieces.** By origin:
  - vendor part numbers, 582 pieces: FRCDesignLib or vendor CAD (WCP shafts, bearings, gears, pulleys, stub rollers and tube plugs; SDS MK5n; Kraken X60/X44; CTRE and REV electronics);
  - Onshape Standard Content fasteners, 233;
  - McMaster, 156;
  - FeatureScript-generated belts, 30;
  - vendor STEP files, 6: the Pololu regulators, COTS though not from FRCDesignLib (the user, 2026-12-11);
  - other, 150: Limelights, SDS assemblies without part numbers.

  **Fasteners are modelled thoroughly:** 324 screws, 168 standoffs and spacers, 52 nuts, 19 washers and 18 retainers, a third of all pieces.
- **Made by the team: 453 part rows, 603 pieces.** 71% of team rows carry a subsystem code: SHT1101A, INT_MK2_1100-C, RLF0201, DTN1001. 72 rows keep generic "Part N" names.
  - **By process (guessed from material, name and stock):**
    - router-cut plate, 246: 6061 plates and gussets, polycarbonate floor plates and hopper walls;
    - printed, 203;
    - cut tube, 5: `Tube 1"x1"x23"`, `Tube 2"x1"x11.688"` and 1 in OD carbon-fibre tubes;
    - bent 5052 sheet, 4;
    - soft goods, 6;
    - unknown, 136, mostly parts without a material.
  - **By material family:**
    - 6061 aluminium, 171;
    - PETG, 135;
    - generic "3D Printed", 58;
    - polycarbonate, 49;
    - glass-filled nylon, 15 (the stiffest intake brackets);
    - PLA, 10;
    - acetal, 8;
    - 7075, 7;
    - carbon fibre, 6;
    - birch bumper backing, 5;
    - 5052, 4;
    - none, 115.
  - **Spelling drift:** PETG is also "3D Printed PETG", 6061 is also "6061-T6", 7075 is also "7075 Aluminum", and 58 printed pieces name no plastic. A design should use one name per material (see the Materials table in the skill's push-loop reference).
  - **Appearance:**
    - printed PETG parts are dark grey (`rgb(77, 74, 67)`);
    - 6061 parts mostly keep Onshape's light-grey aluminium look;
    - polycarbonate is translucent grey.

    So 469 colours prints, and leaves metal at the default.
- **Mass (BOM):** 189.6 lb counted, 86 kg: drivetrain 27.2 kg, SHT0000 21.7, SHT4000_V2 16.4, INT0000 6.5, SHT1100 5.6, INT_1000 5.2. That is well over a legal robot, because the duplicates are counted twice. 110 rows have no mass.

## Feature scripts

From Show code in 30 Part Studios, plus every studio's full feature and part list (scrolled, since the lists are virtualised; Roller Floor alone has 105 parts). Not read:
- the code of "the belts" (the code view timed out), though its feature list ties all 9 belts by size;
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
- **Belts are generated:** "45T 5M Belt - 224.25mm"-style features make the "45T 5M 9mm Wide Belt" parts. There are 19 belts in "Part Studio 3", "the belts" and 469_2026_SHT_MK2 › belts, each tied by its size.
- **The exact map from the one API call** (469_2026_SHT_MK2 › SHT1100, evalFeatureScript, 2026-12-11):
  - Part Lighten pocketed SHT1101A, SHT1102A/B, SHT1103, SHT1104A/B/C, SHT1105A/B and SHT1110;
  - Fillet All Edges rounded SHT1104A/B/C, SHT1105A/B and SHT1110;
  - Spur gear made SHT1103.

  Every other tie came from names and context, at no cost.
- **Lesson for our designs:** 469 builds plates by extrude, then Part Lighten and Fillet All Edges, and cuts frame tube with Tube Converter. Belts and pulleys come from generators and gears from Spur gear, all premade features we have catalogued.

## Caveats

The sweep's caveats list (study.json `caveats`), answered:

- **Duplicate subassemblies (open; ask the user):**
  - SHT2000 Turret, with its camera mounts DTN4002, DTN4004 and DTN3339, is inside both SHT0000 and SHT4000_V2;
  - INT_1000 is both top-level and inside INT0000;
  - SHT4000_V2 is shown beside the SHT4000 Indexer inside SHT0000, which looks like two versions of the indexer.

  Totals and mass count both copies.
- **Generic names and loose parts (resolved from context shots):**
  - Part 2 <1>: a stepped side plate beside the shooter feed rollers, inserted from another document;
  - Part 3 <2>: a holed L-gusset at a superstructure tube corner;
  - Part 3 <3>: a triangular strip gusset at the foot of an upright;
  - Part 4 <1>: a pocketed 6061 triangular gusset at the turret base.

  Parts 2, 3 <3> and 4 are not constrained in the assembly (degrees of freedom).
- **CAD errors (noted):**
  - SHT0000 and INT_1000 contain mate errors;
  - SHT4000_V2 contains an error;
  - Faaaa, an in-context part ("Context 1") with degrees of freedom, fails to resolve.
- **Newer versions available (open):**
  - pinned to older versions of their documents: SHT0000, 469_2026A_DTN_0000, INT0000, SHT1100 and DTN3339;
  - containing instances that are: SHT4000_V2, DTN3647, INT_1000 and kevin shi.

  So the robot assembly may lag what was built.
- **Suppressed:** CLM0000, the climber (never on the robot).
- **Materials (noted):** 82 team part rows have none, mostly "Part N" leftovers, hopper parts and camera-mount pieces. The spelling drift is above.
- **Vendor-style team part:** `4" Brass Flywheel (1/2" Triangle Bore)` is probably bought (the user can confirm).
- **BOM mass too high, and more motors than power channels (open; ask the user):** 189.6 lb and 30 motors (17 Kraken X44, 13 Kraken X60) against 24 PDP 2.0 channels. The duplicates explain part of it. The motor inventory points at two more overlaps that hiding top-level instances could not separate:
  - SHT0000 › SHT1000 Shooter (SHT10xx parts) and the top-level SHT1100 (SHT11xx parts, from 469_2026_SHT_MK2) hold 5 Kraken X44 each, so they look like two versions of the shooter;
  - INT0000 (its INT3000 rollers) and INT_1000 (INT_MK2 parts) hold 2 Kraken X60 each, so they look like two versions of the intake.

  This matches the user's earlier note that SHT0000/SHT1100 and INT0000/INT_1000 overlapped. Without one of each pair and the turret duplicate, the count is about 23 motors.
- **Hidden at top level, shown inside (open; ask the user):** DTN4481, a V16 camera mount, is hidden as a top-level instance but still shown, with its Limelight 4, inside SHT0000 (the study read one level of the tree under each subassembly). Was it on the robot? Nothing inside a subassembly is hidden; SHT3000 Feeder (in SHT0000) and two RLF02xx parts (in SHT4000_V2) are suppressed.
- **Part Studios named as old (noted):** "SPACER Copy 1" in 469_2026_DTN.
- **Code not read and features not tied (noted):** "the belts" (Show code timed out; its feature list ties every belt), and `myFeature [ee182af]` in Roller Floor (one use).
- **Geometry outside the robot:** in `main-front` and `main-top` a small rounded plate floats below and to the right of the frame. It is none of the loose parts (open).
- **Cameras (open; ask the user):** the CAD holds 14 Limelights (9 Limelight 4, 5 Limelight 3G). The comp robot ran six (pit-stop video).
  - 3 are the duplicated SHT2000 Turret under SHT4000_V2 (DTN4002, DTN4004, DTN3339).
  - 1 is the top-level DTN3339, a copy of the turret's.
  - 1 is the intake camera (INT0000 › INT_1000 › INT_1100 › INT_1003), unused at competition.

  That leaves 9:
  - in SHT0000: SHT1000 Shooter 1, the turret's DTN4002/DTN4004/DTN3339 3, and DTN4481 1 (a V16 mount hidden at the top level but still nested in SHT0000);
  - DTN3647: 3;
  - kevin shi: 1.

  Which three of these did not run?

## Dimensions seen

- Chassis 29 × 25 in module to module (masterVariables); bumper ground clearance from masterVariables (1.75 in in V16).
- Shooter wheels 4 in, flywheel 4 in brass (BOM). Roller-floor wheels 1 in urethane on 1-1/8 in stub-roller hubs (BOM).
- Belts 37T, 41T, 45T and 53T HTD 5 mm, all 9 mm wide (BOM).

## Reference shots

- **Whole robot:** `robot-iso`, `robot-front`, `robot-right` and `robot-top`, framed on the drivetrain; and `main-*`, zoom-to-fit, which shows the intake camera frustum and the floating plate.
- **Isolated:** `sht0000-*`, `sht1100-*`, `sht4000-v2-*`, `hopper-*`, `int0000-*`, `int-1000-*`, `469-2026a-dtn-0000-*`, and the camera mounts `dtn3339-*`, `dtn3647-*` and `kevin-shi-*`.
- **Context:** `context-part-2-*`, `context-part-3-*`, `context-part-3-2-*` and `context-part-4-*`.
- **Layout and Part Studios:** `tab-469-2026a-geo-*`, `tab-roller-floor-*`, `tab-sht4000-v2-*`, `tab-the-belts-*` and others.
