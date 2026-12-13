<!-- kb: {"key": "1987-2026",
 "subsystems": {"Drive Train Assembly": ["swerve", "indexer", "bumper", "electronics"], "Hopper": ["indexer"],
                "V3 shooter": ["turret", "shooter", "hood"], "V5 intake": ["intake-ground"], "Limelight 4 Camera": ["electronics"]},
 "instances": {"Hopper": "as-built", "Drive Train Assembly": "as-built", "V3 shooter": "as-built", "Limelight 4 Camera": "as-built",
               "FRC Game Piece": "excluded", "V5 intake": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "WCP Swerve X2 modules (simplified bodies) in a frame of 2x1 tube, a billet side rail and plate crossbars, a bent 5052 'Brainpan' for electronics and a polycarbonate underplate",
  "params": {"modules": "WCP Swerve X2 with X2i + CANnect (simplified models)", "count": 4, "motors": "not modelled (simplified modules)", "frame": "2x1 tube 16.5 and 21.5 in, 'Side Billet Frame Rail', 6061 front/rear crossbar plates, printed swerve corners"}},
 {"kind": "indexer", "summary": "'dye rotor': a spinning round hopper floor inside a 12-segment circular wall ('1:00 Wall' ... '12:00 Wall'), driven by two Kraken X60 through a Thrifty cycloidal reducer",
  "params": {"motors": [{"model": "Kraken X60", "n": 2}], "reducer": "Thrifty cycloidal (mounting plate in the BOM)", "wall": "12 clock-numbered segments"}},
 {"kind": "indexer", "summary": "'Hopper': a printed vertical tube with a spiral ramp at its foot and a swinging arm of stacked wheels that pushes fuel from the rotor into the tube, up to the turret",
  "params": {"tube": "printed PLA 'toob' (0.86 lb) and '3dp rämp'", "drive": "15t steel 12 DP bevel gears and an 18t #25 sprocket on 3/8 in ThunderHex", "motors": "none in this subassembly (estimate: driven from the rotor)"}},
 {"kind": "turret", "summary": "turret ring on top of the central tube ('top donut', 'bottom donut') driven by helical gears from a Kraken X60 on a 5:1 MAXPlanetary hung on a 1.5x1.5 tube column",
  "params": {"gears": "helical 1.0668 mm module (24 DP), 9T / 22T / 44T", "motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary 5:1"}], "column": "1.5x1.5 tube with a bent 5052 support"}},
 {"kind": "shooter", "summary": "compact turreted shooter: a 4 in urethane wheel between two Kraken X60s, with a backspin roller",
  "params": {"wheel": "4 in urethane", "motors": [{"model": "Kraken X60", "n": 3}], "pulleys": "printed custom HTD 5 mm"}},
 {"kind": "hood", "summary": "'telehood': a hood on plates, held by a constant-force spring (50 in travel, 16.5 lb) and set by a Kraken X44",
  "params": {"spring": "constant force, 50 in travel, 16.5 lb", "motors": [{"model": "Kraken X44", "n": 1}]}},
 {"kind": "intake-ground", "summary": "'V5 intake': a full-width roller intake that slides out over the front bumper on polycarbonate racks ('rack slip & slide') with 10 DP spur gears, plus steel kicker bars and 'dejamifier' guides",
  "params": {"motors": [{"model": "Kraken X60", "n": 3}], "slide": "polycarbonate racks, 18T 2.54 mm module (10 DP) gears", "rollers": "polycarbonate roller tube"}},
 {"kind": "electronics", "summary": "REV PDH, Brainboxes SW-005 network switch, CAN-bus boards, and a printed 'Eye of Souron' camera tower with three Limelight 4s plus one more Limelight on the frame",
  "params": {"cameras": "4 Limelight 4", "pdh": "REV PDH", "switch": "Brainboxes SW-005"}},
 {"kind": "bumper", "summary": "red bumpers with rounded corners and the team number, on bent 5052 backers and wood boards",
  "params": {"boards": "'Walnut, Black' (plywood stand-in)", "backers": "5052 bent sheet", "padding": "'Bumper Foam'", "cover": "nylon fabric"}}
]} -->
# 1987 Broncobots, 2026 REBUILT ("Cyclone")

Studied in the browser on 2026-12-12 through the team's view-only link (study.json version 3, the one-sweep study). The user sent this one with three other REBUILT robots. The name "Cyclone" comes from the graphic on the polycarbonate side panel.

The sweep read:
- the top assembly `2026_1987_Main` and its 6 top-level instances, all inserted from other documents;
- one level of the tree under each (56 instances);
- a 401-row structured BOM with Name, Material, Mass and Appearance;
- 20 screenshots, including drivetrain-framed `robot-*`.

The view-only link opens none of the four subsystem documents, so no Part Studio or Show code was readable. Every count below comes from the BOM. Roles come from the shots and the BOM names, and anything marked *estimate* is inferred.

## Overview

A box robot built around a round hopper. Polycarbonate walls on all sides carry sponsor graphics. The floor of the hopper is a spinning rotor (the team calls it the "dye rotor"). It feeds a printed central tube that lifts fuel to a turret on top, which carries a compact flywheel shooter. The intake slides straight out over the front bumper on racks.

Top-level layout (`robot-top`, `robot-front`, `robot-right`):

- **Drive Train Assembly**, which also holds three other things:
  - the rotor hopper (`Hopper Assembly`), with its clock-numbered circular wall;
  - the electronics (`Electrical Assembly`, `Brainpan`) and the printed "Eye of Souron" tower with three Limelights;
  - the bumpers (`Comp Bumpers (1)`).
- **Hopper**, at the centre: the printed tube and spiral ramp, with a swinging arm of stacked wheels.
- **V3 shooter**, on top: a turret ring on the tube. Under it, the turret motor hangs on a 1.5x1.5 column. The shooter and hood sit on the ring.
- **V5 intake**, front: shown deployed past the bumper (`robot-top`, `robot-right`).
- **Limelight 4 Camera <3>**, a camera placed at the top level, at the rear-right corner (`context-limelight-4-camera-3-whole-top`).
- **FRC Game Piece**, suppressed: a fuel model for reference.

## How it fits

- **A round hopper in a square frame.** The rotor and its circular wall fill nearly the whole frame (`robot-top`). Fuel anywhere in the bowl is swept around to the spiral ramp at the foot of the central tube, so the robot needs no separate conveyor.
- **Everything goes through the centre.** The tube, turret and shooter stack on the robot's vertical axis. The turret drive sits off to one side on its own column (`v3-shooter-front`), clearing the tube.
- **The turret is geared, not belted.** Helical gears of 1.0668 mm module (24 DP) take the drive from a 5:1 MAXPlanetary to the ring (9T, 22T, 44T). The ring is two printed or machined "donuts" (*estimate*: printed, since they have no material).
- **The hood is spring-balanced.** A constant-force spring (50" travel, 16.5 lb) holds the "telehood" against a Kraken X44, so the motor only positions it.
- **The intake slides, it doesn't pivot.** Polycarbonate racks ("rack slip & slide", left and mirrored) run in 6061 side plates. One Kraken X60 drives them through 18T 10 DP spur gears ("slip & slide motor plate"), and two more X60s run the rollers. Steel "kicker bars" and printed "dejamifier" guides keep fuel moving into the bowl.
- **Cameras on a printed tower.** The "Eye of Souron" (PLA, 0.86 lb) and a smaller "Mini Eye of Souron" hold three Limelight 4s on "Limelight Plate"s, high on one side of the frame. A fourth sits at the rear-right corner.
- **Bent sheet where it can be.** The Brainpan, the shooter's column support and side plates, and the bumper backers are 5052 bent sheet. Plates elsewhere are 6061.

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. All subassemblies and the camera are `linked`.

- **Bought (COTS): 198 part rows, 673 pieces.** By origin:
  - Onshape Standard Content fasteners, 231;
  - vendor part numbers, 177: Kraken X60 and X44 (WCP-0940/0941), the REV MAXPlanetary, the REV PDH, WCP and Thrifty parts, bearings, the #25 sprocket, the bevel gears, AndyMark's Limelight 4 (am-3833_4);
  - McMaster, 51;
  - generated, 14 (belts);
  - vendor STEP, 4;
  - other, 196: the simplified X2 modules, the springs, the Brainboxes network switch, and hardware without vendor numbers.
  - **Fasteners are modelled in full:** 261 screws, 86 standoffs and spacers, 67 nuts and 50 rivets, 51% of all part pieces. The shooter alone has 163 screws and 50 rivets.
- **Made by the team: 182 part rows, 240 pieces.** Since 2026-12-12 this includes the PLA prints that carry COTS names: the WCP X2I Swyft CANnect Mount, the PDH Strain Reliever, the Energy Chain Cylinder and the encoder top and bottom.
  - **By process:**
    - router-cut plate, 86 (with the bumper boards);
    - unknown, 66;
    - printed, 52;
    - turned, 14: ThunderHex cut to length, and shaft support plates;
    - bent sheet, 8;
    - soft goods, 4;
    - cut tube, 7;
    - machined, 3: the steel kicker bars.
  - **By material family:**
    - **6061 aluminium, 63 pieces:** plates such as arm, coax, motor, hood, side and crossbar plates, plus the billet side rail.
    - **Polycarbonate, 18:** hopper walls, the underplate (2.88 lb), the intake racks, ramps and the roller tube.
    - **PLA, 34:** the tube, ramp, swerve corners, the Eye of Souron, spring holders, encoder housings and the CANnect mount. Another 18 say only "3D Printed": the custom spacers.
    - **7075, 12:** ThunderHex shafts.
    - **5052, 8:** bent sheet.
    - **1060 aluminium, 4:** the three drivetrain tubes and the "Dye Rotor Hopper Plate". 1060 is close to pure aluminium and unlikely for structural tube, so it is probably a mis-pick in the material list.
    - **Wood, 4:** bumper boards set to "Walnut, Black", a plywood stand-in.
    - Plus foam, nylon fabric, urethane (the 4" wheel), acetal (the Anderson mount) and steel (the kicker bars).
- **Team parts with no material: 51 rows:**
  - the 12 rotor wall segments and 4 blocks;
  - the turret's helical gears and donuts;
  - "dejamifier" guides, the "Corner Bumper", spring guides and "cable path";
  - a few "Part N" rows.
- **Naming:** 87 of 192 team rows carry a code in the Part number column: `PRT-###` for parts and `ASM-###` for assemblies, as in "PRT-077 (arm plate)". Names are descriptive and often playful ("toob 2 electric toobaloo", "dye strongerinator", "Eye of Souron 👁️🔥"). Only 12 rows are generic "Part N".
- **Appearance:** 6061 is light grey, 7075 dark grey, PLA dark grey, and polycarbonate translucent dark grey.
- **Mass (BOM):** 131.5 lb in all, with 71 rows that have no mass.
  - Battery: 13.0 lb.
  - Bumpers: 19.3 lb.
  - Everything else: **99.2 lb**. That includes the hidden 2.88 lb underplate (see Caveats) and counts the X2 modules at 6.67 lb each, simplified.
  - By subsystem: drivetrain 40.8 kg (with the rotor, electronics and bumpers), shooter and turret 8.5 kg, intake 7.0 kg, hopper tube 3.2 kg.

## Feature scripts

Not readable. The four subsystem documents don't open through the view-only link ("Document failed to load for version", 2026-12-12), and the robot document holds only the assembly and a drawing.

What the BOM shows of the team's tools:
- **A gear generator.** Parts named "Helical 1.0668000000000002M 44T" and "Spur 2.5400000000000005M 18T" are gears given by module and tooth count: inch DP converted to millimetres, floating-point tail and all. That naming suggests a spur and helical gear FeatureScript. The catalogue's "Spur gear" custom feature makes spur or helical gears.
- **Configurable custom parts:** "Custom HTD 5mm Pulley" and "Custom Spacer" (*likely* FRCDesignLib), all printed.
- **A tube generator:** `Tube 2"x1"x13.001"` and the 16.5" and 21.5" tubes.
- **Origin Cube** in the Hopper subassembly.

## Caveats

The sweep's caveats list (study.json `caveats`), answered. 1987 isn't the user's team, so there is no owner to ask.

- **Loose part at the top level, Limelight 4 Camera <3> (resolved from context):** a Limelight 4 placed directly in the robot assembly at the rear-right corner, beside the turret column (`context-limelight-4-camera-3-whole-top`). It is on the robot, the fourth camera.
- **Hidden inside a subassembly, Drive Train Assembly › Underplate <1> (open):** a 2.88 lb polycarbonate underplate, hidden but still in the BOM. Most likely it was hidden to show the electronics in renders, not because it was off the robot. The robot mass is 99.2 lb with it and 96.3 lb without.
- **Floating instance, Hopper <1> (resolved from context):** the central tube assembly has degrees of freedom in the top assembly. It sits correctly in every shot, so this is a missing fasten (or an intentional free joint for the swinging arm), not a displaced part.
- **Simplified COTS model, Simplified Swerve X2 (resolved):** four WCP Swerve X2 modules are single bodies with the material "X2 Module", so their 8 motors are missing from the BOM. With them the robot runs **19 motors**: 11 modelled (10 Kraken X60, 1 X44) plus 8 in the modules, whose models the CAD doesn't show. A new caveat (2026-12-12), added for this robot.
- **Suppressed instances, FRC Game Piece <1> (resolved):** a fuel reference model, labelled `excluded`.
- **Cameras in the CAD, 4 Limelight 4 (resolved from context; whether all ran is open):** three on the Eye of Souron tower and one at the rear-right corner, with none duplicated. A fifth Limelight inside V3 shooter is suppressed, so it is not counted (`nestedInstances`).
- **Team parts without material (noted):** 51 rows, listed above.
- **Material spelled several ways (noted):** "Aluminum - 6061" and "6061-T6"; "3D Printed PLA" and "PLA".
- **Printed parts without the plastic (noted):** the 18 "3D Printed" custom spacers. *Estimate:* PLA.
- **Linked documents not readable (open):** Hopper, Drive Train Assembly, V3 shooter and V5 intake.
- **Rules fixed with this robot:**
  - The first sweep also reported "possible two versions (same motors)" between Drive Train Assembly and V5 intake (3 Kraken X60 each) and "material field misused" (X2 Module; Walnut, Black). Both were rule gaps. Pairs named for different mechanisms are skipped now, the X2 modules are bought, and walnut is wood.
  - Mounts named after a bought part ("Limelight Plate", "Battery Cover", "bearing support plate", "thrifty cycloidal mounting plate") are made now, not bought.

## Dimensions seen

- Drivetrain tubes: 2x1, 16.5" and 21.5" (BOM). Rotor wall supports: 2x1, 13.001" (BOM). Turret column: 1.5x1.5 tube (BOM).
- Hood spring: constant force, 50" travel, 16.5 lb (BOM). Drivetrain springs: 10.6 lb, two (BOM; role not clear from the shots).
- *Estimate* from `robot-top`: a frame about 27" x 24" inside the bumpers. The rotor's outer wall is about 22" across, and the intake reaches about 8" past the front bumper when deployed.

## Reference shots

- Framed on the drivetrain: `robot-iso`, `robot-front`, `robot-right` (side, with the intake deployed), `robot-top` (round hopper in the square frame).
- Zoom to fit: `main-*`.
- Isolated: `drive-train-assembly-*` (frame, rotor wall, bumpers, side walls), `hopper-*` (central tube, spiral ramp, wheel arm), `v3-shooter-*` (turret ring, column, shooter), `v5-intake-*` (rack slide), `limelight-4-camera-*`.
- Context: `context-limelight-4-camera-*`.
