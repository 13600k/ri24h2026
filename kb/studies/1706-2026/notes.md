<!-- kb: {"key": "1706-2026", "team": 1706, "year": 2026,
 "subsystems": {"A-RB-10-CHASSIS": ["swerve", "turret", "electronics"], "A-RB-70-Spindexer": ["indexer", "electronics"],
                "A-RB-50-SHOOTER": ["shooter"], "A-RB-90-1XX": ["bumper", "indexer"], "C-RB-20-INTAKE": ["intake-ground"],
                "B-RB-60": ["electronics"]},
 "instances": {"A-RB-00-FUJIWHARA": "as-built", "A-RB-00-FUJIWHARA › FRC Game Piece": "excluded",
               "A-RB-00-FUJIWHARA › Generic Game Object": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "rectangular Thrifty Swerve Narrow drivetrain (modelled as blocks, A and B handed) on holed 2x1 rails cut from WCP stock, chosen so the swerve's bulk sits where the team wanted it and the spindexers stay as large as possible",
  "params": {"modules": "Thrifty Swerve Narrow (Block A x2, Block B x2, 5.79 lb each)", "count": 4, "motors": "inside the blocks, not in the BOM", "frame": "A-RB-10-001..004 cut from WCP-1428; front and back rails 0.99 lb, sides 0.80 lb", "frame_in": "about 1.24:1, wider than long (rail masses, top shot); size not measured", "source": "CD post 4; CAD"}},
 {"kind": "turret", "summary": "two turrets ('seeing double'), each on an 8 in bore Kaydon Reali-Slim thin-section bearing (KC080XP0), turned by a Kraken X44 through a printed 8 DP PAHT-CF spur gear cut tight to wear in; two CANcoders per turret read absolute position by the Chinese remainder theorem; cable chain on blue pulleys retracted by a 4 lb constant-force spring",
  "params": {"count": 2, "bearing": "KC080XP0 (Kaydon Reali-Slim, 8 in bore, catalogue number)", "drive": "8 DP spur gear, printed PAHT-CF (post 15), aluminium 'Turret Gear' 0.41 lb", "motors": [{"model": "Kraken X44", "n": 4, "note": "chassis: per turret, likely one azimuth and one kicker ('REVERSING FEEDER')"}], "encoders": "2 CANcoders per turret, CRT (posts 5, 6); 4 in the CAD", "cable": "energy chain, 4 lb constant-force spring (post 4)", "envelope": "shooter fits a 12 in diameter cylinder (post 7)", "backlash": "3-4x less than bought gears; worn in at about 50% until 10-15 A, then greased (post 18)"}},
 {"kind": "shooter", "summary": "two compact turret shooters, each a 5 in aluminium flywheel (the only outsourced parts) and a stack of 3 in urethane wheels geared from one Kraken X60, with rear 1 in accelerator wheels at a different speed, all packed inside a 12 in diameter cylinder",
  "params": {"count": 2, "wheels": "3 in solid urethane 45A x2 and 1 in solid urethane 45A x4 per shooter", "flywheel": "5 in aluminium, outsourced (post 5)", "motors": [{"model": "Kraken X60", "n": 2, "note": "one per shooter"}, {"model": "Kraken X44", "n": 2, "note": "one per shooter, role not read"}], "gears": "20 DP 18T, 26T, 28T, 34T; HTD 5 mm belts 56T, 83T, 100T", "envelope_in": 12, "source": "CD posts 4, 5, 7; CAD"}},
 {"kind": "indexer", "summary": "twin spindexers: two turntables side by side, each a dark disc with a blue printed spiral cone in the middle, driven by its own Kraken X44 through #25 chain inside polycarbonate walls; a sloped plate out of the intake stops fuel jamming under the spindexer wall",
  "params": {"count": 2, "motors": [{"model": "Kraken X44", "n": 2, "via": "10T #25 sprocket, 81-link chain"}], "parts": "RB-70-105 6061 base 2.54 lb, RB-70-101 polycarbonate, printed PLA cones (blue), WCP-0972", "anti_jam": "sloped plate out of the intake (posts 8, 9)", "capacity": "B bot about 84 fuel (post 17); A bot not stated"}},
 {"kind": "intake-ground", "summary": "intake that slides out the front on rails, carrying its own polypropylene hopper box; two polycarbonate rollers and a hex shaft of 27 1 in urethane wheels, on three Kraken X60s, with #25 chain and a pivoting front bar; it pushes into the bumper foam when it extends",
  "params": {"motors": [{"model": "Kraken X60", "n": 3}], "rollers": "C-RB-20-104/105 polycarbonate tubes; 27 x 1 in solid urethane 45A on 1/2 in hex", "hopper": "polypropylene sides and front (C-RB-20-113, -114)", "tubes": "RB-XX-A-27.729-TT x3, RB-XX-A-28.356-TT, RB-20-A-29.531-TT", "chain": "#25: 65L x2, 52L, 32L x2", "bumper": "clips through the bumper foam (post 6)"}},
 {"kind": "bumper", "summary": "bumpers of 1/8 in 5052-H32 U-channel backing stock bought formed, with holes on a 1 in pattern, cut to length and filled with 2.75-3 in PE foam under sewn fabric; the front is two short pieces either side of the intake",
  "params": {"backing": "1/8 in 5052-H32 U channel, 1 in hole pattern (post 11)", "foam": "about 2.75-3 in PE foam, McMaster (post 11); modelled as massless blocks", "mass_lb": 7.4, "note": "backing only"}},
 {"kind": "electronics", "summary": "PDP 2.0, roboRIO 2, CANivore and Pigeon 2 under the spindexer plate; three Limelight 4s, one on a tower stiffened by a leftover Thrifty telescope tube from the dropped climber",
  "params": {"pdh": "PDP 2.0", "cameras": "3 Limelight 4 (2 chassis, 1 on B-RB-60)", "radio": "VH-109", "tower": "TTB-TUBE-008 remnant of the climber, against vibration (post 4)"}}
]} -->
# 1706 Ratchet Rockers, 2026 REBUILT: "Mirage" (Championship A bot)

Studied in the browser on 2026-12-14 through the team's public workspace (study.json version 3). Spectrum lists it as "Comp Robot". The user sent it with three other REBUILT robots, picked at random. 1706 is an exemplar, with no owner to ask.

The robot is named for a desert mirage: "seeing double, hence the double turrets" (CD post 4). A search result credits it with the St. Louis and Oklahoma Regionals and describes "dual turrets, dual spindexers, and a high-speed intake". That claim was not checked against FIRST's records.

The sweep read:
- the workspace's only tab, an assembly `Mirage Public Release` holding one instance, `A-RB-00-FUJIWHARA <1>`, linked from a private document;
- the six subassemblies inside it, plus 17 suppressed "FRC Game Piece" instances and a "Generic Game Object";
- a 331-row structured BOM. The first read had no Quantity column, so every row counted as one piece. A fix-up run added the column (see Caveats);
- 22 screenshots;
- no Show code, because no Part Studio is readable (see Feature scripts).

Sources besides the CAD:
- the Chief Delphi thread [1706 Ratchet Rockers 2026 CAD Release – Mirage (Champs Version)](https://www.chiefdelphi.com/t/1706-ratchet-rockers-2026-cad-release-mirage-champs-version/522276), with team posters Emerson1706, Jaxbro151 and Kerflappadoodle, cited as "CD post N". The KB holds posts 1–20 of 26.
- The off-season B bot's CAD is linked there (post 13) and was not studied. A later post, read only through a search summary, gives the A bot's shooter as 12 in and the B bot's as 14 in.

## Overview

The robot is a rectangle, wider than it is long (`robot-top`).
- **Front:** the intake slides out on rails, carrying a polypropylene hopper box (`c-rb-20-intake-iso`).
- **Middle:** two spindexers sit side by side, each a disc with a blue spiral cone, inside curved polycarbonate walls (`a-rb-70-spindexer-iso`).
- **Back:** two turrets, each on a thin-section bearing in the chassis, with a compact shooter on top (`a-rb-50-shooter-iso`, `robot-iso`).
- **Camera tower:** a Limelight on a tower between the turrets.
- **Bumpers:** blue blocks on 5052 U channel. The front is only two short pieces, either side of the intake.

| Subassembly | Contents |
|---|---|
| **A-RB-10-CHASSIS** | rails and crossbars; four block Thrifty Swerve Narrow modules; turret plates, bearings, gears, motors and CANcoders; the reversing feeders and kicker brackets into each turret; 2 Limelight 4s; the battery and breaker |
| **A-RB-70-Spindexer** | base plate, discs, cones, walls, two X44s on #25 chain; the PDP 2.0, roboRIO 2, CANivore and Pigeon 2 under the plate |
| **A-RB-50-SHOOTER** (×2, one per turret) | side plates, 5 in flywheel, 3 in and 1 in urethane wheels, one X60 and one X44 |
| **A-RB-90-1XX** (rigid) | polycarbonate hopper walls and the 5052 bumper backing |
| **C-RB-20-INTAKE** | the sliding intake, its hopper box, rollers and three X60s |
| **B-RB-60** | the camera tower: a Limelight 4, the VH-109 radio, a TTB tube |

## How it fits

- **Everything comes from the 12 in cylinder.** "Most of the reason for a lot of choices on the shooters came down to making it all fit in a 12" diameter cylinder. That became a strict design constraint based on the overall robot architecture" (CD post 7). A designer "spent over a week just playing around with all of the placements".
  - Two turrets and two spindexers fill the frame, so each turret gets a fixed circle.
  - The front wheels and rear accelerator wheels are geared, not belted to one shaft, "to maintain the correct rotation and gear ratio … because we run the front wheel different speeds from the rear accelerator wheels" (post 4).
- **Narrow swerve buys spindexer room.** Thrifty Swerve Narrow "allowed us to focus the bulk of the swerve to more where we wanted it and especially keep our spindexer as big as possible" (post 4). The CAD models the modules as blocks, A and B handed.
- **Thin-section turret bearings.** Each turret rides on a `KC080XP0`, a Kaydon Reali-Slim bearing with an 8 in bore (read from the catalogue number), 0.84 lb each.
  - The turret gear is 8 DP. Its pinion is printed in Bambu PAHT-CF (post 15). It was printed tight to cut backlash "3-4x" against a bought gear, worn in at about 50% speed until current fell to 10–15 A, then greased (post 18).
  - Two CANcoders per turret give absolute position through the Chinese remainder theorem (posts 5, 6). The CAD shows 4 CANcoders and magnets on one encoder plate; the other turret's aren't modelled (post 6).
  - The cable chain runs over the blue pulleys, and a 4 lb constant-force spring pulls it back (post 4).
- **Twin spindexers.**
  - Each turntable has its own Kraken X44, driven through a 10T #25 sprocket and an 81-link chain.
  - The blue printed cones spread the fuel outward.
  - A plate sloping up out of the intake was added after fuel stuck under the spindexer wall. Stuck fuel dented the wall and stopped the intake retracting; "it worked very well after we had a few iterations of it" (posts 8, 9).
  - Capacity: the off-season B bot holds "about 84 balls" (post 17). The A bot's isn't stated.
- **The intake slides, its hopper box with it.** Three Kraken X60s drive it. There are two polycarbonate roller tubes and a 1/2 in hex shaft of 27 1 in urethane wheels, with #25 chain throughout.
  - In the model the intake overlaps the bumper. In real life "it just pushes itself into the foam in the bumper", which keeps holes a good distance from plate edges (post 6).
- **Plate thickness by job.** Plates are 1/8, 1/4 and 3/8 in aluminium. Thicker plates go where parts need strength; 3/8 in can be edge-tapped (post 6).
  - The pocketing is "just a bunch of X's", what the team's lightening feature script produced (post 4).
- **Made in house.** "We machined every part other than the flywheels in house" (posts 5, 6). The shop has 2 CNC routers, a CNC and a manual 3-axis mill, and a CNC and a manual lathe.
- **The climber was dropped.** The Thrifty telescope tube on the camera tower "is the remnants of our climber". It now stiffens the Limelight mount against vibration (post 4). No climber is in the CAD.
- **Bumpers.**
  - A vendor forms "bumper backing stock" from 1/8 in 5052-H32 with holes on a 1 in pattern. The team cuts it to length and mounts hardware.
  - About 2.75–3 in of McMaster PE foam fills the U, under sewn fabric.
  - The newer XPE foam "feels very stiff" and wasn't used yet (post 11).
- **Weight and height.**
  - BOM mass without battery and bumpers is 109.9 lb, under 115 lb (`rebuilt-2026-robot-weight`). 16 rows have no mass, including the swerve blocks' insides and the bumper foam.
  - The CAD gives no overall height. The shooters sit above the frame on the turrets, so the robot is *likely* too tall for the TRENCH's 22.25 in (`rebuilt-2026-trench`) and goes over the BUMP instead. The CAD doesn't settle it.

## Made vs bought

From the BOM with its Quantity column, re-derived after this robot's rule fixes. Counts are **pieces**. The one top-level instance is `linked`.

- **Bought (COTS): 110 part rows, 487 pieces.**
  - **By origin:**
    - vendor part numbers, 199: WCP shafts, gears, sprockets, pulleys and urethane wheels; TTB; Thrifty;
    - Onshape Standard Content fasteners, 129;
    - McMaster, 22: bronze sleeve bearings and magnets;
    - generated, 16: belts and chain;
    - other, 121.
  - **Fasteners are partly modelled:** 108 screws, 21 nuts, 9 washers. Hardware is 15% of part pieces, against 9470's 67%.
  - **Swerve:** four block Thrifty Swerve Narrow modules, single bodies with no motors inside.
  - **Turret bearings:** two `KC080XP0`. Their catalogue number now reads as a vendor SKU (rule added).
- **Made by the team: 209 part rows, 423 pieces.**
  - **By process:**
    - router-cut plate, 278;
    - printed, 82;
    - bent sheet, 24: 5052 bumper U channel, flat-pattern brackets;
    - turned, 4;
    - cut tube, 2;
    - unknown, 33.

    The frame rails are tube cut from `WCP-1428` stock but read as plate: their names give no tube size.
  - **By material family:**
    - **6061 aluminium, 253:** frame rails, turret plates, shooter plates, standoffs and spacers (`RB-01-F-1.000-CC`).
    - **PLA, 82:** custom HTD pulleys, the blue spindexer cones, energy-chain mounts, and 40 small `A-RB-10-301` parts.
    - **5052 aluminium, 24:** bumper backing, energy-chain and spring mounts, flat-pattern brackets.
    - **Polycarbonate, 17:** hopper walls, spindexer walls, intake roller tubes and plates, ramps.
    - **Glass-filled nylon, 15:** ramp supports, spindexer parts, a swerve zip-tie holder.
    - **Polypropylene, 6:** the intake hopper box and the spindexer "FOREHEAD".
    - **Stainless, 4:** straight pins.
    - **7075, 1;** aluminium with no alloy, 3.
    - **No material, 18 pieces (13 rows).**
- **Naming:** 118 of 217 team rows carry the code `[revision-]RB-subsystem-number`, and 44 are generic "Part N".
  - Revisions A, B and C (`A-RB-10-001-BACK`, `C-RB-20-101_PLATE_INTAKE`, `B-RB-60`).
  - Subsystems:

    | Code | Subsystem |
    |---|---|
    | 00 | robot |
    | 10 | chassis |
    | 20 | intake |
    | 30 | two flat-pattern brackets in the chassis (role not read) |
    | 50 | shooter |
    | 60 | camera tower |
    | 70 | spindexer |
    | 80 | turret |
    | 90 | hopper and bumpers |

  - Stock parts carry their size in the code: `RB-XX-A-27.729-TT` is tube 27.729 in long, `RB-01-F-1.000-CC` a 1 in standoff, `RB-70-F-0.875-SS` a spacer.
  - Cut stock keeps the stock's SKU in Part number (`WCP-1428`), which first made the frame rails read as bought (rule added).
- **Appearance:** 6061 is light grey (120) or dark grey (116). PLA is mostly blue (58: cones, pulleys, chain pulleys). Polycarbonate is translucent grey, and the bumper blocks are blue.
- **Mass (BOM):** 130.2 lb in all.
  - Battery: 12.9 lb.
  - Bumper backing: 7.4 lb.
  - Everything else: **109.9 lb**.
  - By subsystem: chassis 29.0 kg (with battery and swerve blocks), intake 8.3 kg, hopper and bumpers 7.9 kg, both shooters 7.5 kg, spindexers 5.4 kg, camera tower 1.0 kg.
- **Motors:** 13 in the BOM, 8 Kraken X44 and 5 X60:
  - chassis 4 X44 (per turret, *likely* azimuth and kicker);
  - spindexers 2 X44;
  - shooters 2 X60 and 2 X44;
  - intake 3 X60.

  The swerve's 8 motors are inside the blocks and not counted, so the robot *likely* runs 21.

## Feature scripts

None were read. The workspace's only tab is the release assembly, and its single instance links to a private document, so no Part Studio or Show code is reachable. The thread credits the X pocketing to the team's "lightening feature script" (post 4). The pulleys come from the "Custom HTD 5mm Pulley" configurator, two of them scaled (`15t Custom HTD 5mm Pulley SCALED CONFIG`). No API call was spent.

## Caveats

- **No Quantity column (resolved; rule and caveat added):** the first sweep's BOM had Name, Material, Part number, Mass and Appearance, but no Quantity. Every row counted as one piece: 6 motors and 69 lb.
  - The study script now adds a missing Quantity column when the BOM offers it, and a caveat flags a BOM read without one.
  - A `--only bom` fix-up re-read it: 13 motors, 130.2 lb.
- **Team codes on cut stock (resolved; rule added):** `A-RB-10-001-BACK` with Part number `WCP-1428` read as bought. A `[A-]RB-NN-` code in the name now marks a made part and counts as a numbering pattern.
- **Turret bearing tagged team-made (resolved; rule added):** `KC080XP0` had no vendor prefix. Kaydon Reali-Slim catalogue numbers now read as vendor SKUs.
- **Simplified COTS model, Block Thrifty Swerve Narrow A/B (resolved from context):** single bodies, so the drive and steer motors are missing. The motor count above says so.
  - The study's simplified-model caveat now also catches names starting "Block". `BLOCK CAD - …` bodies, a team's own block CAD (3005-2025-block), are not caught.
- **Suppressed game pieces (resolved from context, labelled `excluded`):** 17 "FRC Game Piece" instances and a "Generic Game Object", suppressed inside the wrapper. They are fuel and a field reference, not robot parts.
- **Cameras in the CAD (resolved from context; whether all ran is open):** 3 Limelight 4s, 2 on the chassis and 1 on the camera tower. Post 4 describes the tower one in use. Whether all three ran isn't stated.
- **Team parts without material (noted):** 13 rows: some hopper box corners (`C-RB-20-115`), the breaker holder, an angled support, several "Part N".
- **Material spelled several ways (noted):** "3D Printed PLA" and "PLA".
- **Team part with a vendor-style name (resolved from context):** `32t Aluminum Plate Sprocket (#25, 1.125" Round Bore)-Mirrored`, a mirrored copy of a bought sprocket, as in 9470.
- **Linked document not readable (open):** `A-RB-00-FUJIWHARA` is in a private document. BOM and shots are complete; the feature trees aren't.
- **Turret encoders on one side only (resolved, CD post 6):** both turrets use two CANcoders; one side's "just aren't modeled".
- **Intake overlaps the bumper (resolved, CD post 6):** intended; it pushes into the foam.
- **The CAD lags the robot (noted):** the climber was removed and only its tube remains (post 4).

## Dimensions seen

- Shooter envelope: a 12 in diameter cylinder per turret (post 7); B bot 14 in (search summary).
- Turret bearing: 8 in bore Reali-Slim (`KC080XP0`); turret gear 8 DP (post 15).
- Shooter: 5 in flywheel, 3 in and 1 in urethane wheels.
- Intake: cross tubes 27.7–29.5 in long; 27 1 in urethane wheels.
- Frame: front and back rails 0.99 lb, sides 0.80 lb. The frame is wider than it is long, about 1.24:1, but its size wasn't measured.
- Bumpers: 1/8 in 5052-H32 U, 1 in hole pattern, 2.75–3 in PE foam (post 11).
- Mass without battery and bumpers: 109.9 lb.

## Reference shots

- Framed on the chassis: `robot-iso` (two turrets and shooters at the back, spindexer walls, intake hopper box), `robot-top` (spindexer discs and cones, turrets, intake slid out), `robot-front`, `robot-right`.
- Zoom to fit: `main-*`.
- Isolated:
  - `a-rb-10-chassis-*`: frame, turret plates, swerve blocks;
  - `a-rb-70-spindexer-*`: twin turntables, cones, walls;
  - `a-rb-50-shooter-*`: compact shooter, flywheel, wheel stack;
  - `c-rb-20-intake-*`: sliding intake and hopper box;
  - `a-rb-90-1xx-*`: hopper walls and bumpers;
  - `b-rb-60-*`: camera tower.
