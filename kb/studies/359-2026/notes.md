<!-- kb: {"key": "359-2026", "team": 359, "year": 2026,
 "subsystems": {"Drivebase Assembly": ["swerve", "intake-ground", "indexer", "electronics"], "Turret Assembly": ["turret", "shooter", "hood"],
                "Climber Assmbly": ["climber"], "Bumper Assembly": ["bumper", "indexer"]},
 "instances": {"Main": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "SDS MK5n swerve on 6061 frame rails with MK5 corner blocks; three 6061 'turret table legs' rise from the frame to carry the turret plate",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}], "frame": "Dt front/back/left/right framerail, 6061-T6"}},
 {"kind": "intake-ground", "summary": "telescoping over-bumper intake on two racks driven by 40T 7075 pinions; it carries the hopper's front and side polycarbonate walls, so the hopper grows when the intake deploys",
  "params": {"extension": "rack and pinion: Outer Intake Rack and Inner Tapped Intake Rack on 40t pinions (7075), printed 10t idler pinions", "roller": "24.75 in polycarbonate dead-axle tube with printed HTD endcaps", "motors": [{"model": "Kraken X60", "n": 2, "role": "roller and extension (estimate)"}]}},
 {"kind": "indexer", "summary": "roller floor of polycarbonate dead-axle tube rollers (Tube Roller System, Custom, Latheless), then a bottom and top conveyor through a tunnel and a kicker with 2 in Stealth wheels into the turret",
  "params": {"floor": "6x 23.875 in, plus 14.375, 14 and 2x 13.375 in rollers", "kicker": "2x 2 in Stealth wheels 50A, PLA ramp, 6.625 in roller", "motors": [{"model": "Kraken X44", "n": 4, "role": "floor, bottom conveyor, top conveyor, kicker (estimate)"}]}},
 {"kind": "turret", "summary": "turret on a Kaydon KA070XP0 thin-section bearing held by a four-piece CNC clamp plate, turned through an 80T 6061 ring gear by a Kraken X44, in the back-left corner on a raised turret plate",
  "params": {"bearing": "Kaydon KA070XP0 (7 in bore)", "ring gear": "80T Turret Gear CNC, 6061", "drive": "Kraken X44, 12t SplineXS and 14t steel 20 DP pinions to 32t, then a 10t 10 DP pinion to the ring (estimate)", "motors": [{"model": "Kraken X44", "n": 2, "role": "turret and a vertical feed roller (estimate)"}]}},
 {"kind": "shooter", "summary": "hooded flywheel shooter ('Static Shooter') on 6061 side plates, four belted Kraken X44s, 3 in Stealth wheels",
  "params": {"wheels": "3x 3 in Stealth 60A, 1/2 in hex", "motors": [{"model": "Kraken X44", "n": 4, "via": "18t SplineXS HTD pulleys"}], "belts": "HTD 5 mm, 9 mm wide: 45T, 55T, 85T, 110T"}},
 {"kind": "hood", "summary": "hood on 6061 arm plates moved by a printed 45T 10 DP rack gear, with three sushi rollers along it",
  "params": {"rack": "45T 10DP Hood Rack Gear, PLA", "rollers": "3x Sushi Roller 60A, 3/8 in hex"}},
 {"kind": "climber", "summary": "AndyMark Climber in a Box, one stage (am-4667): 1.5x1.5x30 in drilled tube, 1.5 in winch, a Kraken X60 on a MAXPlanetary, and Double Hooks V3 at the top, tied to the turret plate",
  "params": {"kit": "am-4667 1 Stage Climber in a Box, renamed 'rebuild-jeff V1'", "motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary 3:1 slices"}], "hooks": "Double Hooks V3, 6061"}},
 {"kind": "bumper", "summary": "three-piece bumpers (front-sides, back left, back right) on birch plywood with pool-noodle foam, stainless corner brackets and 6061 square-tube mounts; the rear hopper walls and roof hang on the bumper assembly",
  "params": {"backing": "Birch", "foam": "pool noodle", "sections": 3, "hopper": "Real Left/Right Bumper Hopper and Bumper Hopper Roof, polycarbonate"}},
 {"kind": "electronics", "summary": "PDP 2.0, roboRIO 2.0, Pigeon 2.0, CANdle and a 120 A main breaker on an HMI plate, and five Limelight 4s on printed mounts around the turret plate",
  "params": {"cameras": "5 Limelight 4: back, left, right, back right, and one on an aluminium post (Pole LL Mount)"}}
]} -->
# 359 Hawaiian Kids, 2026 REBUILT ("359 2026 V2")

Studied in the browser on 2026-12-12 through the team's view-only link to "359 2026 V2 - PUBLIC RELEASE" (study.json version 3, the one-sweep study). The user sent this one with three other REBUILT robots. Spectrum lists a second 359 link (`359-2026-v1` in `kb/sources/exemplars.json`, still todo).

The release document holds one assembly. Its only instance, "Main", is a version of another document, "359 Rebuild 2026 - Main Robot", and Main holds the whole robot: Drivebase Assembly, Climber Assmbly, Turret Assembly and Bumper Assembly. This is the first wrapped robot studied. The first sweep grouped everything under "Main" and isolated only Main, so the tooling learned to unwrap it, and `--only shots` re-took the isolated shots of the four children.

The sweep read:
- one level under Main (4 subassemblies);
- a 654-row structured BOM with Name, Description, Part number, Material, Mass and Appearance;
- 18 screenshots, including drivetrain-framed `robot-*`.

No Part Studio code was readable (see Feature scripts).

## Overview

A square swerve robot with a turret in the back-left corner and a climber beside it (`robot-top`). A telescoping intake runs out the front on racks and pulls the hopper's front and side walls with it (`robot-right`: intake out, the polycarbonate wall extended over it). Fuel crosses a floor of polycarbonate rollers. A bottom and a top conveyor carry it through a tunnel to a kicker, which feeds the turret's shooter. Five Limelight 4s sit on the raised turret plate.

Grouping (the wrapper's children):
- **Drivebase Assembly** (38.5 kg with the battery): frame, modules, intake, roller floor, conveyors, kicker and electronics.
- **Turret Assembly** (7.5 kg): turret, shooter, hood, cameras and wiring trays.
- **Climber Assmbly** (1.3 kg, low: see Caveats): AndyMark's one-stage Climber in a Box.
- **Bumper Assembly** (6.0 kg): three bumper sections, plus the rear hopper walls and roof.

## How it fits

- **The hopper grows with the intake.** The "Front Hopper Wall", "Left Hopper Wall" and "Right Hopper Wall" (polycarbonate) are parts of the intake ("Intake-"), so deploying the intake extends the hopper over it. The rear walls ("Real Left/Right Bumper Hopper") and the "Bumper Hopper Roof" hang on the bumper assembly. Compare 316's telescoping hopper, which moves separately on its own rack.
- **Rack-and-pinion intake.** Two racks per side (an outer rack, and an inner tapped rack) run on 40T 7075 pinions, with printed 10T idler pinions below and printed "Teflon" intake blocks as slides. A crash bar spans the front. Two Kraken X60s in the drivebase are *likely* the roller (one sits in "Intake-") and the extension, through the "Lintake 1st stage gearbox".
- **Latheless rollers.** Every roller is a polycarbonate "Deadaxle Tube" cut to length, with printed ABS HTD endcaps and printed spacers, made by a configurable "Tube Roller System (Custom, Latheless)". It needs no lathe work.
- **A tunnel to the turret.** Bottom and top conveyors (6061 tunnel plates, one Kraken X44 each) lift fuel from the floor. Then a kicker (X44, two 2" Stealth wheels, a printed ramp and a vertical roller) feeds the turret through its bearing's 7" bore (*estimate* from `robot-iso`).
- **The turret** rides a Kaydon KA070XP0 thin-section bearing, clamped by a "4-piece" CNC main plate and inner and outer race clamps ("Sean Imported Turret Parts": parts brought in from another design). An 80T 6061 ring gear is driven by a Kraken X44 through two 20 DP stages and a 10 DP pinion (*estimate* from the gear list). The turret sits on a plate raised on three 6061 "turret table legs" above the drivebase.
- **The shooter**, a "Static Shooter" on 6061 side plates with a "Stffenator" cross brace, uses four Kraken X44s on 18T SplineXS pulleys and 3" Stealth wheels. The hood swings on 6061 arm plates moved by a printed 45T 10 DP rack gear, with three sushi rollers along it (`turret-assembly-iso`).
- **The climber is a kit.** The climber is AndyMark's am-4667 one-stage Climber in a Box with its 1.5" winch, driven by a Kraken X60 through a MAXPlanetary. "Double Hooks V3" sit at the top (`climber-assmbly-iso`), and a 1.5x1.5 tube ties the climber to the turret plate.
- **Five cameras.** Limelight 4 mounts called Back, Left, Right and Back Right, plus a "Pole LL Mount" on an aluminium post, ring the turret plate. They are fixed to the frame, not on the turret (*estimate* from `turret-assembly-iso`).
- **Bumpers:** birch plywood, pool-noodle foam, 300-series stainless corner brackets and 6061 square-tube mount plates, in three sections (`bumper-assembly-iso`).

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. 359 uses plain descriptive names, with no part numbering scheme.

- **Bought (COTS): 425 part rows, 1,240 pieces.** By origin:
  - vendor part numbers, 479: SDS MK5n, Kraken X60/X44 (WCP-0940/0941), REV MAXPlanetary, WCP gears, pulleys and bearings, AndyMark kit parts (am-4646, am-4663 …), CTRE electronics, and the climber kit's 96 "REV-21-2120" rows;
  - McMaster, 256;
  - other, 240;
  - Onshape Standard Content fasteners, 149;
  - vendor STEP, 90: the Kaydon turret bearing, modelled with its 87 balls, two races and a separator;
  - generated, 26 (belts).
  - **Fasteners:** 366 screws, 146 nuts, 100 standoffs and spacers, 43 washers, 45% of part pieces.
  - The AndyMark kit model gives nearly every part, including nuts, bearings and screws, the material "Aluminum - 6061", so its COTS materials are wrong.
- **Made by the team: 161 part rows, 229 pieces.** The Brainboxes network switch ("Brainbox") counts as bought since 2026-12-13.
  - **By process:**
    - router-cut plate, 95: 6061 plates, polycarbonate walls and covers, birch bumper backing;
    - printed, 95;
    - cut tube, 15: the polycarbonate roller tubes and the 1.5x1.5 tie tube;
    - unknown, 13;
    - turned, 4;
    - machined, 4: the stainless bumper corner brackets;
    - soft goods, 3: pool noodles.
  - **By material family:**
    - **6061, 77 pieces:** frame rails, intake and shooter plates, turret clamp plates and ring gear, bumper mounts. Spelled "6061-T6" and "Aluminum - 6061".
    - **7075, 4:** the 40T rack pinions.
    - **Printed, 95:**
      - 39 PLA: motor spacers, hood rack gear, the kicker ramp, LL4 mounts, wiring trays, intake blocks;
      - 28 ABS: the roller endcaps;
      - 28 that say only "3D Printed": the custom spacers.
    - **Polycarbonate, 27:** hopper walls and roof, covers, roller tubes.
    - **Wood, 3:** birch bumper backing. **Foam, 3:** pool noodles.
    - **Stainless, 4:** bumper corner brackets.
    - **None, 17 pieces.**
- **Team parts with no material: 13 rows.** Brainpan, Outer Intake Rack, Inner Tapped Intake Rack, Intake Washer Plate, Roller Indexer Gearbox Plate, Shooter Guard, "Composite part 1", "ll4 back right mount v2" and five "Part15" (pieces of the LL4 mounts).
- **Naming:** descriptive names ("Dt left framerail", "Kicker Gearbox Plate"), with a few jokes ("BIGUS Shooter Mount", "NOGUS endconnector"). There are no codes, and 5 generic rows.
- **Appearance:** 6061 is light grey, prints and Krakens black, polycarbonate clear, and bumpers red with white "359".
- **Mass (BOM):** 117.3 lb in all, with 124 rows that have no mass (96 of them the climber kit's REV-21-2120 rows).
  - Battery: 12.9 lb.
  - Bumpers: 13.2 lb.
  - Everything else: **91.3 lb**, low by the missing climber kit parts.

## Feature scripts

Not readable. The release document's only tab is the "359 2026 V2" assembly. "Open linked document" on Main opened "359 Rebuild 2026 - Main Robot" (a version), and its page listed 0 Part Studios: it is another assembly document whose parts live in further documents, which the view-only link doesn't open.

What the BOM shows of the team's tools:
- "Tube Roller System (Custom, Latheless)", a configurable roller generator (polycarbonate tube, HTD endcaps, spacers), 14 rollers.
- Configurable "Custom Spacer" parts ("0.541" ID Custom Spacer (0.75" OD, 0.25" L)"), printed.
- "24t Custom HTD 5mm Pulley (1.188" Wide, 1/2" Hex)", printed PLA (*likely* FRCDesignLib's custom pulley).
- Belts from a belt generator: 26.

## Caveats

The sweep's caveats list (study.json `caveats`), answered. 359 isn't the user's team, so there is no owner to ask.

- **CAD error, Main <1> (noted):** "Subassembly contains error", and "Part(s) inside are fixed". It is a public release of a versioned assembly; the shots show a complete robot.
- **Cameras in the CAD, 5 Limelight 4 in the Turret Assembly (open):** five mounts, each with its own name and printed or post mount, so they are not one camera mounted twice. Whether all five ran at events is unknown. Count 5 as built, with 3 to 5 the plausible range.
- **One model on many rows, Climber Assmbly › REV-21-2120 (resolved from context):** 96 one-body rows with no material or mass inside AndyMark's climber kit, *estimate*: one imported REV model split into bodies. The COTS row count is 95 too high, and the climber's mass is missing it.
- **Team parts without material (noted):** 13 rows, listed above.
- **Material spelled several ways (noted):** "6061-T6" and "Aluminum - 6061"; "3D Printed PLA" and "PLA".
- **Printed parts without the plastic (noted):** 28 "3D Printed" custom spacers. *Estimate:* PLA, like the team's other prints.
- **Bought kit with team parts inside (noted):** the climber kit, renamed "rebuild-jeff V1 am-4667 …", counts as bought. Its "3DP Climber Clamp Block" counts as made, because of its print material. "Double Hooks V3" and a "1x1 Simple Example Tube" inside it still count as bought; the hooks are *likely* the team's (a V3, 6061).
- **Rules fixed with this robot:**
  - A wrapper assembly's children are the groups.
  - `--only shots` re-takes the robot and isolated shots.
  - Restoring visibility tries several canvas spots: the first sweep's "restore visibility: no Show all instances" came from the robot covering the one spot it tried.
  - Also new: print materials mean the team made the part; "Pool Noodle" is foam; wood is router-cut plate; underscore tube names are tube stock; a vendor SKU inside a name marks a kit; and the split-model caveat.

## Dimensions seen

- Rollers (polycarbonate dead-axle tubes, BOM): intake 24.75"; floor 6 × 23.875", 14.375", 2 × 14"; indexer 2 × 13.375"; kicker 6.625".
- Turret bearing: Kaydon KA070XP0, 7" bore (BOM).
- Climber: 1.5x1.5x30" drilled tube, 1.5" winch spool (BOM).
- Shooter wheels 3" Stealth 60A, kicker wheels 2" Stealth 50A (BOM).
- *Estimate* from `robot-right`: deployed, the intake reaches about 10" past the front bumper (scaled from the bumper, taken as 34" long).

## Reference shots

- Framed on the drivetrain: `robot-iso` (turret, conveyor rollers, cameras), `robot-front`, `robot-right` (intake deployed on its racks, hopper wall extended), `robot-top` (turret back-left, climber back-centre).
- Zoom to fit: `main-*`.
- Isolated: `main-2-*` (the whole wrapped robot), `drivebase-assembly-*` (intake, roller floor, conveyors), `turret-assembly-*` (turret, shooter, hood, cameras), `climber-assmbly-*`, `bumper-assembly-*`.
