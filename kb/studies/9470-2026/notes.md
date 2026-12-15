<!-- kb: {"key": "9470-2026",
 "subsystems": {"9470-2026-DTASSEM": ["swerve", "electronics", "bumper"], "hopprerdcmp": ["indexer"], "9470-2026-DRUMASSEM": ["shooter", "hood", "indexer"],
                "INTAKE": ["intake-ground"], "hopprp walls": ["dumper"]},
 "instances": {"9470-2026-DTASSEM": "as-built", "hopprerdcmp": "as-built", "9470-2026-DRUMASSEM": "as-built", "INTAKE": "as-built",
               "Clearance Zone": "excluded", "hopprp walls": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "low square SDS MK5n swerve: 2x1 rails 18.5 in long between the corner modules, a diamond-lattice 1/8 in 6061 bellypan with the electronics on top, polycarbonate side guards, and a riveted frame",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}], "frame": "2x1 x 18.5 in rails, 1x1 cross tubes (6061-T6)", "frame_in": "about 27 x 27 (estimate)", "rivets": 365, "electronics": "PDP 2.0, roboRIO 2, CANivore, Pigeon 2, MPM, Orange Pi mount"}},
 {"kind": "intake-ground", "summary": "full-width slapdown intake on 1/4 in SRPP arm plates: rollers driven by two Kraken X60s at the front corners, the pivot by a third X60 through 8T:60T and #25 chain at 12T:32T; a beater bar added after a bent hex shaft at the first event",
  "params": {"motors": [{"model": "Kraken X60", "n": 2, "role": "rollers"}, {"model": "Kraken X60", "n": 1, "role": "pivot, 8T:60T then 12T:32T #25 chain (20:1)"}], "arms": "1/4 in SRPP (polycarbonate cracked; aluminium tube bent)", "rollers": "polycarbonate tube, silicone sleeve, printed PA6-CF hubs", "front_tube": "A513 steel 'TOOB', 4.45 lb", "source": "Behind the Bumpers interview; CAD"}},
 {"kind": "indexer", "summary": "sloped roller floor of eight rollers: three live hex shafts carrying 42 2 in flex wheels at the front, feeding the shooter, and five polycarbonate dead-axle rollers (four carbon fibre at Championship), all belted from one Kraken X60 at 16T:48T",
  "params": {"rollers": 8, "wheels": "42 x 2 in flex wheel 30A on 3 live 1/2 in hex shafts", "motors": [{"model": "Kraken X60", "n": 1, "via": "16T:48T spur, 20T pulleys and 43T belts"}], "hopper_width_in": 22, "source": "interview; hopprerdcmp (CAD lists polycarbonate rollers)"}},
 {"kind": "shooter", "summary": "full-width drum shooter: a 1/8 in wall 6061 drum in a silicone sleeve on four Kraken X60s (two each side, 16:26), a 4 in brass flywheel belted 54:15 on a jackshaft for inertia, fed by two polycarbonate feeder rollers on two X60s at 12:30 that stage about 12 fuel",
  "params": {"drum": "6061 tube 1/8 in wall, silicone sleeve, 4.17 lb assembly", "motors": [{"model": "Kraken X60", "n": 4, "role": "drum, 16:26"}, {"model": "Kraken X60", "n": 2, "role": "feeder, 12:30"}], "flywheel": "4 in brass, belted 54:15 via a jackshaft (frame perimeter)", "compression_in": 0.375, "staging_fuel": 12, "source": "interview; DRUMASSEM"}},
 {"kind": "hood", "summary": "hood of two polycarbonate rollers in silicone sleeves on 1/4 in 6061 side plates, rotated about the drum by a Kraken X44 through 10T 10 DP gears on large arc racks cut into the side plates; a slot added at Championship to stop it shaking side to side",
  "params": {"rollers": "2 x polycarbonate tube, silicone sleeve, printed PETG-HF hubs", "motors": [{"model": "Kraken X44", "n": 1}], "drive": "10T 10 DP spur gears on arc racks", "plates": "1/4 in 6061 (SHO-ALU25-MAIN, -HOOD)"}},
 {"kind": "dumper", "summary": "1/8 in polycarbonate hopper walls riveted to brackets that the intake pushes out when it deploys (the walls telescope forward); the front wall was lowered so a collision can't lift it onto the intake",
  "params": {"walls": "1/8 in polycarbonate", "deploy": "pushed out by the intake", "capacity": "about 20+ fuel sensed by hopper current, plus 12 staged in the feeder (interview)"}},
 {"kind": "electronics", "summary": "PDP 2.0, roboRIO 2, CANivore, Pigeon 2, VH-109 radio on the shooter, two cameras toed in ('cross-eyed') on printed mounts at the front of the shooter to watch the HUB, and an Orange Pi mount with a fan cover",
  "params": {"pdh": "PDP 2.0", "cameras": "2 generic camera bodies (mount variables 40 deg horizontal, 25 deg vertical)", "coprocessor": "Orange Pi mount (likely)"}},
 {"kind": "bumper", "summary": "bumpers of 1/8 in 5052 backing and crosslinked foam, mounted straight in the drivetrain assembly with aluminium mounts and 12 cone bumper mounts; front and back each in two halves",
  "params": {"backing": "1/8 in 5052 (DRI-ALU125-BACKING, 3.27 lb each)", "foam": "crosslinked HDPE foam", "mass_lb": 9.15}}
]} -->
# 9470 Ctrl-Alt-Defeat, 2026 REBUILT (Championship robot)

Studied in the browser on 2026-12-14 through the team's public workspace (study.json version 3, the one-sweep study). Spectrum lists it as "CMP Comp Robot". The user sent it with three other REBUILT robots, picked at random, and is no owner to ask: 9470 is an exemplar, and what only the team knows stays open.

9470 won the Archimedes division and reached Einstein in its third season. Others call it a "trench dumper": a low robot that drives under the TRENCH (22.25 in clearance, `rebuilt-2026-trench`) and fires a full-width stream. Jared Russell credits it as a pioneer of the "deep stealing" strategy (CD 520806, post 36).

The sweep read:
- the top assembly `9470-2026-MAIN`, which only holds instances; the document has no Part Studios, only a render studio and a PNG;
- six top-level instances, each a versioned link to its own document;
- a 303-row structured BOM with Name, Material, Mass and Appearance;
- the feature lists of 12 Part Studios in the shooter and intake documents. The drivetrain and hopper documents didn't open (private);
- 18 screenshots.

Sources besides the CAD:
- the FUN Robotics Network [Behind the Bumpers interview](https://www.youtube.com/watch?v=XGmvdWVnzsw) at Championship, ingested with its transcript and cited as "interview";
- the Chief Delphi thread [How did CTRL ALT DEFEAT do it?](https://www.chiefdelphi.com/t/how-did-ctrl-alt-defeat-do-it/520806), cited as "CD post N". Other teams wrote it; it holds no team write-up, and no CAD release or binder from 9470 was found.

## Overview

A low, square box (`robot-right`). The intake folds out the front and the hopper walls ride out with it. A roller floor slopes back to a full-width drum shooter across the rear, and the hood swings around the drum on big arc racks (`9470-2026-drumassem-iso`). Nothing turns: the drivetrain aims.

- **9470-2026-DTASSEM:**
  - four SDS MK5n corners;
  - 2x1 rails, a diamond-lattice bellypan and the electronics;
  - polycarbonate side guards;
  - the bumpers, mounted in this assembly (`9470-2026-dtassem-iso`).
- **INTAKE:** a slapdown on black SRPP arms (`intake-iso`). The front roller is driven by motors at its two ends.
- **hopprerdcmp** ("hopper, DCMP"): the roller floor. Three rows of 2" flex wheels at the back, by the feeder, and five plain rollers in front (`hopprerdcmp-iso`).
- **hopprp walls:** the front polycarbonate wall that telescopes out ("horiz extension front").
- **9470-2026-DRUMASSEM:**
  - the drum and the two hood rollers;
  - the feeder rollers;
  - the brass flywheel on the right side plate;
  - the radio and the camera mounts.
- **Clearance Zone** (suppressed): a reference volume, not a part. See Caveats.

## How it fits

- **Simple first, then rebuild.** The team chose week 1 and week 2 events and built a deliberately simple first robot. Its driver got about two weeks of full matches on a practice field before week 1 ("we were about to go full turret, about to go full drum, but … we wanted to have a simple bot to start with", interview).
  - The first robot fed with a single X44 and ran "three streams". The robot rebuilt for DCMP has the full-width drum (CD post 10, "build week 3 to svr … to full drum (dcmp)"). The documents are named for it: `hopprerdcmp`, `9470-2026-SHOOTERDCMP`, `9470-2026-INTAKEDCMP`.
  - The team won both early events. Others credit simple, robust design and heavy driver practice (CD posts 4, 10, 11).
- **The drum.**
  - The drum is a 6061 tube with 1/8" wall in a silicone sleeve (`SHO-ALU125-DRUMROLLER`, `SHO-SILICONE-DRUM`). Four Kraken X60s drive it, two on each side, at "16 to 26, I believe" (interview).
  - The CAD has the 26T printed pulleys and 105T, 65T and 45T belts.
  - A 4" brass flywheel adds inertia. It is belted 54:15 through a jackshaft to the far side "for frame perimeter reasons" (interview). The CAD has a 54T printed pulley and a 15T aluminium one.
- **Feeder and staging.**
  - Two polycarbonate feeder rollers sit under the drum, on two X60s at 12:30. They replaced one X44 that "did not have enough power for the amount of throughput".
  - The compression was lowered after the first robot (interview). The intake studio's variable is `#compression = 9.525 mm` (3/8").
  - Software stages about 12 fuel in the feeder without shooting. It senses hopper current to know when 20 or more are aboard (interview).
- **A hood that swings on arc racks.**
  - The two hood rollers ride plates that rotate about the drum. A Kraken X44 drives 10T 10 DP gears along arc racks cut into the 1/4" side plates (`robot-right`).
  - A slot added for Championship keeps the hood from shaking side to side, which had spread the shots (interview).
  - 2910's ReBlitz (`2910-2026-reblitz`) built the same layout: a full-width drum, a brass flywheel and a hood set through a curved rack.
- **Roller floor.**
  - There are eight rollers. Three live axles carry 42 2" flex wheels, the ones that matter most for funnelling fuel into the feeder. The rest are dead-axle rollers, kept unpowered for weight.
  - One X60 drives the floor through 16T:48T and 43T belts.
  - At Championship four rollers were carbon fibre (interview). The CAD's "rolex" rollers are polycarbonate (`tubge`), so the CAD lags this change.
  - Two screws hold the floor to the intake, so it lifts off for electronics access (interview).
- **Intake, made tougher event by event.**
  - The first intake was a hex shaft of compliant wheels, which "bent like 20°" in a final. A beater bar was added for the second event. A perforated aluminium tube also bent and polycarbonate plates cracked, so the DCMP intake has 1/4" SRPP arm plates (`DCMP-INT-SRPP25-MAINPLATE`), "even though it's more expensive" (interview).
  - The pivot is an X60 at about 20:1: 8T:60T, then #25 chain at 12T:32T with two 77-link loops. Two X60s at the front corners drive the rollers through 12T pulleys and 50T belts.
  - The front cross member `TOOB` is A513 steel at 4.45 lb, the heaviest team part. Its role is *likely* a stiff front bar that survives wall hits.
- **The hopper walls ride on the intake.** The 1/8" polycarbonate walls are pushed out by the intake. Two fixes came from experience: rivets snagged until they were flipped, and the front wall was lowered after collisions lifted it onto the intake (interview).
- **Riveted, Fabworks-friendly.** The drivetrain has 365 rivets, and fasteners make up 67% of all part pieces.
  - Side plates and gussets are pocketed with a "Part Lightening – N Ribs" feature.
  - An outside observer credits WCP and Fabworks shipping times (CD post 12). Whether 9470 outsourced its plates isn't stated.
- **Cameras watch the HUB.** Two cameras at the front of the shooter are toed in "kind of cross-eyed … to watch the hub" (interview). Their printed mount studio sets `#angle_horiz = 40 deg` and `#angle_vert = 25 deg`.
- **One driver, automated scoring.** One button deploys the intake. Scoring is automated so the driver can focus on driving and defense (interview).

## Made vs bought

From the BOM, re-derived after this robot's rule fixes. Counts are **pieces**, checked against the shots. All six top-level instances are `linked`.

- **Bought (COTS): 159 part rows, 1,464 pieces.**
  - **By origin:**
    - vendor part numbers, 925: WCP shafts, gears, pulleys, bearings and flex wheels; SDS MK5n; CTRE;
    - Onshape Standard Content fasteners, 322;
    - McMaster, 100;
    - generated, 24 (belts and chain);
    - vendor STEP, 8;
    - other, 85.
  - **Fasteners are modelled in full:** 438 rivets, 413 screws, 166 standoffs and spacers, 95 washers, 67 nuts. Hardware is 67% of part pieces, the highest share studied so far (2910-2026: 59%).
  - **Modules:** SDS MK5n with their Kraken X60 drive and X44 steer motors inside.
- **Made by the team: 125 part rows, 294 pieces.**
  - **By process:**
    - printed, 168: custom spacers from a spacer generator, custom HTD pulleys, hubs and the camera mounts;
    - router-cut plate, 54;
    - cut tube, 21: `Tube 2"x1"x18.5"` rails and 1x1 stock, plus generator-made ThunderHex and Churro shafts;
    - machined, 10;
    - soft goods, 6: the bumper foam;
    - turned, 6;
    - bent sheet, 2: the 5052 bumper backing;
    - unknown, 27.
  - **By material family:**
    - **printed, 168:** "3D Printed" 94 (the plastic is not given), "3D Printed PLA" 56, PETG 18. The names give another plastic for several parts (see Caveats).
    - **6061 aluminium, 44:** 1/4" shooter side plates (`SHO-ALU25-…`), 1/8" plates and the bellypan, and 6061-T6 tube.
    - **Polycarbonate, 21:** hopper walls, the feeder and hood roller tubes, the shooter ramp, battery mount and side guards.
    - **7075, 8:** TTB ThunderHex and Churro shafts cut to length (bought stock, made parts).
    - **Stainless, 8:** A4 washers ("washa").
    - **Foam, 6:** crosslinked bumper foam.
    - **Silicone, 4:** drum and roller sleeves.
    - **Polypropylene (SRPP), 4:** intake arms.
    - **5052, 2:** bumper backing.
    - **Brass, 1:** the 4" flywheel. It is *likely* bought: its vendor-style name matches the same part in `469-2026`.
    - **Steel, 1:** `TOOB` (A513).
- **Team parts with no material: 13 rows.** They are the Orange Pi mount parts, bumper mounts, intake roller mounting plates and two "Part N".
- **Naming:**
  - 52 team rows follow the code team-year-subsystem-material+thickness-name. Examples: `9470-2026-SHO-ALU25-MAIN` (shooter, 1/4" aluminium), `9470-2026-DRI-POLY125-SIDEGUARD` (drive, 1/8" polycarbonate), `9470-2026-DCMP-INT-SRPP25-MAINPLATE` (the DCMP intake, 1/4" SRPP), `…-PETGHF-…` and `…-PA6CF-…` (print materials).
    - Subsystem codes: DRI, SHO, HOP, INT.
    - The study now reads this pattern, and takes plate thickness and roller wall from the code.
  - The rest keep generator names (`0.6" ID Custom Spacer (0.75" OD,1.125" L)`, `1/2" ThunderHex (24.812 in)`) or casual ones ("rolex", "tubge", "TOOB", "main palate", "washa", "old thing"). Four are generic "Part N".
- **Appearance:** most team aluminium is magenta (31 of 44 6061 pieces), PETG prints magenta, PLA light or dark grey, polycarbonate translucent magenta, and the bumper foam red.
- **Mass (BOM):** 130.0 lb in all, with 19 rows that have no mass.
  - Battery: 12.9 lb.
  - Bumpers: 9.2 lb (backing 6.5 lb, foam 2.4 lb). They sit loose in the drivetrain with no bumper assembly; the study now finds them by name and material.
  - Everything else: **107.9 lb**, under the 115 lb limit (`rebuilt-2026-robot-weight`).
  - By subsystem: drivetrain 27.3 kg (with battery and bumpers), drum and hood 15.4 kg, intake 7.6 kg, roller floor 4.8 kg, hopper walls 3.9 kg.

## Feature scripts

Show code was read for the intake document's six Part Studios. The shooter document's six studios offer no Show code (their tab menu lacks it), so their feature lists were read instead. The drivetrain and hopper documents are private, so their studios weren't read.

- **Part Lightening – N Ribs** (shooter side plates, hood, spacers, supports, radio mount, intake plates) and **Part Lighten** / **"outer lighter"** (intake): rib pocketing for the plates. The shots show the triangulated pockets.
- **Custom Configurable Pulley** (shooter pulleys, roller hubs): printed HTD pulleys named `NNt Custom HTD 5mm Pulley (0.375" Wide, 1/2" Hex Bore w/ TTB Insert )`.
- **Belt & Chain Gen** (intake): `50T 5M 9mm Wide Belt` and `77L #25 Chain - 19.27 in`.
- **Shaft and spacer generators:**
  - ThunderHex shafts, renamed per part ("1/2" ThunderHex (24.812 in)");
  - `ROUND Spacer`;
  - `Custom Spacer`;
  - `Hex Shaft (AM)`;
  - **Tube Converter** (shooter tubes).
- **WCP insert features** (`Flex Wheel - Solid Core (WCP)`, `10 DP Gear - 1/2" Hex Bore (WCP)`) in a studio called "cut shit". It holds a `[CUT] 4" Flex Wheel` and a 10T gear, modified bought parts.
- **Spur gear (? teeth)** (shooter parts), **Origin Cube** and **Fillet All Edges**.
- **Layout-first:**
  - The shooter parts studio starts with `Derived 1` and a "LAYOUt" sketch.
  - The roller studio derives from three documents and sets `#hopperwidth = 558.8 mm` (22") and `#compression = 9.525 mm` (3/8").
  - The camera mount studio sets its two angles as variables.
- Untied custom features: three `myFeature` instances (`e8db1f4`, `e9d38ab`, `e7d914b`) in the intake studios. Their outputs are already named shafts and spacers, so no API call was spent.

## Caveats

- **Suppressed instance, Clearance Zone <1> (resolved from context, labelled `excluded`):** a suppressed, versioned reference volume. Not a part, and outside the BOM. *Likely* the trench or frame-perimeter envelope the robot was checked against.
- **Cameras in the CAD (resolved from context; whether both ran is open):** two generic "Camera" bodies on printed mounts at the front of the shooter. The interview describes "our two cameras" toed in to watch the HUB, which matches. The study counted one because the bodies share a generic name.
- **Bumpers loose in the drivetrain (resolved; rule added):** the first derive counted 0.22 lb of bumpers. The backing and foam carry no "bumper" ancestor, so a part named backing or foam, or made of bumper foam, now counts as bumper mass. The robot mass went from 116.9 lb to 107.9 lb.
- **Material in the name differs (resolved from context; caveat added):** six team parts contradict their names: four `…-PETGHF-…` parts (battery mount spacer, hood, feed and standoff hubs) and the `HOP-PA6CF-24tROLLERHUB` pair are all set to "3D Printed PLA". Their names say PETG-HF and carbon-fibre PA6. The names are *likely* right and the Material cell a default. Count those prints as PETG and PA6-CF.
- **Team parts without material (noted):** 13 rows (see Made vs bought).
- **Material spelled several ways (noted):** "6061-T6" and "Aluminum - 6061"; "7075 Aluminum" and "Aluminum - 7075".
- **Printed parts without the plastic (noted):** 94 pieces say only "3D Printed": the generator's custom spacers.
- **Team parts with vendor-style names (resolved from context):**
  - `4" Brass Flywheel (1/2" Triangle Bore)` is *likely* bought (the same row appears in 469-2026).
  - `32t Aluminum Plate Sprocket (#25, 1.125" Round Bore)-Mirrored` is a mirrored copy of a bought sprocket. Mirroring made it a new part, so it reads as team-made.
- **Linked documents not readable (open):** `9470-2026-DTASSEM` and `hopprerdcmp` are private. Their BOM rows and shots are complete, but not their feature trees.
- **Show code not offered, 9470-2026-SHOOTERDCMP (noted):** a public linked document whose tab menu lacks Show code. Feature lists were read.
- **Custom features not tied to parts (noted):**
  - Spur gear (? teeth) in the shooter;
  - the WCP flex wheel and gear inserts in "cut shit";
  - three `myFeature` instances and a belt in the intake studios.

  Names settle what each makes; no API call (budget rule: only when names can't settle it).
- **The CAD lags the robot (noted, interview):** the roller floor's four carbon-fibre rollers are polycarbonate in the CAD.
- **Motors (resolved):** 19 in the BOM, 14 Kraken X60 and 5 X44:
  - drive 4 X60 and steer 4 X44;
  - drum 4 X60, feeder 2 X60 and hood 1 X44;
  - roller floor 1 X60;
  - intake rollers 2 X60 and pivot 1 X60.

  This matches the interview's drum and feeder counts.

## Dimensions seen

- Frame: 2x1 rails 18.5" between SDS MK5n corners. *Estimate* about 27" square, a 108" perimeter under the 110" limit (`rebuilt-2026-starting-size`).
- Height: under the TRENCH's 22.25" (a "trench dumper", CD post 36). The CAD gives no overall height.
- Drum 16:26 on four X60s; feeder 12:30 on two X60s; brass flywheel 54:15 (interview).
- Hopper width 22"; feeder compression 3/8" (studio variables).
- Intake pivot about 20:1 (8T:60T, 12T:32T #25 chain); roller floor 3:1 (16T:48T).
- Camera mounts: 40° horizontal, 25° vertical (variables).
- Staging about 12 fuel in the feeder; hopper "20 or more" sensed by current (interview).

## Reference shots

- Framed on the drivetrain: `robot-iso` (drum and hood at the back, roller floor, hopper walls out front), `robot-right` (side: arc rack on the side plate, brass flywheel, low profile), `robot-top` (drum, hood rollers, three rows of flex wheels, electronics), `robot-front`.
- Zoom to fit: `main-iso`, `main-front` (drum and hood rollers spanning the width), `main-right`, `main-top`.
- Isolated:
  - `9470-2026-dtassem-*`: frame, MK5n, bellypan, bumpers;
  - `9470-2026-drumassem-*`: drum, hood, arc racks, flywheel;
  - `intake-*`: slapdown, SRPP arms;
  - `hopprerdcmp-*`: roller floor;
  - `hopprp-walls-*`.
