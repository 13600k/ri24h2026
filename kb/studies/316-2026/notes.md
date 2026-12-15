<!-- kb: {"key": "316-2026",
 "subsystems": {"Drivetain Assembly": ["swerve", "bumper", "electronics"], "MA Intake": ["intake-ground"],
                "Assembly 1": ["shooter", "hood"], "Trench Roller Feeder Assembly": ["indexer"]},
 "instances": {"Drivetain Assembly": "as-built", "MA Intake": "as-built", "Assembly 1": "as-built",
               "Trench Roller Feeder Assembly": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square frame of four perimeter rails (D01-D04) on SDS MK5n corners, under a large triangle-pocketed bellypan; electronics laid flat on the pan",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}], "corner": "MK5 Corner Block x4", "rivets": "3/16 in blind rivets"}},
 {"kind": "intake-ground", "summary": "full-width roller intake carried at the front end of a telescoping hopper: it rides out past the bumper on a rack-and-pinion slide",
  "params": {"motors": [{"model": "Kraken X60", "n": 2}], "rollers": "2 in VEX VersaRoller tube (20.14 and 20.99 in) on dead stub axles", "drive": "HTD 5 mm belts, 9 mm wide, plus 20 DP gears", "frame": "2x1 box tube cross member, polycarbonate side plates"}},
 {"kind": "indexer", "summary": "'Trench Roller Feeder': a sloped floor of belt-linked rollers that carries fuel back to the shooter, inside polycarbonate hopper walls that telescope forward (slots plus a bottom-edge rack)",
  "params": {"rollers": "3/8 in rounded hex shafts (25.688 in) with printed custom HTD pulleys", "belts": "40t HTD 5 mm x7 between rollers", "motors": [{"model": "Kraken X44", "n": 1, "via": "REV MAXPlanetary 9:1"}], "extension": "rack along the bottom edge of the sliding hopper wall, 10 DP steel pinion (estimate: driven by the X44)"}},
 {"kind": "shooter", "summary": "wide fixed shooter at the back: two long full-width flywheel/roller stacks between heavily pocketed side plates, belt-driven from Kraken X60s mounted low",
  "params": {"motors": [{"model": "Kraken X60", "n": 7}, {"model": "Kraken X44", "n": 1}], "belts": "HTD 5 mm, 9 and 15 mm wide, 44t to 140t", "shafts": "7075 turned shafts; 1/2 in rounded hex with 1.125 in flanged bearings", "cameras": "2 Limelight 4 on the top crossbar"}},
 {"kind": "hood", "summary": "the shooter's upper roller cluster sits on a large pocketed sector with an arc rack on its edge, so the exit angle is set by gearing on the rack",
  "params": {"drive": "Kraken X44 to steel spur gears on the sector's arc rack (estimate)"}},
 {"kind": "bumper", "summary": "square red bumpers with rounded corners on a tan backing ring, modelled as two solid bodies",
  "params": {"modelled_as": "'Part 1' Foamcore 29.2 lb and 'Part 4' Aluminum - 2024 9.0 lb (placeholders)"}},
 {"kind": "electronics", "summary": "REV-style power on the bellypan: PDH, VRM, RPM and MPM, roboRIO 2, CANivore, Pigeon 2, CANdle and Blinkin, 120 A main breaker",
  "params": {"pdh": "REV PDH", "imu": "Pigeon 2.0", "can": "CANivore", "leds": "CANdle, Blinkin"}}
]} -->
# 316 LUNATECS, 2026 REBUILT ("Sugar Cube")

Studied in the browser on 2026-12-12 through the team's view-only link (study.json version 3, the one-sweep study). The user sent this one with three other REBUILT robots.

The sweep read:
- the top assembly `Assembly 1` and its 4 top-level subassemblies, all inserted from other documents;
- one level of the tree under each (361 instances);
- a 270-row structured BOM with Name, Material, Mass and Appearance;
- 18 screenshots, including drivetrain-framed `robot-*`.

The view-only link opens none of the four subsystem documents, so no Part Studio or Show code was readable. Every count below comes from the BOM. Mechanism roles come from the shots, and anything marked *estimate* is inferred from them.

## Overview

A low, square, box-shaped robot. The feeder is named for the field's trench (*likely*: the robot is built to drive under it, which needs it under the 22.25" clearance beneath a trench arm, `rebuilt-2026-trench`; the CAD gives no overall height to check). Fuel comes in at the front, rides a floor of rollers to the back, and leaves through a wide shooter. Nothing turns: there is no turret, so the drivetrain aims.

Top-level layout (`robot-top`, `robot-front`, `robot-right`):

- **Drivetain Assembly** (sic): the square frame, four MK5n modules, the bellypan with all electronics, the bumpers, and a `Robot Layout` sketch. The sketch shows the fuel trajectory as dash-dot circles in `main-*` and `robot-iso`.
- **Assembly 1**, at the back: the shooter. It is about the frame's width, with two long roller stacks up top on a pocketed sector (the hood), side plates pocketed like a truss, motors low between the plates, and two Limelight 4s on the top crossbar.
- **Trench Roller Feeder Assembly**, middle to front: a sloped floor of rollers between polycarbonate hopper walls. The outer walls carry slots and a rack along the bottom edge (`trench-roller-feeder-assembly-front`), so the hopper telescopes forward.
- **MA Intake**, at the front end of the telescoping hopper: a full-width roller intake on two Kraken X60s. In the CAD it is shown deployed, past the bumper (`robot-top`, `robot-front`).

## How it fits

- **Shooter width = frame width.** The flywheel and hood rollers span almost the full inside width between the bumpers (`robot-right`). That fires a wide spread of fuel at once, the opposite of 4946's single turreted flywheel.
- **Long belt runs keep the motors low.** In `assembly-1-front` every motor sits at the bottom of the side plate, and HTD 5 mm belts (44t to 140t) climb to the flywheel and hood axles. That keeps the centre of gravity down in a robot this low.
- **Hood on a rack sector.** The upper rollers ride a large pocketed sector plate whose curved edge carries a rack. One Kraken X44 drives it through steel spur gears, so the exit angle is geared rather than linked (*estimate* from `assembly-1-front`).
- **The hopper is the intake's slide.** The intake sits at the end of the hopper's outer walls. Those walls slide on slots, with a rack cut into their bottom edge and a 10 DP steel pinion on the feeder side plate. Deploying the intake therefore also enlarges the hopper. *Estimate:* the feeder's Kraken X44 on a 9:1 REV MAXPlanetary drives the pinion.
- **Roller floor, belt-linked.** Seven 40t HTD belts chain the floor rollers together, on 3/8" rounded hex shafts 25.688" long in 0.875" OD flanged bearings. The pulleys are printed custom HTD pulleys of 19 to 22 teeth, bored 0.875" round to sit on the roller tubes.
- **Printed pulleys and spacers everywhere.** Teams usually buy aluminium pulleys. Here most pulleys are "Custom HTD 5mm" in printed PLA or carbon-fibre nylon (15t to 28t), and most spacers are printed "Custom Spacer"s at 0.196" or 0.25" ID. Only motor pinions and a few high-load pulleys are aluminium.
- **Electronics flat on the bellypan** (`drivetain-assembly-iso`), all REV/CTRE COTS: a REV PDH with VRM, RPM and MPM, a roboRIO 2, CANivore, Pigeon 2, CANdle, Blinkin and the 120 A main breaker. The battery isn't modelled.
- **Swerve modules rotated per corner.** MK5n modules are placed in four orientations around the square, each with a `MK5 Corner Block` gusset (`drivetain-assembly-iso`).

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. All four subassemblies are `linked`.

- **Bought (COTS): 142 part rows, 407 pieces.** By origin:
  - vendor part numbers, 221: SDS MK5n modules, Kraken X60 and X44, the REV MAXPlanetary, WCP/REV rounded-hex bearings, aluminium and steel spur gears, HTD pulleys, nut strips, acetal hex spacers, and REV/CTRE electronics;
  - McMaster, 35: shoulder bolts, rivets and other hardware;
  - generated, 29: the "Nt 5mm Belt" belts;
  - other, 122: Limelights, standoffs, and hardware with no vendor number.
  - **Fasteners:** 33 screws, 72 standoffs and spacers, 40 rivets and 8 nuts, 26% of part pieces. Rivets and screws are modelled only in the drivetrain; most other joints have no fasteners modelled.
- **Made by the team: 115 part rows, 192 pieces.**
  - **By process:**
    - printed, 74: custom pulleys and spacers;
    - router-cut plate, 40;
    - turned, 15: 7075 "Shaft" parts;
    - cut tube, 4: two 2x1 tubes (22.5" and 24") and two VEX VersaRoller tubes cut to 20.14" and 20.99";
    - soft goods, 1;
    - unknown, 58: mostly generic "Part N" rows with no material.
  - **By material family:**
    - **6061 aluminium, 19 pieces:** perimeter rails D01-D04 (6061-T6, 1.13 lb each), shooter side plates, intake and feeder plates. Another 6 pieces say only "Aluminum" (D06, D09, D10, R01).
    - **7075 aluminium, 15 pieces:** the turned shafts.
    - **Polycarbonate, 16 pieces:** hopper walls (R02, R03, Parts 5, 9, 10), the D07 electronics cover, the NI03 intake cover and shooter guards.
    - **Printed, 75 pieces:** 28 PLA ("3D Printed PLA" and "PLA"), 4 carbon-fibre nylon, and 43 that say only "3D Printed".
    - **Bumpers:** "Foamcore" and "Aluminum - 2024" (see Caveats).
- **Team parts with no material: 43 rows.** Mostly generic `Part N` plates in the shooter and feeder: belt guards, ramps and brackets. D12 and Parts 31/48/49 in the drivetrain (*estimate*: small brackets).
- **Naming:**
  - The drivetrain and feeder use short codes (D01-D12, R01-R04, NI03). Everything else is `Part N` (62 generic rows), plus generator-style names for the pulleys, spacers and tubes.
  - Two subassemblies keep generic names: `Assembly 1` (the shooter) and `Assembly 2` and `Assembly 3` inside it and the feeder.
- **Appearance:** printed parts are dark grey or grey, polycarbonate translucent grey, 7075 dark grey, and 6061 Onshape's light grey. The bumper is red on a tan ring.
- **Mass (BOM):** 122.7 lb in all, with 46 rows that have no mass.
  - Bumpers: 38.2 lb. Both bumper bodies are placeholders.
  - Battery: not modelled.
  - Everything else: **84.5 lb**, an underestimate because 43 team parts have no material.
  - By subsystem: drivetrain 34.7 kg, of which 17.3 kg is bumpers; shooter 10.6 kg; feeder and hopper 6.9 kg; intake 3.5 kg.

## Feature scripts

Not readable. All four subassemblies are inserted from the team's subsystem documents, and the view-only link opens none of them ("Document failed to load for version. Resource does not exist, or you do not have permission to access it", 2026-12-12). The robot document holds only `Assembly 1`, no Part Studios.

What the BOM shows of the team's tools:
- **Configurable "Custom" parts:** HTD pulleys ("24t Custom HTD 5mm Pulley (0.375" Wide, *0.6" Circular Bore)") and spacers ("0.196" ID Custom Spacer (0.375" OD,1.25" L)"). The names match FRCDesignLib's configurable parts (*likely*). The team set their material to printed.
- **A tube generator's names:** `Tube 2"x1"x22.5"` and `Tube 2"x1"x24"`.
- **Belt names "Nt 5mm Belt":** generated belts, 29 pieces.
- **Origin Cube** instances in every subassembly: the FRCDesignLib Origin Cube feature (catalogued in `onshape/catalog/features.json`).

## Caveats

The sweep's caveats list (study.json `caveats`), answered. 316 isn't the user's team, so there is no owner to ask.

- **Generic name, Assembly 1 <1> (resolved from context):** the shooter. Its isolated shots show flywheels, the hood sector and 2 Limelights, and it holds 7 Kraken X60 and 1 X44.
- **CAD error, Assembly 1 <1> (open, noted):** "Subassembly contains error" in the released document. Its geometry looks complete in the shots; the error is probably a mate or a broken reference in the linked shooter document.
- **Cameras in the CAD (resolved from context):** 2 Limelight 4s, both on the shooter's top crossbar. Two cameras is a normal count, and none is duplicated.
- **Heavy team parts (resolved from context):** both are bumper bodies inside `Drivetain Assembly › Bumpers`, already left out of the robot mass.
  - "Part 1", 29.2 lb, Foamcore: the red outer body, modelled as one solid ring instead of pool noodles and fabric.
  - "Part 4", 9.0 lb, "Aluminum - 2024": the tan backing ring. Its colour says wood (plywood), but the material says aluminium.

  Neither mass is real: count the bumpers at about 15 lb (*estimate*), not 38.2 lb.
- **Team parts without material (noted):** 43 rows, listed above. The robot mass is low by their share.
- **Material spelled several ways (noted):** "6061-T6" and "Aluminum - 6061"; "PLA" and "3D Printed PLA". The first sweep also flagged "Aluminum" vs "Aluminum - 2024". That was a rule gap: 2024 is an alloy. It is fixed in `materialFamily`, with a test.
- **Printed parts without the plastic (noted):** 43 rows say only "3D Printed", which looks like a team-defined material. *Estimate:* PLA, like the other 28.
- **Team parts with vendor-style names (resolved):** the two "2" OD Aluminum VersaRoller Tube" rows are VEX tube stock cut to 20.14" and 20.99". Stock that the team cuts to length counts as made (cut tube), as with box tube.
- **Linked documents not readable (open):** all four: the drivetrain, intake, shooter and feeder documents. The only way to read the Part Studios is for 316 to share those documents.

## Dimensions seen

- Rollers: VersaRoller tubes 20.14" and 20.99" long (BOM), 2" OD. Feeder roller shafts 3/8" rounded hex, 25.688" (BOM). Intake shaft 22.625" (BOM).
- Intake cross member: 2x1 tube, 22.5" (BOM). Shooter cross member: 2x1 tube, 24" (BOM).
- *Estimate* from `robot-top`: a square frame about 27" inside the bumpers. The hopper and intake extend about a third of the frame length past the front bumper when deployed.

## Reference shots

- Framed on the drivetrain: `robot-iso`, `robot-front` (side profile: shooter, hopper rack, deployed intake), `robot-right`, `robot-top`.
- Zoom to fit: `main-iso`, `main-front`, `main-right`, `main-top`.
- Isolated: `assembly-1-*` (shooter and hood), `trench-roller-feeder-assembly-*` (roller floor, telescoping hopper), `ma-intake-*`, `drivetain-assembly-*` (frame, MK5n, bellypan, bumpers).
