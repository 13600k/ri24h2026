<!-- kb: {"key": "604-2026", "team": 604, "year": 2026,
 "subsystems": {"Chassis Assembly": ["swerve", "bumper", "electronics"], "Superstructure Assembly": ["turret", "electronics"],
                "Turret Assembly": ["turret", "shooter", "hood"], "Hopper Assembly": ["indexer"], "DPC Assembly": ["indexer"],
                "Intake Assembly": ["intake-ground"]},
 "instances": {"Chassis Assembly": "as-built", "Superstructure Assembly": "as-built", "Turret Assembly": "as-built",
               "Hopper Assembly": "as-built", "DPC Assembly": "as-built", "Intake Assembly": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "27 in square WCP Swerve X2 chassis with internal cross rails that box in the battery and each swerve, an aluminium 'armor' frame ('Dyeper') around the serializer tied to the rear bumper mounts, and a 4.17 lb polycarbonate bellypan",
  "params": {"modules": "WCP Swerve X2 (no motors in the CAD)", "count": 4, "frame_in": "27 x 27 (CD post 1)", "rails": "outer rails 0.64 lb, long inner 0.83 lb, short inner 0.24 lb, 6061", "bellypan": "polycarbonate, 4.17 lb (heaviest team part)", "armor": "Dyeper Assembly: diagonal and rear rails, 1/8 in mount plates"}},
 {"kind": "turret", "summary": "single-stream turret hung inset from a polycarbonate top plate on a slider bearing: a segmented polycarbonate ring against an aluminium gear plate, PETG spacers tuned by trial for clearance, moly grease; turned by a Kraken X60 through #25 chain and a 10T 10 DP steel spur gear",
  "params": {"bearing": "polycarbonate ring + 6061 'Base Plate Gear' (1.54 lb), PETG spacers, moly grease (posts 1, 15, 19)", "motors": [{"model": "Kraken X60", "n": 1, "via": "10T:24T #25 chain, 10T 10 DP steel spur on the base plate gear"}], "mount": "polycarbonate Turret Mount Plate 1.25 lb", "why": "scoring and feeding on the move worth a slower single stream (post 1)"}},
 {"kind": "shooter", "summary": "turret launcher: a 2 in printed main roller in silicone tubing on two Kraken X60s, with two 4 in brass flywheels on belts for inertia and a 1.25 in hood roller; launch pairs come from offline Monte-Carlo tables, adjusted for robot motion",
  "params": {"motors": [{"model": "Kraken X60", "n": 2, "role": "main roller"}], "main_roller": "2 in PETG half rollers, silicone tubing zip-tied in grooves (post 13)", "flywheels": "4 in brass, 1/2 in triangle bore, x2 (1.54 lb each)", "hood_roller": "1.25 in PETG, silicone", "pulleys": "printed HTD 5M 18T", "software": "Monte-Carlo launch table (CSV), shoot on the fly (post 1)"}},
 {"kind": "hood", "summary": "hood plates driven by a Kraken X44 through an 8T steel spur gear, a stage shaft and a printed PETG hood pinion, with printed hardstops; a reverse shaft turns the hood roller",
  "params": {"motors": [{"model": "Kraken X44", "n": 1}], "drive": "8T 20 DP steel spur, stage 1 shaft, PETG hood pinion", "parts": "6061 hood plates, PETG 'Bart Simpson' (0.52 lb), PETG hardstops"}},
 {"kind": "indexer", "summary": "'Dynamic Point of Capture' serializer (a dye rotor, after paintball feeders): a rotor spinning inside a circular birch-plywood bucket scoops fuel onto an up-feed roller, which pushes it up a corrugated-plastic tube into the turret; separate motors for rotation and up-feed, their ratio tuned in software",
  "params": {"motors": [{"model": "Kraken X60", "n": 2, "role": "rotation (MAXPlanetary, #25 chain) and up-feed"}], "rate": "about 15 fuel/s single stream vs about 23 full width (prototype, post 1)", "bucket": "birch plywood, split in two for battery and electronics access; PETG 'Roman Balcony' standoffs", "infeed": "3 x 2 in omni wheels 80A", "tube": "corrugated plastic held round by printed PETG ends ('Chefs Hat')"}},
 {"kind": "indexer", "summary": "sliding hopper of two laminated layers of corrugated plastic, pushed out by the intake and pulled back by surgical tubing tied to the superstructure; 0.090 in polycarbonate sandwiched around the slots, assembled with Gorilla tape and double-sided tape",
  "params": {"walls": "corrugated plastic, 2 layers (modelled as polypropylene)", "slots": "0.090 in polycarbonate reinforcement (0.62 lb each)", "deploy": "pushed by the intake; surgical tubing retracts (post 1)"}},
 {"kind": "intake-ground", "summary": "over-the-bumper intake with independent polycarbonate arms, each deployed by its own Kraken X44 so the sides can flex endstop to endstop; motors inside the frame, belts to dead-axle polycarbonate rollers in silicone tubing on TPU plugs, TPU 'Reverse Pants' keeping belts on, and a kicker bar sprung by surgical tubing",
  "params": {"motors": [{"model": "Kraken X44", "n": 2, "role": "arms, one per side"}, {"model": "Kraken X60", "n": 2, "role": "rollers (likely)"}], "arms": "polycarbonate, chosen over SRPP so belt centre distance stays (post 1)", "rollers": "polycarbonate tube, silicone tubing, TPU pulley plugs, each on its own dead axle", "kicker": "polycarbonate tube on TPU plugs held by string, surgical-tubing spring", "chain": "#25 arm chain, 36T SplineXL sprockets"}},
 {"kind": "bumper", "summary": "birch plywood bumpers in front and back assemblies, three plates per side, with fabric covers and Spectrum-style TPU corner mounts; mounts integrated with the serializer armour",
  "params": {"backing": "birch plywood: 2.70 lb centre plate and two 1.31 lb side plates per side", "corners": "TPU 'Spectrum Corner Mount', 6061 corner gussets", "mass_lb": 12.15}},
 {"kind": "electronics", "summary": "PDP 2.0, roboRIO 2, CANivore, Pigeon 2 and VH-109 on printed PETG mounts; two Orange Pi mounts for PhotonVision; four camera mounts (one each side, two at the back) with aluminium shields, but no camera bodies modelled",
  "params": {"pdh": "PDP 2.0", "coprocessors": "2 Orange Pi (OPI Mount Base/Cover)", "cameras": "4 for PhotonVision MultiTag, 1 each side, 2 back (post 1); mounts only in the CAD", "video": "DJI Osmo Nano mount on the turret"}}
]} -->
# 604 Quixilver, 2026 REBUILT: "Toploader"

Studied in the browser on 2026-12-14 through the team's public workspace (study.json version 3). Spectrum lists it as "Team 604 Quixilver". The user sent it with three other REBUILT robots, picked at random. 604 is an exemplar, with no owner to ask.

The sweep read:
- the workspace's only tab, the assembly `Toploader Assembly`, with six top-level instances, each a versioned link to its own document;
- a 417-row structured BOM with Item, Quantity, Part number, Description, Name, Material, Mass and Appearance;
- 20 screenshots;
- no Show code: every subsystem document failed to open as a version.

Sources besides the CAD:
- [Team 604 Quixilver – 2026 Robot CAD and Code Release](https://www.chiefdelphi.com/t/team-604-quixilver-2026-robot-cad-and-code-release/524289), cited as "post N".
  - The KB holds posts 1–20 of 24.
  - Team posters are yashsethu, mimanshaDakwala and NTTT.
  - Post 1 is a full write-up, covering the concept, each subsystem and the software.

## Overview

A 27 in square robot with tall corrugated-plastic walls (`robot-iso`).
- **Turret:** sits inset at the top, under a ring gear on a polycarbonate plate (`turret-assembly-iso`).
- **Serializer:** below the turret, a spinning rotor in a round birch-plywood bucket feeds fuel up a black corrugated tube into the turret (`dpc-assembly-iso`).
- **Hopper:** slides forward over the intake.
- **Intake:** arms drop over the front bumper (`robot-right`).
- **Bumpers:** yellow.

| Subassembly | Contents |
|---|---|
| **Chassis Assembly** | frame with inner rails, the Dyeper armour, front and back bumpers, 4 WCP Swerve X2, electronics |
| **Superstructure Assembly** | tube frame over the serializer, the turret mount plate, turret rotation gearbox, camera mounts, corrugated hopper walls |
| **Turret Assembly** | base plate gear, flywheels, main and hood rollers, hood gearbox, an Osmo Nano mount |
| **Hopper Assembly** | the sliding corrugated hopper and its polycarbonate slider mounts |
| **DPC Assembly** | the serializer: mounting plate and rotation gearbox, rotor, plywood bucket |
| **Intake Assembly** | arm gearboxes and the arm assembly with rollers and kicker bar |

## How it fits

- **Built around the serializer.**
  - The team chose a single-stream turret "for strategic flexibility": scoring and feeding on the move "was worth BPS reduction vs full-width".
  - A prototype serializer did "~15BPS single stream vs ~23BPS for full-width".
  - "Serialization was identified as the limiting factor for BPS, not launcher or intake", so "all subsystems are built around the serializer" (post 1).
  - The 27 in square chassis maximises room for the circular bucket "without using custom swerves/chamfered chassis corners".
- **Dynamic Point of Capture.**
  - The rotor "spins to scoop up fuel from the circular 'bucket'", bringing the capture point to the fuel. It is "commonly referred to as a 'dye rotor', inspired by paintball gun feed mechanisms" (post 1).
  - Two X60s run rotation (through a MAXPlanetary and #25 chain) and up-feed separately, so their ratio is tuned in software.
  - Three 2 in omni wheels on the infeed roller reduce forces.
  - Fuel climbs a corrugated-plastic tube held round by printed ends ("Chefs Hat"). Each new fuel pushes the column up into the turret.
  - The plywood bucket is split in two for battery and electronics access. Plywood was chosen for its stiffness for its weight.
  - 1706's Mirage (`1706-2026`) solves the same problem with twin spindexers.
- **A slider-bearing turret.**
  - The turret hangs from the polycarbonate top of the superstructure on a "segmented polycarbonate ring and an aluminum gear with PETG spacers between them" (post 15).
  - The spacers set the bearing's clearance "through trial and error without needing to remake major components", with "lots of grease" (post 1): moly grease, with no reaction with the polycarbonate (post 19).
  - The turret is packed to minimise its swept volume, which keeps hopper capacity and "ball flow" up.
  - One X60 turns it through #25 chain and a 10T steel spur on the base plate gear.
- **Launcher.** A 2 in printed main roller in silicone tubing runs on two X60s. The tubing is zip-tied into grooves in the roller (post 13). Two 4 in brass flywheels ride the side shafts for inertia, and a 1.25 in hood roller sits on a reverse shaft. An X44 drives the hood through a printed pinion.
- **Shoot on the fly.**
  - Offline Monte-Carlo runs find angle and velocity pairs least sensitive to error, saved as a CSV table.
  - The launch vector cancels the robot's velocity.
  - Scoring runs automatically when velocity, angle and yaw are in tolerance and the cameras see at least 2 tags (post 1).
- **Independent intake arms.**
  - "Uses one x44 on each side to deploy/retract". This fixes the chain breaking of 604's 2024 slapdown, whose two sides were mechanically connected: the arms "can flex endstop to endstop (one side retracted, the other fully extended) without damage".
  - Motors stay inside the frame and belts carry power out.
  - TPU "Reverse Pants" hold the belt on during big deflections.
  - The arms are polycarbonate, chosen over SRPP to avoid permanent deformation that would change belt centre distance (post 1).
  - The dead-axle rollers are polycarbonate in silicone tubing on TPU plugs.
  - A kicker bar is sprung by surgical tubing and held by string, not bolts, so it flexes (posts 1, 19).
  - A playoff roller "literally split in half" and the intake kept working (post 10).
- **A corrugated-plastic hopper.**
  - It is two laminated layers, cut with scissors and joined with Gorilla tape and double-sided tape.
  - 0.090 in polycarbonate is sandwiched around the slots.
  - The intake pushes it out and surgical tubing pulls it back (post 1).
- **A bump robot.** "Since we knew pretty early on that a bump robot would be slower getting into the neutral zone", the autos targeted fuel left from the trench race (post 7). Toploader crosses the BUMP (`rebuilt-2026-bump`). Its walls stand well above the TRENCH's 22.25 in (`rebuilt-2026-trench`; `robot-right`).
- **Make it with what you have.** The team lists its means as "tubing jigs, Fabworks, 3D printing, minimal router access" (post 1).
  - The superstructure is holed 1x1 tube with gussets.
  - Prints are mostly 100% infill PETG, with more TPU each year because PETG shatters. They avoid PLA (it softens in a hot car) and carbon-fibre filament (health precaution) (post 11).
  - Tube plugs are 95A TPU at 100% infill with 4 walls, replaced every 1–2 events (post 6).
- **Weight.** 111.4 lb without battery and bumpers, under 115 lb (`rebuilt-2026-robot-weight`). 24 rows have no mass, including the bumper covers and fabric, and the swerve modules' insides.

## Made vs bought

From the BOM, re-derived after this robot's rule fix. Counts are **pieces**. All six top-level instances are `linked`.

- **Bought (COTS): 139 part rows, 332 pieces.**
  - **By origin:** vendor part numbers, 145 (WCP, REV, CTRE); other, 187. No McMaster or Onshape Standard Content.
  - **Fasteners are hardly modelled:** 4 screws, 10 nuts, 4 washers. The 195 standoffs and spacers are mostly printed PETG hex spacers from a spacer generator. Hardware is 28% of part pieces.
  - **Swerve:** four WCP Swerve X2 at 6.94 lb each, with no motors inside.
- **Made by the team: 224 part rows, 423 pieces.**
  - **By process:**
    - printed, 204;
    - router-cut plate, 155 (plywood included);
    - cut tube, 16;
    - machined, 2;
    - turned, 1;
    - unknown, 45.
  - **By material family:**
    - **PETG, 204:** spacers, pulleys, rollers, mounts, the "Roman Balcony" bucket standoffs, "Chefs Hat". All appear orange.
    - **6061 aluminium, 118:** rails, gussets, plates, the turret base plate gear.
    - **Polycarbonate, 22:** bellypan, turret mount plate, intake arms and rollers, slot reinforcement.
    - **Urethane (TPU), 19:** tube plugs, camera mount, wire guides, Reverse Pants, corner mounts.
    - **Birch plywood, 16:** bumper plates and the serializer bucket.
    - **Polypropylene, 14:** the corrugated-plastic walls ("Coroplast").
    - **Silicone, 9:** roller tubing.
    - **Brass, 2:** the 4 in flywheels. They are *likely* bought (see Caveats).
    - **No material, 19 rows:** the bumper covers and foam parts (Part 10–25, cyan), the Pigeon mount.
- **Naming:** no part code. Names are descriptive and playful: "Bart Simpson" (a hood part), "Roman Column", "Roman Balcony", "Chefs Hat", "Reverse Pants", "Dyeper" (the serializer armour). Generators name spacers and shafts (`Spacer - 1-2 in Hex, L: 0p125 in`, `WCP Lightened Hex - 3-8 in, L: 1p5 in`). 17 rows are generic "Part N".
- **Appearance:**
  - **6061:** light grey.
  - **PETG:** orange.
  - **Birch:** light orange.
  - **Polycarbonate:** translucent grey.
  - **Corrugated walls:** white and dark grey.
- **Mass (BOM):** 136.5 lb in all.
  - Battery: 12.9 lb.
  - Bumpers: 12.2 lb.
  - Everything else: **111.4 lb**.
  - By subsystem: chassis 32.7 kg (with battery, bumpers, swerve), serializer 7.9 kg, intake 6.8 kg, turret 6.7 kg, superstructure 5.4 kg, hopper 2.4 kg.
- **Motors:** 10 in the BOM, 7 Kraken X60 and 3 X44:
  - turret rotation 1 X60, launcher 2 X60, hood 1 X44;
  - serializer 2 X60;
  - intake arms 2 X44 and rollers 2 X60.

  The swerve's motors aren't modelled, so the robot *likely* runs 18.

## Feature scripts

None were read. Every subsystem document failed to load as a version. The BOM names show generator output:
- `Spacer - 1-2 in Hex, L: 0p125 in`;
- `WCP Lightened Hex - 3-8 in, L: 1p75 in`;
- `Hex Shaft - 1-2 in Rounded, L: 1p5 in`;
- `3D Printed HTD5M Pulley - 18T, Bore: 1-2 in Hex`.

These are *likely* one in-house configurable family: "p" for the decimal point and "1-2" for 1/2. No API call was spent.

## Caveats

- **Cameras in the CAD (resolved; rule added):** the first derive counted 3 cameras. They were the aluminium camera *shields* on the three camera mounts (`Rear Camera Shield`, `Side Camera Shield` ×2), which are now treated as mounts.
  - The CAD has no camera bodies.
  - The write-up gives four PhotonVision cameras, "1 on each side, 2 on back" (post 1). The rear mount *likely* holds two.
- **Team part with a vendor-style name (resolved from context):** `4" Brass Flywheel (1/2" Triangle Bore)`, ×2 in the turret. The same row appears in 469-2026 and 9470-2026, so it is *likely* a bought part modelled in the team's document. It is counted as team-made here.
- **Swerve modules without motors (noted):** `WCP Swerve X2` is a COTS assembly with no motors in the BOM. The name doesn't say "simplified", so the study raised no caveat. The motor count says so.
- **Team parts without material (noted):** 19 rows: the two bumper covers and 16 bumper foam parts (Part 10–25, no mass either), and the Pigeon mount.
- **Linked documents not readable (open):** all six subsystem documents. BOM and shots are complete; the feature trees aren't.
- **Fasteners not modelled (noted):** only 18 screws, nuts and washers in total. Hardware share isn't comparable with 9470 or 6800.

## Dimensions seen

- Frame: 27 in square (post 1).
- Serializer: about 15 fuel/s single stream; full width would give about 23 (prototype, post 1).
- Launcher: 2 in main roller, 1.25 in hood roller, two 4 in brass flywheels.
- Hopper slot reinforcement: 0.090 in polycarbonate (post 1).
- Tube plugs: 95A TPU, 100% infill, 4 walls (post 6).
- Mass without battery and bumpers: 111.4 lb.

## Reference shots

- Framed on the chassis: `robot-iso` (corrugated walls, turret ring gear, launcher, bumpers), `robot-right` (intake arms over the bumper, hopper slots, serializer bucket standoffs), `robot-top`, `robot-front`.
- Zoom to fit: `main-*`.
- Isolated:
  - `dpc-assembly-*`: rotor, plywood bucket, corrugated up-feed tube;
  - `turret-assembly-*`: base plate gear, launcher, hood;
  - `intake-assembly-*`: independent arms, rollers, kicker bar;
  - `hopper-assembly-*`: sliding corrugated hopper;
  - `superstructure-assembly-*`: tube frame, turret mount plate, camera mounts;
  - `chassis-assembly-*`: frame, armour, Swerve X2, bumpers.
