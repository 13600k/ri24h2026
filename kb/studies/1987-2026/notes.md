<!-- kb: {"key": "1987-2026",
 "subsystems": {"Drive Train Assembly": ["swerve", "indexer", "bumper", "electronics"], "Hopper": ["indexer"],
                "V3 shooter": ["turret", "shooter", "hood"], "V5 intake": ["intake-ground"], "Limelight 4 Camera": ["electronics"]},
 "instances": {"Hopper": "as-built", "Drive Train Assembly": "as-built", "V3 shooter": "as-built", "Limelight 4 Camera": "as-built",
               "FRC Game Piece": "excluded", "V5 intake": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "WCP Swerve X2 modules (simplified bodies) in a frame of 2x1 tube, a billet side rail and plate crossbars, a bent 5052 'Brainpan' for electronics and a polycarbonate underplate",
  "params": {"modules": "WCP Swerve X2 with X2i + CANnect (simplified models)", "count": 4, "motors": "not modelled (simplified modules)", "frame": "2x1 tube 16.5 and 21.5 in, 'Side Billet Frame Rail', 6061 front/rear crossbar plates, printed swerve corners"}},
 {"kind": "indexer", "summary": "dye rotor (the type named after the Dye Rotor paintball loader, as on 4946-2026): a 22 in rotor turning at 2.5 rps inside a fixed 12-segment printed wall, with a wedge-shaped hook whose feed wheels (95 rps) push fuel into the centre column; one Kraken X60 turns the rotor and another drives the feed wheels, coaxially through #25 chain",
  "params": {"type": "dye rotor", "motors": [{"model": "Kraken X60", "n": 1, "role": "rotor rotation, 20.67:1"}, {"model": "Kraken X60", "n": 1, "role": "feed wheels, 1:1"}], "drive": "coaxial #25 chain (150L and 118L), 12t:62t 20 DP stage, WCP Nautilus cam tensioner, 15t 12 DP bevel gears to the feed wheels", "bearings": "7 in and 3.5 in ID X-Contact", "diameter_in": 22, "ring_capacity_fuel": 8, "hopper_capacity_fuel": 50, "rotor_rps": 2.5, "feed_wheel_rps": 95, "feed_rate_fuel_per_s": 18, "wall": "12 clock-numbered printed segments fastened to the brainpan", "source": "tech book p.10 and the BOM"}},
 {"kind": "indexer", "summary": "'Hopper': the dye rotor's rigid centre column, a printed tube with a ramp at its foot, reinforced with aluminium rods to carry the turret; the rotor's hook with its stacked feed wheels turns around it and pushes fuel up the tube",
  "params": {"type": "dye rotor centre column", "tube": "printed 'toob' (BOM: PLA, 0.86 lb; tech book: Polymaker Fiberon PA612-ESD against static) and '3dp rämp'", "drive": "15t steel 12 DP bevel gears and an 18t #25 sprocket on 3/8 in ThunderHex, from the coaxial gearbox below", "motors": "none here: both are in Drive Train Assembly › Hopper Assembly"}},
 {"kind": "turret", "summary": "360-degree turret, 4.25 in tall, on top of the central column ('top donut', 'bottom donut'), driven by a Kraken X60 on a 5:1 MAXPlanetary hung on a 1.5x1.5 tube 'cell tower'; the umbilical runs up inside that tube",
  "params": {"gears": "CAD: helical 1.0668 mm module (24 DP), 9T / 22T / 44T; tech book: chain-driven, 25.6:1 overall", "motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary 5:1"}], "column": "1.5x1.5 tube with a bent 5052 support and a 1 in round conduit inside", "encoder": "matched-reduction gearbox for absolute position"}},
 {"kind": "shooter", "summary": "compact turreted shooter: a 4 in WCP 60A urethane flywheel on a dead axle, two Kraken X60s at 1.25:1, with 1 in hood rollers on a third X60",
  "params": {"wheel": "4 in WCP 60A urethane, custom integrated pulley hub, dead axle", "motors": [{"model": "Kraken X60", "n": 2, "role": "flywheel, 1.25:1"}, {"model": "Kraken X60", "n": 1, "role": "hood rollers, 28:20"}], "compression_in": 0.625, "pulleys": "printed custom HTD 5 mm"}},
 {"kind": "hood", "summary": "'telehood' ('floating hood'): positioned from the rear by a Kraken X44 through a ThriftyBot cycloidal (80.5:1 in all), pulled down by a constant-force spring against backlash, 0 to 90 degrees, with 1 in 45A hood rollers",
  "params": {"spring": "constant force (CAD: 50 in travel, 16.5 lb; tech book: 10 lb)", "motors": [{"model": "Kraken X44", "n": 1, "via": "TTB cycloidal, 80.5:1 total"}], "encoder": "WCP Through Bore", "range_deg": [0, 90]}},
 {"kind": "intake-ground", "summary": "'V5 intake': a full-width roller intake that slides out over the front bumper on polycarbonate racks ('rack slip & slide') with 10 DP spur gears, plus steel kicker bars and 'dejamifier' guides",
  "params": {"motors": [{"model": "Kraken X60", "n": 2, "role": "rollers, 1.5:1"}, {"model": "Kraken X60", "n": 1, "role": "deployment, 3.6:1"}], "slide": "polycarbonate racks, 18T 2.54 mm module (10 DP) gears", "rollers": "1.125 in polycarbonate, silicone and cat-tongue wrapped", "width": "collects 5 fuel columns (30 in effective)"}},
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

Added on 2026-12-12, after the user pointed out that this indexer is a dye rotor like 4946's: the team's [2026 CAD, Code & Resources release](https://www.chiefdelphi.com/t/1987-broncobots-2026-cad-code-resources-release/524348) and its tech book (cited as "tech book p.N"), and the [Cyclone reveal thread](https://www.chiefdelphi.com/t/team-1987-broncobots-2026-robot-cyclone/517100). Both threads are now in the KB. They corrected two readings of the BOM: the TTB cycloidal is in the hood, not the rotor, and the two rotor motors split rotation and feed.

## Overview

A box robot built around a round hopper. Polycarbonate walls on all sides carry sponsor graphics. The hopper is a **dye rotor**, a mechanism type named after the Dye Rotor paintball loader; 4946-2026 built the same type. Both teams credit 125's 2017 robot, and 1987 also credits 971's. A 22" rotor turns inside a fixed circular wall, and its hook sweeps fuel into a central column that lifts it to a turret on top, which carries a compact flywheel shooter (tech book p.10). The intake slides straight out over the front bumper on racks.

Top-level layout (`robot-top`, `robot-front`, `robot-right`):

- **Drive Train Assembly**, which also holds three other things:
  - the dye rotor's coaxial gearbox (`Hopper Assembly`: two Kraken X60s, #25 chains), with its clock-numbered circular wall;
  - the electronics (`Electrical Assembly`, `Brainpan`) and the printed "Eye of Souron" tower with three Limelights;
  - the bumpers (`Comp Bumpers (1)`).
- **Hopper**, at the centre: the dye rotor's centre column (printed tube and ramp), with the rotor's hook of stacked feed wheels.
- **V3 shooter**, on top: a turret ring on the tube. Under it, the turret motor hangs on a 1.5x1.5 column. The shooter and hood sit on the ring.
- **V5 intake**, front: shown deployed past the bumper (`robot-top`, `robot-right`).
- **Limelight 4 Camera <3>**, a camera placed at the top level, at the rear-right corner (`context-limelight-4-camera-3-whole-top`).
- **FRC Game Piece**, suppressed: a fuel model for reference.

## How it fits

- **A dye rotor in a square frame.** The rotor and its circular wall fill nearly the whole frame (`robot-top`); 22" is "about as big as we could reasonably get" (reveal thread). Only the rotor turns: the printed wall segments are fastened to the brainpan, and printed diverter walls funnel fuel into it.
  - **The hook does the feeding.** A wedge-shaped hook on the rotor carries stacked feed wheels (95 rps) that push fuel into the rigid centre column and up to the turret. Its wedge shape keeps the top footprint small and lets the rotor run backwards to clear jams (tech book p.10).
  - **Two motors, one axis.** In the drivetrain's `Hopper Assembly`, one Kraken X60 turns the rotor (20.67:1) and another drives the feed wheels 1:1, both coaxially through #25 chain (150L and 118L) with a WCP Nautilus cam tensioner. 15t 12 DP bevel gears, fully enclosed, turn the drive up to the wheels. The rotor runs on 7" and 3.5" ID X-Contact bearings and sits on its own plate, so it comes out as a unit.
  - **Numbers (tech book p.10):** hopper capacity 50 fuel, 8 fuel in the rotor ring, rotor 2.5 rps, feed rate 18 fuel per second, against a strategy target of 15+ per second. At their first regional they saw an effective 8–13 per second (reveal thread). The rotor speed is variable in code for steadier flow.
  - **Static:** the rotor's prints are Polymaker Fiberon PA612-ESD, which stops static from building up as fuel rubs (tech book p.10). The BOM gives PLA or nothing.
  - **The rest of the robot gives way to it.** The electronics hang under the brainpan so the rotor sits low, 3/8" billet side rails move the battery outward, and the turret is only 4.25" tall. A single 1.5x1.5 tube, the "cell tower", is the only superstructure behind the rotor, so fuel can flow to its back (tech book p.8 and p.11; reveal thread).
- **Everything goes through the centre.** The tube, turret and shooter stack on the robot's vertical axis. The turret drive sits off to one side on its own column (`v3-shooter-front`), clearing the tube.
- **The turret drive.** In the CAD, helical gears of 1.0668 mm module (24 DP) take the drive from a 5:1 MAXPlanetary to the ring (9T, 22T, 44T). The tech book says it is chain-driven at 25.6:1 overall, so the released CAD and the robot *likely* differ here. The ring is two printed or machined "donuts" (*estimate*: printed, since they have no material). The umbilical ("C.U.R.S.E.D.") runs from under the brainpan across a tensioner and up a 1" round conduit inside the cell tower into the turret (reveal thread; release thread post 9).
- **The hood is spring-loaded against backlash.** A constant-force spring pulls the "telehood" down (the CAD's spring is 16.5 lb with 50" travel; the tech book says 10 lb). A Kraken X44 positions it from the rear through a ThriftyBot cycloidal, 80.5:1 in all, with a WCP Through Bore encoder, over 0–90°. Its 1" 45A rollers on a Kraken X60 (28:20) cut backspin (tech book p.11).
- **The intake slides, it doesn't pivot.** Polycarbonate racks ("rack slip & slide", left and mirrored) run in 6061 side plates. One Kraken X60 drives them through 18T 10 DP spur gears ("slip & slide motor plate"), 3.6:1, and two more X60s run the rollers at 1.5:1 (tech book p.9). Steel "kicker bars" and printed "dejamifier" guides keep fuel moving into the bowl.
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
- **Hidden inside a subassembly, Drive Train Assembly › Underplate <1> (resolved, tech book):** a 2.88 lb polycarbonate underplate, hidden but still in the BOM. The tech book lists a 0.125" polycarbonate skid plate under the electronics (p.8), so it is on the robot, and the 99.2 lb robot mass includes it.
- **Floating instance, Hopper <1> (resolved from context):** the central tube assembly has degrees of freedom in the top assembly. It sits correctly in every shot, so this is a missing fasten (or an intentional free joint for the swinging arm), not a displaced part.
- **Simplified COTS model, Simplified Swerve X2 (resolved):** four WCP Swerve X2 modules are single bodies with the material "X2 Module", so their 8 motors are missing from the BOM. With them the robot runs **19 motors**: 11 modelled (10 Kraken X60, 1 X44) plus 8 in the modules, whose models the CAD doesn't show. A new caveat (2026-12-12), added for this robot. The tech book gives roles for 10 of the 11 modelled motors: intake 3, dye rotor 2, flywheel 2, hood rollers 1, hood 1 and turret 1. It doesn't mention the drivetrain's loose Kraken X60 (item 2.25, with a back cap), whose role stays open.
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
- Hood spring: constant force, 50" travel, 16.5 lb (BOM; the tech book says 10 lb). Drivetrain springs: 10.6 lb, two (BOM). *Likely* the umbilical's tensioner, which the tech book places below the brainpan (p.12).
- Dye rotor: 22" diameter, 8-fuel ring, 50-fuel hopper (tech book p.10). Robot height 21.75", to pass under the trench (tech book p.5): the trench arm clears 22.25" (`rebuilt-2026-trench`), leaving 0.5".
- *Estimate* from `robot-top`: a frame about 27" x 24" inside the bumpers, and the intake reaches about 8" past the front bumper when deployed.

## Reference shots

- Framed on the drivetrain: `robot-iso`, `robot-front`, `robot-right` (side, with the intake deployed), `robot-top` (round hopper in the square frame).
- Zoom to fit: `main-*`.
- Isolated: `drive-train-assembly-*` (frame, rotor wall, bumpers, side walls), `hopper-*` (central tube, spiral ramp, wheel arm), `v3-shooter-*` (turret ring, column, shooter), `v5-intake-*` (rack slide), `limelight-4-camera-*`.
- Context: `context-limelight-4-camera-*`.
