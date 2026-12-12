<!-- kb: {"key": "469-2026", "role": "team-reference",
 "subsystems": {"SHT0000": ["turret", "shooter"], "SHT1100": ["shooter"], "SHT4000_V2": ["indexer"], "Hopper": ["indexer"],
                "INT0000": ["intake-ground"], "INT_1000": ["intake-ground"],
                "469_2026A_DTN_0000": ["swerve", "electronics", "bumper"],
                "DTN3339": ["electronics"], "DTN3647": ["electronics"], "kevin shi": ["electronics"]},
 "instances": {"SHT0000": "as-built", "SHT1100": "as-built", "SHT4000_V2": "as-built", "Hopper": "as-built",
               "INT0000": "as-built", "INT_1000": "as-built", "469_2026A_DTN_0000": "as-built",
               "DTN3339": "as-built", "DTN3647": "as-built", "kevin shi": "as-built",
               "Part 2": "unknown", "Part 3": "unknown", "Part 4": "unknown", "CLM1010": "unknown",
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

Re-studied on 2026-12-11 (study.json version 2) from the team's **Main** workspace, after the user hid every top-level instance that was not on the real robot. To leave the team document untouched:
1. With the user's go-ahead, a version **"As-built view (study)"** was created in Main. This study's `url` points at it.
2. Main was copied to a private document in Claude FRC Robots, which was studied with `--hidden-off-robot` and then trashed.

The study read a 976-row structured BOM with Name and Material columns; the 53 rows under hidden instances are left out of the counts. It also took 64 screenshots.

## Overview

A square swerve robot with:
- a turreted flywheel shooter (SHT0000, flywheel module SHT1100) on top of a holed-tube superstructure;
- a roller floor (SHT4000_V2) and a hopper (Hopper) feeding the turret;
- a pivoting ground intake (INT0000 with the INT_1000 gearbox);
- Limelight cameras: the BOM lists Limelight 4s in DTN3647 (3), kevin shi (1) and SHT0000 (3), plus a Limelight 3G in DTN3339. Whether all seven Limelight 4s were fitted at once is not clear from the CAD.

Top-level instances and how they relate to the real robot:

- **As-built:**
  - SHT0000 (turret, shooter group and superstructure)
  - SHT1100 (flywheel)
  - SHT4000_V2 (roller floor)
  - Hopper
  - INT0000 and INT_1000 (intake and its gearbox)
  - 469_2026A_DTN_0000 (drivetrain, electronics, bumpers)
  - DTN3339, DTN3647 and "kevin shi" (the current camera mounts)
- **Hidden by the user, so excluded:**
  - DTN4481, what and whit (the V16 camera mounts, since replaced)
  - Limelight 4 Camera
  - CLM5000
  - "Part 1"
  - "Part 2 <2>"
- **Suppressed:** CLM0000.
- **Broken:** "Faaaa" fails to resolve.
- **Unknown, still visible:** the loose parts "Part 2 <1>", "Part 3" and "Part 4", and the climber part CLM1010. The user said earlier that the climber never went on the robot, so CLM1010 needs checking.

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
- **Cameras.** INT0000 carries a camera field-of-view frustum modelled as a large surface, which dwarfs the robot in `main-iso` and `int0000-*`. Judge proportions from `main-front`, `main-right`, `main-top` and the subsystem shots.

## Made vs bought

From the BOM (`source` tags checked against the shots; the rows under hidden instances are left out).

- **Bought (COTS): 416 part rows, 1,002 pieces.**
  - From FRCDesignLib: WCP shafts, bearings, gears, pulleys, belts, stub rollers and tube plugs; SDS MK5n modules; Kraken X60/X44; CTRE and REV electronics; Limelights; McMaster hardware.
  - Not from FRCDesignLib, still COTS: the Pololu regulators, imported as vendor STEP files (the user confirmed, 2026-12-11).
- **Made by the team: 454 part rows, 578 pieces.** Parts carry the subsystem's code: SHT1101A, DTN1001, INT_3202, INT_MK2_1100-C, RLF0201 for the roller floor. Leftover "Part N" bodies appear in most subassemblies.
  - **Aluminum - 6061, 169 pieces:** frame and gusset plates, shooter side plates, intake plates, `Tube 1"x1"x23"` and `Tube 2"x1"x11.688"`.
  - **Printed, about 200 pieces**, written in five different ways:
    - "PETG" (123);
    - a generic "3D Printed" (58);
    - "3D Printed PLA" (10);
    - "3D Printed PETG" (7);
    - "Glass-filled nylon (35%)" (15) for the stiffest intake brackets.

    The `0.196" ID Custom Spacer (… OD, … L)` spacers and two `36t Custom HTD 5mm Pulley (…)` pulleys are prints made from a generator or a configurable part. Their names don't match Belt & Pulley Gen's format ("HTD 5mm 36 Tooth Custom Pulley"), so the source is unidentified.
  - **Polycarbonate, 49 pieces:** roller-floor plates, hopper walls and guards.
  - Others: carbon-fiber epoxy tubes (6), Acetal/Delrin hopper slides (8), 7075 and 5052 aluminium, birch bumper backing with XPE foam, and an HDPE bellypan part (DTN3001).
- **Team parts with no material: 82 rows.** Mostly "Part N" leftovers, hopper parts (INT_MK2_20xx) and camera-mount pieces.
- **Lesson:** 469 sets a material on most of its parts, but the names are inconsistent: five spellings for printed plastic, and both "Aluminum - 6061" and "6061-T6". A design should use one name per material (see the Materials table in the skill's push-loop reference).

## Dimensions seen

- Chassis 29 × 25 in module to module (masterVariables); bumper ground clearance from masterVariables (1.75 in in V16).
- Shooter wheels 4 in, flywheel 4 in brass (BOM). Roller-floor wheels 1 in urethane on 1-1/8 in stub-roller hubs (BOM).
- Belts 37T, 41T, 45T and 53T HTD 5 mm, all 9 mm wide (BOM).

## Reference shots

`main-front`, `main-right`, `main-top`, and `main-iso` (which is dominated by the intake camera frustum). Isolated: `sht0000-*`, `sht1100-*`, `sht4000-v2-*`, `hopper-*`, `int0000-*`, `int-1000-*`, `469-2026a-dtn-0000-*`, and the camera mounts `dtn3339-*`, `dtn3647-*`, `kevin-shi-*`. Layout: `tab-469-2026a-geo-*`; Part Studio tabs `tab-roller-floor-*`, `tab-sht4000-v2-*`, `tab-the-belts-*` and others.
