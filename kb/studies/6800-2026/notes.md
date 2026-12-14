<!-- kb: {"key": "6800-2026", "team": 6800, "year": 2026,
 "subsystems": {"VR26A-1000A Chassis": ["swerve", "bumper", "electronics"], "VR26A-2000E Shooter": ["shooter", "hood", "electronics"],
                "VR26A-4000E Hotdog Rollers": ["indexer"], "VR26A-5000M Intake": ["intake-ground"], "VR26A-7000F States Hopper": ["indexer"]},
 "instances": {"VR26A-1000A Chassis": "as-built", "VR26A-2000E Shooter": "as-built", "VR26A-4000E Hotdog Rollers": "as-built",
               "VR26A-5000M Intake": "as-built", "VR26A-7000F States Hopper": "as-built", "VR26A-6000D Climber": "unknown",
               "Generic Game Object": "excluded", "Limelight 4 Camera": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square WCP Swerve X2 drivetrain (simplified module bodies) on a frame and bumper carried over from 2025 part numbers (VR25A-1100A, VR25A-1200A), electronics mounted on top and the battery on a bottom plate removed with the robot flipped",
  "params": {"modules": "WCP Swerve X2 (simplified, 6.45 lb each)", "count": 4, "motors": "inside the simplified modules, not in the BOM", "frame": "6061 chassis tubes: front and back 1.29 lb, sides 1.51 lb", "frame_in": "square (CD 520715 post 14); not measured", "battery": "bottom plate on 4 screws, robot flipped to swap; a 'Ziptie Hook' holds the lead on the bump (post 13)"}},
 {"kind": "shooter", "summary": "full-width drum shooter, four fuel wide on a square chassis: an aluminium drum in a silicone sleeve and a 3.48 lb 6061 flywheel for inertia on 5 Kraken X60s, fed by polycarbonate feeder rollers in silicone sleeves; built to shoot from both sides, but the reverse shot wasn't consistent enough to use",
  "params": {"width": "4 fuel wide (post 14), about 23.6 in of fuel (rebuilt-2026-fuel)", "drum": "6061 tube with silicone sleeve on a 26.53 in rounded hex shaft", "flywheel": "6061, 3.48 lb, the heaviest team part", "motors": [{"model": "Kraken X60", "n": 5, "note": "likely 3 on drum and flywheel (two 'Flywheel Motor Plate's, a '3rd Motor Plate'), 2 on the feeder"}], "feeder": "polycarbonate rollers in silicone; an aluminium top roller planned for the reverse shot (post 15)", "belts": "HTD 5 mm 60T, 75T, 100T, 115T, 140T", "sensor": "CANrange"}},
 {"kind": "hood", "summary": "hood plates rotated about the drum by a Kraken X44 driving a large aluminium sector gear ('Shooter Hood Gear', the gold arc racks), read by a WCP Through Bore Encoder on printed 32T nylon gears",
  "params": {"motors": [{"model": "Kraken X44", "n": 1, "mount": "Hood Motor Plate"}], "drive": "sector gear on the hood plates; 10T 10 DP aluminium spur gears", "encoder": "WCP Through Bore Encoder, 32T printed nylon gears", "ratio": "about 71.8:1, 60-80:1 workable (later CD post, read only through a search summary)"}},
 {"kind": "indexer", "summary": "'Hotdog' roller floor: three live axles of 2 in wheels (46 Thrifty squish and 6 solid urethane, 45A) and four polycarbonate stub rollers in silicone sleeves, belted from two Kraken X44s",
  "params": {"motors": [{"model": "Kraken X44", "n": 2, "via": "12T aluminium HTD pulleys, 45-55T belts"}], "wheels": "46 x 2 in Thrifty squish 45A, 6 x 2 in solid urethane 45A", "rollers": "4 stub rollers: polycarbonate tube, silicone sleeve, printed carbon-fibre pulleys", "mass_kg": 4.74}},
 {"kind": "intake-ground", "summary": "full-width pivoting intake with polypropylene side plates: two Kraken X60s through TTB cycloidal reducers at the pivots and one X60 on the rollers (likely), polycarbonate and aluminium rollers, and pins that carry the hopper",
  "params": {"motors": [{"model": "Kraken X60", "n": 3}], "reducers": "TTB Cycloidal x2 at the pivot", "rollers": "polycarbonate roller, 2 x 1 in aluminium rollers, 7075 churros, birch dowels, 16 printed nylon spinning spacers", "plates": "polypropylene side plates, 6061 pivot motor plates", "hopper_link": "inner and outer vertical hopper pins"}},
 {"kind": "indexer", "summary": "'States Hopper': polycarbonate walls and sponsor panels, with a horizontal section that slides out on 6061 'Saber' rails riding nylon guide blocks and idlers, braced by carbon-fibre tubes",
  "params": {"walls": "polycarbonate main plates 1.22 lb each, sponsor panels", "slide": "6061 'Saber' rails, nylon guide blocks, 4 nylon idlers with aluminium flanges", "tubes": "carbon fibre (Upper CF Tube)", "mass_kg": 4.25}},
 {"kind": "bumper", "summary": "birch plywood bumpers with Thrifty foam and aluminium corner gussets, carried over as VR25A-1200A; shown and hidden with Onshape configurations",
  "params": {"backing": "birch plywood (Right and Front Bumper Wood x2 each)", "foam": "Thrifty Foam", "corners": "6061 inner and outer brackets", "mass_lb": 9.83}},
 {"kind": "electronics", "summary": "PDP 2.0, roboRIO 2, Pigeon 2, a TP-Link switch and a CANdle on a polycarbonate electronics panel on top; three Limelight 4s, two on side billets and one on the front of the shooter; a VH-109 radio on the shooter",
  "params": {"pdh": "PDP 2.0", "cameras": "3 Limelight 4 (2 side, 1 front)", "radio": "VH-109", "switch": "TP-Link TL-SF1005D", "leds": "CANdle"}}
]} -->
# 6800 Valor, 2026 REBUILT: "Downpour" (Einstein robot)

Studied in the browser on 2026-12-14 through the team's public workspace (study.json version 3). Spectrum lists it as "Comp Robot – Downpour". The user sent it with three other REBUILT robots, picked at random. 6800 is an exemplar, with no owner to ask. Valor reached Einstein (CD 520715, post 2).

**Two robots share the name.** Valor's first 2026 robot, revealed in March for Space City (week 1) and Manor (week 4), was called Downpour. The team rebuilt after week 1 ("we started actual development week 3", post 9). The new robot took the name, and the first is now called "Drizzle" (post 1). This CAD is the new Downpour.

The March tech binder (CD 515759) describes Drizzle: a turret, a serpentine indexer, a rack-and-pinion intake and a telescope climber. **None of those numbers belong to this robot.** They are kept apart below.

The sweep read:
- the workspace's only tab, the assembly `VR26A-0000 Main`, with eight top-level instances, each a versioned link to its own document;
- a 443-row structured BOM with Item, Quantity, Part number, Name, Description, Material, Mass and Appearance;
- 18 screenshots;
- no Show code: every subsystem document failed to open as a version (see Feature scripts).

Sources besides the CAD:
- [FRC 6800 Valor – 2026 Robot CAD Release](https://www.chiefdelphi.com/t/frc-6800-valor-2026-robot-cad-release/520715), cited as "post N". The KB holds posts 1–20 of 45. The team posters are nik_olsen and Magnus. Post 1 links a Behind the Bumpers video, which was not ingested.
- [FRC 6800 Valor – 2026 Robot](https://www.chiefdelphi.com/t/frc-6800-valor-2026-robot/515759): the March reveal and its tech binder, which describe Drizzle.

## Overview

A square robot (`robot-iso`, `robot-top`).
- **Shooter:** a full-width drum shooter fills the back. A "DOWNPOUR" nameplate spans the top, and gold arc racks on the hood plates turn the hood about the drum (`vr26a-2000e-shooter-iso`).
- **Roller floor:** the "hotdog" floor slopes forward from the shooter, three rows of squish wheels and then plain rollers.
- **Intake:** pivots at the front corners (`vr26a-5000m-intake-iso`).
- **Hopper walls:** the "States Hopper" walls slide out on rails over the intake.
- **Bumpers:** black, wrapping three sides and around the corners, with the team number in gold.

| Subassembly | Contents |
|---|---|
| **VR26A-1000A Chassis** | frame (VR25A-1100A) with 4 simplified Swerve X2 modules; bumper (VR25A-1200A); electrical (VR26A-1300A); battery; CANdle; the side Limelights (VR26A-1400A) |
| **VR26A-2000E Shooter** | drum, flywheel, feeder rollers, hood with its sector gear and encoder, the front Limelight and the radio |
| **VR26A-4000E Hotdog Rollers** | the roller floor (VR26A-4100E Hotdog Bed) |
| **VR26A-5000M Intake** | the pivoting intake, revision M |
| **VR26A-7000F States Hopper** | stationary walls (7100F) and the sliding horizontal section (7200F) |
| **VR26A-6000D Climber** (suppressed) | linked from a private document; not in the BOM |
| **Generic Game Object**, **Limelight 4 Camera** (suppressed) | a field reference and a spare camera |

## How it fits

- **Four fuel wide on a square chassis.** "Because we had a square chassis, we had to get out every 1" on the width of our shooter in order to get it to be 4 fuel wide" (post 14). Four 5.91 in fuel take 23.6 in (`rebuilt-2026-fuel`). The shooter tower stands on spacers that set its plates further in, and the pulleys sit at the edge of the robot.
- **Drum, flywheel, feeder.**
  - The drum is an aluminium tube in a silicone sleeve on a 26.5 in rounded hex shaft.
  - A 3.48 lb 6061 flywheel adds inertia. It is the heaviest team part.
  - Five Kraken X60s drive the shooter. Their plates suggest three on the drum and flywheel and two on the feeder (*likely*).
  - The feeder rollers are polycarbonate tubes in silicone sleeves.
- **A reverse shot, not used.** The shooter was built to fire from both sides (post 11). "It wasn't consistent enough for our liking to use during a match", because polycarbonate feeder rollers vary the compression and exit angle. "A switch to aluminum for the top roller is in order" (post 15).
- **The hood turns about the drum on a sector gear.**
  - The gold arc racks are the hood plates' gear teeth (`Shooter Hood Gear`, `Hood Plate`, `vr26a-2000e-shooter-iso`).
  - A Kraken X44 on the `Hood Motor Plate` drives them.
  - A WCP Through Bore Encoder reads the hood through printed 32T nylon gears.
  - A later post gives the hood ratio as about 71.8:1, with 60–80:1 workable. That post was read only through a search summary.
- **The same layout as 9470.** A full-width drum, an inertia flywheel, a hood turned on arc racks about the drum, a roller floor of live squish-wheel axles plus plain rollers, and hopper walls that slide out over the intake: 9470's Championship robot (`9470-2026`) has all of these. Both were built as mid-season rebuilds.
- **Roller floor ("Hotdog Rollers").**
  - Three live axles carry 46 2 in Thrifty squish wheels and 6 solid urethane wheels.
  - Four stub rollers have polycarbonate tubes in silicone sleeves, with printed carbon-fibre pulleys.
  - Two Kraken X44s belt the floor through 12T aluminium pulleys.
- **Pivoting intake.** Polypropylene side plates. Two TTB cycloidal reducers sit at the pivots, so *likely* two X60s pivot it and one drives the rollers. The rollers mix a polycarbonate tube, two 1 in aluminium rollers, 7075 churros and birch dowels, with 16 printed nylon spinning spacers. Vertical hopper pins on the intake *likely* carry the hopper walls out with it.
- **A hopper built for State.**
  - The "States Hopper" (revision F) has polycarbonate walls and sponsor panels.
  - A horizontal section slides out on 6061 "Saber" rails, riding nylon guide blocks and idlers, braced by carbon-fibre tubes.
  - The binder describes a horizontally extending hopper on Drizzle as well.
- **Maintenance.**
  - The electronics are on top.
  - The battery sits on a bottom plate held by four screws. The crew flips the robot and uses an impact driver.
  - The battery lead is zip-tied to a "Ziptie Hook" so the battery "would [not] fall out on the bump" (post 13). Downpour drives over the BUMP (`rebuilt-2026-bump`).
- **Height.** The CAD gives no overall height. From the side shot, scaled on a 5 in bumper, the shooter side plates reach about 23 in, with the hood above them. That is an *estimate*, but it puts the robot *likely* above the TRENCH's 22.25 in (`rebuilt-2026-trench`), so it crosses the BUMP rather than going under.
- **Weight.** 112.3 lb without battery and bumpers, under 115 lb (`rebuilt-2026-robot-weight`). Only 3 rows have no mass.
- **Carried over from 2025.** The frame (`VR25A-1100A`) and bumper (`VR25A-1200A`, `VR25P-1201A` …) keep 2025 part numbers.

### Drizzle, the first robot (binder, not this CAD)

The March tech binder (CD 515759) describes Drizzle:
- a 27 x 27 in frame of 2x2 rails on WCP Swerve X2c, with bumpers lowered to 1.25 in;
- a 27 in rack-and-pinion intake: X60 at 1:18 on the rollers, X60 at 3:17 to deploy;
- a 13.5 x 22 x 27 in hopper extending to 21 in;
- a serpentine indexer on two X60s at 14 ft/s holding 10 fuel, and a 25 x 7 x 17 in feeder on two X44s;
- a turret with 400° of rotation: flywheel on two X44s, hood and azimuth on one X44 each, a 12.9 in working diameter, a 7 in X-contact bearing, a rack-and-pinion hood and three Limelights;
- a two-stage WCP GreyT telescope climber: X60 through a 23:1 Thrifty cycloidal to a Dyneema spool, 18.625 in stowed and 29.7 in extended, climbing on the side of the rung.

The suppressed `VR26A-6000D Climber` here is *likely* that climber, or its successor.

## Made vs bought

From the BOM, re-derived after this robot's rule fixes. Counts are **pieces**. All eight top-level instances are `linked`.

- **Bought (COTS): 241 part rows, 1,375 pieces.**
  - **By origin:**
    - vendor part numbers, 667: WCP, Thrifty, TTB, CTRE, REV;
    - Onshape Standard Content, 364;
    - McMaster, 205;
    - generated, 20 (belts);
    - other, 119.
  - **Fasteners are modelled in full:** 559 screws, 230 standoffs and spacers, 160 nuts, 122 rivets, 13 retainers, 8 washers. Hardware is 65% of part pieces, close to 9470's 67%.
  - **Swerve:** four "Simplified Swerve X2" bodies with no motors inside.
- **Made by the team: 166 part rows, 297 pieces.**
  - **By process:**
    - router-cut plate, 114;
    - printed, 103;
    - turned, 42: hex shafts cut to length, stub shafts;
    - cut tube, 9;
    - soft goods, 4;
    - unknown, 25.
  - **By material family:**
    - **6061 aluminium, 111:** plates, the flywheel and drum, frame tubes, hex shafts cut to length.
    - **Printed, 103:** "3D Printed" 57, the plastic not given (custom spacers; "3D Printed NYLON" and "CARBON_FIBER" also fall here); PLA 30 (custom HTD pulleys, wire combs); PETG 16 (printed pulley hubs).
    - **Polycarbonate, 27:** feeder backing (2.19 lb), the electronics panel (1.71 lb), hopper walls, rollers, mounts.
    - **Nylon, 23:** guide blocks and idlers, guards, the encoder gears.
    - **7075, 9:** ThunderHex, churros, connectors.
    - **Silicone, 7:** roller sleeves.
    - **Birch, 6:** bumper wood and intake dowels.
    - **Foam, 4:** Thrifty bumper foam.
    - **Polypropylene, 2:** intake side plates.
    - **Carbon fibre, 1:** a hopper tube.
    - **No material, 4.**
- **Naming:** 125 of 195 team rows carry Valor's code in Part number or Name: `VR` + season + `A` (assembly) or `P` (part) + a four-digit number + a revision letter. Examples: `VR26A-5000M`, `VR26P-2044E`, `VR25P-1201A`.
  - Thousands give the subsystem:

    | Code | Subsystem |
    |---|---|
    | 1000 | chassis (1100 frame, 1200 bumper, 1300 electrical, 1400 Limelights) |
    | 2000 | shooter |
    | 4000 | hotdog rollers |
    | 5000 | intake |
    | 6000 | climber |
    | 7000 | hopper |

  - The revision letter shows how far each went: intake M, hopper F, shooter E, climber D.
  - Names stay descriptive ("Hood Plate", "Left Saber"), so many coded parts are still called "Part 1" in the Name column. 12 rows are generic.
  - The study now reads this code from Part number, and a team code there beats COTS words in the name (rule added).
- **Appearance:** most 6061 is black (81), with 16 gold parts, the hood racks and top plates in the shots. Prints are dark grey and the bumper foam black.
- **Mass (BOM):** 135.0 lb in all.
  - Battery: 12.9 lb.
  - Bumpers: 9.8 lb.
  - Everything else: **112.3 lb**.
  - By subsystem: chassis 29.2 kg (with battery and bumpers), shooter 16.3 kg, intake 6.8 kg, roller floor 4.7 kg, hopper 4.3 kg.
- **Motors:** 11 in the BOM, 8 Kraken X60 and 3 X44:
  - shooter 5 X60 and hood 1 X44;
  - roller floor 2 X44;
  - intake 3 X60.

  The swerve's 8 motors are inside the simplified modules, so the robot *likely* runs 19.

## Feature scripts

None were read. Every subsystem document failed to load as a version ("Resource does not exist, or you do not have permission"), though post 10 says the document was made public. The BOM names show generators:
- `Configurable 3DP Stub Roller`;
- `3DP, Pulley Hub, 32T, 2''OD`;
- `NNt Custom HTD 5mm Pulley (0.375" Wide, … TTB Insert)`;
- `Custom Spacer`;
- `3/8" ThunderHex (26.999 in)`;
- `Tube 1"x1"x17"`.

Configurations show and hide the bumpers (post 12). No API call was spent.

## Caveats

- **Two robots named Downpour (resolved, CD 520715 posts 1, 9):** the March binder and reveal describe the first robot, now Drizzle. This CAD is the rebuilt Downpour. Binder numbers are kept under "Drizzle" and not used for this robot.
- **Simplified COTS model, Simplified Swerve X2 (resolved from context):** module bodies with no motors. The motor count says so.
- **Suppressed instances (resolved from context):**
  - `VR26A-6000D Climber` is labelled `unknown`. It is suppressed and private. Whether Downpour climbed at Championship isn't stated.
  - `Generic Game Object` and a top-level `Limelight 4 Camera` are labelled `excluded`.
- **Cameras in the CAD (resolved; rule added; whether all ran is open):** 3 Limelight 4s, 2 on side billets and 1 on the front of the shooter.
  - The first derive counted 3 generic Limelights and 1 Limelight 4: it took the "Front Limelight Support" pair and the "VR26A-1400A Limelights" assembly for cameras. Supports, billets and plural group names are now mounts.
- **Shooter backing plates (resolved; rule added):** the first derive counted the shooter's "Feeder Backing" and "Hood Backing" as bumper parts. A part named backing now counts only in the drivetrain or frame. Robot mass went from 108.6 lb to 112.3 lb, with the battery-mount fix below.
- **Team parts read as bought (resolved; rule added):** 17 rows with Valor part numbers ("Battery Bottom Panel" VR26P-1136B, "1.999 in. Rounded Hex Shaft" VR26P-2006E, "Encoder Gear (32 teeth)" VR26P-2036E) read as bought from their names. Two battery-mount parts also counted as battery mass.
- **Team parts without material (noted):** 3 rows: "L bracket", "Lower CF Tube", a CANdle mount part.
- **Material spelled several ways (noted):** "3D Printed PLA" and "PLA"; "3D Printed PETG" and "PETG"; "7075 Aluminum" and "Aluminum - 7075"; "3D Printed", "3D Printed NYLON" and "3D Printed CARBON_FIBER".
- **Printed parts without the plastic (noted):** 57 pieces say only "3D Printed": the custom spacer generator's output.
- **Linked documents not readable (open):** all five on-robot subsystem documents. BOM and shots are complete; the feature trees aren't.
- **Hood ratio (open):** about 71.8:1, from a post not in the KB, read only through a search summary.

## Dimensions seen

- Shooter: 4 fuel wide, about 23.6 in of fuel (post 14). Drum shaft 26.53 in; feeder and drum hex shafts 24–26.56 in long.
- Flywheel: 3.48 lb 6061.
- Height: *estimate* about 23 in to the top of the shooter side plates (side shot, scaled on a 5 in bumper), with the hood above.
- Roller floor: 46 + 6 2 in wheels on three axles, four stub rollers.
- Mass without battery and bumpers: 112.3 lb.
- Drizzle, not this robot (binder): 27 x 27 in frame, 12.9 in turret working diameter, climber 18.625 in stowed and 29.7 in extended.

## Reference shots

- Framed on the chassis: `robot-iso` (drum, nameplate, hood racks, roller floor, intake, hopper walls), `robot-top` (four-fuel-wide drum and hood, three rows of squish wheels, rollers), `robot-right` (side plate, hood rack, bumper), `robot-front`.
- Zoom to fit: `main-*`.
- Isolated:
  - `vr26a-1000a-chassis-*`: frame, Swerve X2, bumpers, electronics;
  - `vr26a-2000e-shooter-*`: drum, feeder, hood sector gear;
  - `vr26a-4000e-hotdog-rollers-*`: roller floor;
  - `vr26a-5000m-intake-*`: pivoting intake, cycloidals;
  - `vr26a-7000f-states-hopper-*`: sliding hopper walls.
