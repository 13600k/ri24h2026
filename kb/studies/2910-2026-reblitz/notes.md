<!-- kb: {"key": "2910-2026-reblitz", "team": 2910, "year": 2026,
 "subsystems": {"22 - 2026 R2 Drivebase": ["swerve", "bumper", "electronics"], "32 - R2 Shooter & Feeder": ["shooter", "hood", "indexer"],
                "42 - R2 Intake Assembly": ["intake-ground"], "62 - R2 Hopper": ["indexer"]},
 "instances": {"22 - 2026 R2 Drivebase": "as-built", "32 - R2 Shooter & Feeder": "as-built", "42 - R2 Intake Assembly": "as-built",
               "62 - R2 Hopper": "as-built", "32 - R2 Shooter & Feeder › Fuel": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square SDS MK5n swerve on machined 7075/7050 holed frame rails, lowered 1/16 in with spacers, a machined 7075 grid brainpan and a TPU battery tray with a quick-release pin",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}], "frame": "21-01-01..04: 7075 outer rails and crossbeams, 7050 inner rails", "lowering": "1/16 in swerve lowering kit spacers x8"}},
 {"kind": "shooter", "summary": "full-width drum shooter: a 4 in OD x 23 in aluminium drum wrapped in DKL grip tape, driven by a four-Kraken X60 gearbox, with a brass flywheel for inertia",
  "params": {"drum": "4 in OD, 3.875 in ID, 23 in long 6061 tube, 1/8 in DKL grip tape", "motors": [{"model": "Kraken X60", "n": 4, "via": "'4 Motor Gearbox Plate' (estimate: these four drive the drum)"}], "flywheel": "brass flywheel with 10T pulley", "sensors": "2 CTRE CANrange"}},
 {"kind": "hood", "summary": "hood of two 1.25 in OD roller assemblies on 7075 side plates, its angle set through a curved rack",
  "params": {"rollers": "1.25 in OD x 23 in tubes", "motors": [{"model": "Kraken X44", "n": 1}]}},
 {"kind": "indexer", "summary": "feeder: a roller floor of sprocket-hub rollers and thin aluminium rollers, then a row of nine 2.25 in compliant wheels that kicks fuel up into the drum",
  "params": {"wheels": "9x 2.25 in compliant 35A, 1 in wide, 1/2 in hex", "rollers": "7 single-sprocket-hub roller assemblies, 3 thin aluminium rollers", "motors": [{"model": "Kraken X60", "n": 4, "role": "feeder and floor (estimate)"}]}},
 {"kind": "indexer", "summary": "hopper: a riveted polycarbonate box with slotted side walls and a chamfered front, on bent 5052 brackets and a 7075 support bar",
  "params": {"walls": "polycarbonate, 2.38 lb top", "brackets": "5052 bent sheet", "fasteners": "112 #10-32 BHCS with 112 washers"}},
 {"kind": "intake-ground", "summary": "pivoting full-width intake: a 2 in roller with a silicone sleeve and two 1 in dead-axle rollers on 7075 pivot and side plates, folding inside the frame",
  "params": {"motors": [{"model": "Kraken X60", "n": 3}], "rollers": "2 in polycarbonate tube with silicone sleeve, 1 in dead axles", "guards": "5052 bent belt guards"}},
 {"kind": "bumper", "summary": "green bumpers in two halves, on HDPE backing instead of plywood, with WCP bumper foam and aluminium corner brackets",
  "params": {"backing": "HDPE (High-Density Polyethylene)", "foam": "WCP Bumper Foam", "halves": 2}},
 {"kind": "electronics", "summary": "CTRE PDP 2.0, roboRIO 2, Pigeon 2, VH-109 radio and one Limelight 4 in a printed Onyx mount and cover",
  "params": {"pdh": "PDP 2.0", "cameras": "1 Limelight 4", "sensors": "2 CANrange"}}
]} -->
# 2910 Jack in the Bot, 2026 REBUILT, robot 2 ("ReBlitz")

Studied in the browser on 2026-12-12 through the team's view-only link to the "P1 - Public Release Branch" of "12 - 2026 ReBlitz Top Level Assembly", on 2910's enterprise domain (study.json version 3, the one-sweep study). The user sent this one with three other REBUILT robots.

2910 built two 2026 robots, Blitz and ReBlitz. This is ReBlitz ("Robot 2", "R2"). Spectrum lists Blitz as a separate document (`2910-2026-blitz` in `kb/sources/exemplars.json`, still todo).

The sweep read:
- the top assembly and its 4 subsystem assemblies, each inserted from its own document;
- one level of the tree under each (279 instances);
- a 396-row structured BOM with Name, Description, Material, Mass and Appearance;
- 16 screenshots, including drivetrain-framed `robot-*`.

The view-only link opens none of the subsystem documents, so no Part Studio or Show code was readable. This is the most complete BOM studied so far: only 12 rows have no mass and 7 team parts no material.

## Overview

A compact, closed box. A polycarbonate hopper sits on a square swerve base, with a full-width drum shooter across the top at one end and a pivoting intake that folds inside the frame at the other (`robot-right`). Fuel comes over the intake into the hopper and rides a roller floor to a row of compliant wheels. Those kick it up into a 23" long drum under a two-roller hood. There is no turret: the drum is as wide as the frame, so the robot aims by turning.

Top-level layout (`robot-top`, `robot-right`):
- **22 - 2026 R2 Drivebase:** frame, modules, electronics, battery and bumpers.
- **32 - R2 Shooter & Feeder:** the drum, hood, feeder wheels, roller floor, Limelight, radio and CANranges, inside large pocketed 7075 side plates (`32-r2-shooter-feeder-iso`).
- **42 - R2 Intake Assembly:** the pivoting intake.
- **62 - R2 Hopper:** the polycarbonate box.

## How it fits

- **A drum, not a flywheel pair.** The shooter is a single 4" OD aluminium tube, 23" long, wrapped in 1/8" DKL grip tape. It is driven by a four-Kraken X60 gearbox ("4 Motor Gearbox Plate", 7075), with a brass flywheel on a 10T pulley adding inertia. A drum this wide fires fuel anywhere across the robot's width without lining it up.
- **Feeding through compliant wheels.** Nine 2.25" compliant wheels on one 1/2" hex shaft span the width under the hood plate (`32-r2-shooter-feeder-front`). They take fuel off the roller floor and push it into the drum. Two CTRE CANrange sensors watch the path.
- **Hood on a rack.** The hood's two 1.25" OD roller assemblies ride 7075 side plates, and a curved rack (visible in `robot-right`) sets its angle from a Kraken X44 (*estimate*).
- **The intake folds inside the frame perimeter.** Its 7075 pivot and side plates carry a 2" polycarbonate roller with a silicone sleeve and two 1" dead-axle rollers. 5052 bent belt guards cover the belts. One X60 pivots it through a gearbox and jackshaft, and two run the rollers (*estimate* from the plate names).
- **Machined everything.** Frame rails, crossbeams, the brainpan, the battery plate and most plates are 7075 (7050 for the inner rails), machined with dense hole patterns and pockets. 6061 is kept for tubes, spacers, standoffs and gussets.
- **Battery handling:** a TPU battery tray, a 7075 battery plate, a nylon pin mount and a McMaster knob-grip quick-release pin.
- **Bumpers on HDPE.** The backing is HDPE sheet, not plywood, in two halves with WCP bumper foam and 6061 corner brackets (`robot-top`: the split at front and back).
- **Fasteners fully modelled, with washers.** The hopper alone has 112 #10-32 BHCS, each with a flat washer, which suits screws through polycarbonate.

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. 2910 names its own parts by number in the Name column (subsystem, assembly, part: `21-01-04`), with the words in Description ("Inner Frame Rails"). The first sweep read these as vendor STEP file names; the rules were fixed this session.

- **Bought (COTS): 213 part rows, 1,245 pieces.** By origin:
  - other, 538: FRCDesignLib parts without vendor numbers (compliant wheels, bearings, hex spacers), the SDS MK5n modules, Krakens and CTRE electronics;
  - Onshape Standard Content fasteners, 486;
  - McMaster, 190;
  - generated, 22 (belts);
  - vendor part numbers, 8;
  - a vendor STEP file, 1.
  - **Fasteners:** 510 screws, 151 standoffs and spacers, 114 washers, 73 nuts, 58 rivets and 19 retainers, 59% of all part pieces. That is the highest share studied so far.
- **Made by the team: 154 part rows, 330 pieces.** Printed hex spacers inside spacer stacks count as made.
  - **By process:**
    - turned, 99: 7075 hex shafts cut to length ("1/2" Hex (25.125")"), 6061 standoffs and spacers given as OD/ID/length, and round rod;
    - router-cut plate, 88;
    - printed, 76;
    - unknown, 31;
    - cut tube, 22: the drum (4" OD, 23"), the hood rollers (1.25" OD), 1.5" OD rollers, 1x1 tube and the "Left-Half Box Tube"s;
    - bent sheet, 12;
    - soft goods, 2.
  - **By material family:**
    - **6061, 116 pieces:** tubes, spacers, standoffs, gussets and round rod.
    - **7075, 54:** the plates and the hex shafts.
    - **7050, 2:** the inner frame rails.
    - **5052, 12:** bent brackets and belt guards.
    - **Printed, 77:** 30 Onyx (Limelight mount and cover, tube plugs, 40T and 20T pulleys), 6 PLA, 6 glass-filled nylon (hood idler pulley, pivot bearing retainers), 1 PETG, and 34 that say only "3D Printed": the custom spacers.
    - **Polycarbonate, 11:** the hopper walls and the intake roller tube.
    - **HDPE, 10:** bumper backing and plates.
    - **Silicone, 14:** roller sleeves and grip tape, bought stock cut to size.
    - Polypropylene, 4: a McMaster 1939K134 part modelled as "Blades" and "Body", *estimate*: a fan.
    - One "CF Foam Sandwhich Board" (carbon-fibre foam-core panel).
- **Team parts with no material: 7 rows.**
  - 21-02-15, 32-01-47, 42-02-01 to 42-02-04 and one "Part 1": *estimate*, small printed or cut parts.
  - The "Fuel" ball, a game-piece model, labelled `excluded` and left out of the counts above.
- **Naming:**
  - 129 of 165 team rows (78%) carry a digit-group number. The first two digits are the subsystem (21 and 22 drivebase, 32 shooter and feeder, 42 intake, 61 and 62 hopper). Assemblies carry two groups and a name ("32-17 Hood Assembly").
  - Only one row is a generic "Part N".
- **Appearance:** 7075 is anodised dark grey or left light grey, 6061 light or dark grey, prints dark grey (Onyx), compliant wheels and foam green, and polycarbonate translucent grey.
- **Mass (BOM):** 139.5 lb in all, with 12 rows that have no mass.
  - Battery: 12.9 lb.
  - Bumpers: 14.0 lb.
  - Everything else: **112.6 lb**.
  - By subsystem: drivebase 29.2 kg (with the battery and bumpers), shooter and feeder 21.8 kg, intake 8.0 kg, hopper 4.3 kg.

## Feature scripts

Not readable. The four subsystem documents don't open through the view-only link ("did not open (no access through this share?)", 2026-12-12). The robot document holds only the top-level assembly and a drawing.

What the BOM shows of the team's tools:
- **Configurable "Custom" parts:** "Custom Spacer" and "Custom Spacer Stack" with "1/2" Hex Bore", and "24t Custom HTD 5mm Pulley (0.813" Wide, SplineXS Insert)" (*likely* FRCDesignLib), printed.
- **Belt rows from a belt generator:** 22.
- **Origin Cube** in each subassembly, hidden, as layout references.

Every other part is a numbered Part Studio part, so the Part Studios are probably organised by assembly number.

## Caveats

The sweep's caveats list (study.json `caveats`), answered. 2910 isn't the user's team, so there is no owner to ask.

- **Cameras in the CAD, 1 Limelight 4 (resolved from context):** one camera, on the shooter in a printed Onyx mount with a cover. The first sweep counted 3, because the mount and cover are numbered parts whose Description says "Limelight". That rule is fixed.
- **Game piece in the BOM, 32 - R2 Shooter & Feeder › Fuel (resolved):** a reference ball sitting in the shooter (`robot-iso`, gold). Labelled `excluded` by BOM path, so it is out of the counts.
- **Team parts without material (noted):** 7 rows, listed above.
- **Printed parts without the plastic (noted):** the 34 "3D Printed" custom spacers. *Estimate:* PLA or Onyx, like the other prints.
- **Linked documents not readable (open):** all four subsystem documents.
- **Rules fixed with this robot:**
  - The first sweep also raised "duplicate subassembly: Custom Spacer Stack" and "hidden inside a subassembly: … Origin Cube". The spacer stacks are a generator's generic name in different subsystems, and Origin Cubes are hidden layout references the BOM leaves out. Neither is raised now.
  - 2910's digit-group part numbers are team parts, not STEP file names.
  - OD/ID/length descriptions are tube or turned stock.
  - The RSL is bought.

## Dimensions seen

- Drum: 4" OD, 3.875" ID, 23" long (BOM). Hood rollers: 1.25" OD x 1.125" ID, about 23.1" and 23.3" (BOM). Other rollers: 1.5" OD x 1.37" ID, 25.188" (BOM).
- Hex shafts: 1/2" hex, 24.5" to 26.813" (BOM).
- Feeder wheels: 2.25" compliant, 35A, 1" wide, nine across (BOM).
- Swerve lowering spacers: 1/16" (BOM).
- *Estimate* from `robot-right`: the robot is about 19" tall above the bumper bottom, and the frame about 26" square. The bumper bottom sits at least 2.5" off the floor (`rebuilt-2026-bumper-zone`), so the top is about 21.5" up, just under the trench arm's 22.25" (`rebuilt-2026-trench`). So the robot is *likely* built to pass under it.

## Reference shots

- Framed on the drivetrain: `robot-iso`, `robot-front`, `robot-right` (side: intake, hood rack, drum), `robot-top`.
- Zoom to fit: `main-*`.
- Isolated: `22-2026-r2-drivebase-*`, `32-r2-shooter-feeder-*` (drum, hood, feeder wheels, roller floor), `42-r2-intake-assembly-*`, `62-r2-hopper-*`.
