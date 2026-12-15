<!-- kb: {"key": "4946-2026",
 "subsystems": {"Intake v3": ["intake-ground"], "GAv3": ["indexer"], "!V5.0 Assembly Main": ["turret", "shooter"],
                "Drivetrain": ["swerve", "indexer", "electronics"], "Upright Assembly": ["electronics"], "Bumpers": ["bumper"]},
 "mechanisms": [
 {"kind": "swerve", "summary": "4x SDS MK5n, Kraken X60 drive + Kraken X44 steer per module, under a lightened bellypan",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}]}},
 {"kind": "indexer", "summary": "dye rotor (the type named after the Dye Rotor paintball loader, as on 1987-2026; the binder's 'Hopper/Spindexer'): a large pocketed disc on a 10\" bearing turning inside a 35\" circular tray of printed walls, driven from the drivetrain by a Kraken X60 through two 20 DP spur stages and a 30T-to-140T HTD 15 mm belt",
  "params": {"type": "dye rotor", "motors": [{"model": "Kraken X60", "n": 1, "role": "rotor rotation"}], "bearing": "10\" ring bearing ('lazy susan' bearings, binder p.8)", "stages": ["26t:68t (20 DP)", "30t:68t (20 DP)", "30T:140T HTD 5 mm, 15 mm wide"], "ratio_estimate": "about 27.7:1 if all three stages are in series (estimate)", "hopper_diameter_in": 35, "turret_diameter_in": 11, "slots": "about 8", "source": "BOM and binder p.7-8"}},
 {"kind": "turret", "summary": "centre tower on a 14\" custom ring bearing, driven by a 12T roller pinion (11 steel pins), absolute angle from a 30:1 worm-geared CANcoder",
  "params": {"bearing": "14\" inner/outer ring", "pinion": "12T roller pinion, 0.55\" steel rods", "encoder": "CANcoder via 30:1 worm, diametric magnet"}},
 {"kind": "shooter", "summary": "flywheel in the turret tower: 3\" Stealth wheels (50A) on 1/2\" rounded hex, 2x Kraken X60 via 12t Falcon-spline pulleys and HTD 5 mm belts",
  "params": {"wheels": "3\" Stealth 50A", "motors": [{"model": "Kraken X60", "n": 2}, {"model": "Kraken X44", "n": 2}]}},
 {"kind": "intake-ground", "summary": "full-width over-bumper intake: 10x 2.25\" compliant wheels on two 28.125\" rounded-hex shafts, pivoting arm with side plates, Kraken X44s through 20 DP gears and HTD 5 mm belts",
  "params": {"wheels": "2.25\" compliant 35A x10", "shaft": "1/2\" rounded hex 28.125\"", "motors": [{"model": "Kraken X44", "n": 3}], "belts": ["40T", "80T", "140T", "100T"]}},
 {"kind": "indexer", "summary": "'GAv3', the dye rotor's spinner (likely): sushi rollers and 2\" Stealth wheels in a riveted sheet-metal gearbox, plus driven 'wings', that ride the rotor and send fuel up into the turret; its two motors take power and CAN through the slip ring",
  "params": {"type": "dye rotor spinner", "rollers": "6x sushi roller 40A, 4x 2\" Stealth 35A, 2x 2.25\" compliant 50A", "motors": [{"model": "Kraken X44", "n": 2, "role": "the two roller systems, run separately (binder p.7)"}], "wiring": "slip ring at the centre of rotation (post 13; 'Bearing mount Slip ring' in GAv3)"}},
 {"kind": "bumper", "summary": "D-shaped bumper that follows the round hopper at the back and a straight front behind the intake",
  "params": {}},
 {"kind": "electronics", "summary": "PDP 2.0 with 24x 40A ATO breakers, roboRIO 2, CANivore, Pigeon 2, Limelight 4 cameras (FOV frustums modelled), CANdle and radio up on the upright",
  "params": {"pdh": "PDP 2.0", "breakers": "24x 40A ATO", "cameras": "Limelight 4", "imu": "Pigeon 2.0"}}
]} -->
# 4946 The Alpha Dogs, 2026 ("Moto Moto")

Houston finalist. Re-studied in the browser on 2026-12-12 through the view-only link (study.json version 3, the one-sweep study).

The sweep read:
- the top assembly `Moto Moto` and its 6 top-level subassemblies, all inserted from other documents;
- one level of the tree under each (126 instances);
- a 518-row structured BOM with Name, Material, Mass and Appearance;
- 20 screenshots, including drivetrain-framed `robot-*`.

The view-only link opens none of the six subsystem documents, so no Part Studio or Show code was readable. Every count below comes from the BOM; every dimension marked *estimate* is read off screenshots or inferred from shaft lengths.

## Overview

A round robot built around a ball hopper. The hopper is a **dye rotor**, a mechanism type named after the Dye Rotor paintball loader; 1987-2026 built the same type. The drivetrain carries a large spinning disc (the hopper floor), and a turreted shooter tower rises through its centre. Fuel comes in over the front bumper through a full-width roller intake, is swept toward the centre by the rotor, pushed up by the rotor's spinner (`GAv3`), and fired from a flywheel in the turret.

Top-level layout (`main-top`, `main-front`, `main-right`):

- **Intake v3**, front: pivoting arm with wolf-logo side plates, two full-width compliant-wheel rollers and a drop bar.
- **GAv3**, centre-left: the dye rotor's spinner (*likely*), with its own gearbox and a curved "wings" plate that guides balls toward the tower.
- **!V5.0 Assembly Main**, centre: turret plus shooter, a stepped cylindrical tower on a 14" ring bearing.
- **Drivetrain**: square swerve base, blue triangulated bellypan, rotor disc on a 10" bearing with a slip ring, electronics under and beside the disc.
- **Upright Assembly**: two vertical hole-pattern tubes with a gusseted top plate that ties the tower's top bearing back to the frame and carries the radio, CANdle and RSL.
- **Bumpers**: D-shaped.

## How it fits

- **The dye rotor (binder p.7–8).**
  - **Origins:** the first prototype was based on 125's 2017 spindexer. The rotor carries fuel round a circular tray, and a spinner sends it up into the turret.
  - **Two motors on the spinner:** it started with one motor driving everything through bevel gears. Two motors, one per roller system, let each run at its own speed, stop, or reverse alone. Their wires run to the centre of rotation through a slip ring (post 13).
  - **The tray:** interlocking, modular printed walls, with printed shells over gears and pulleys where fuel used to jam. The rotor turns on "lazy susan" bearings, driven by a pulley system and gearbox in the drivetrain.
  - **Sizing:** the hopper is 35" across. Allowing 24" for four fuel widths (FUEL is 5.91", so four take 23.6": `rebuilt-2026-fuel`) leaves an 11" turret, so two fuel fit between the hopper wall and the turret wall.
  - **Throughput:** a fuel falls 6" in 0.2 s. A single-file omni-wheel feeder managed 5 per second; the rotor's roughly 8 slots refill in parallel, for a theoretical 40 per second with a full hopper.
- **One shaft standard everywhere.** Every driven shaft is WCP 1/2" rounded hex (13.75 mm OD), cut to per-use lengths listed in the BOM (1.694" to 28.125"). They run in FR8ZZ-HexHD flanged bearings (1.125" OD, 0.313" wide): 45 in the intake alone. Bearings sit in plate bores and are retained by flanges or WCP/TTB retention plates; the drop bar uses both.
- **Belts and gears are COTS.** HTD 5 mm belts are 9 mm wide for rollers and 15 mm wide for the rotor drive. Belt lengths are named in tooth counts (40T, 80T, 100T, 140T, 170T), so centre distances were solved for stock belts. Gears are 20 DP aluminium on 1/2" hex (22t to 72t); motor pinions are 12t SplineXS or Falcon-spline.
- **Big rotating joints use custom ring bearings.** The turret runs on a 14" two-piece ring bearing and the rotor on a 10" bearing. The turret is driven by a 12T roller pinion made of 11 steel pins (0.55" rods) between two plates; a roller pinion tolerates a printed or cut ring gear better than a spur.
- **Absolute turret angle without a ring encoder.** A 30:1 worm pair carries a diametric magnet over a CANcoder, so one encoder turn covers the turret's range.
- **Sheet metal is riveted, not bolted.** The GAv3 gearbox uses 40x 3/16" aluminium blind rivets with #10-32 BHCS only where something must come apart. Elsewhere fasteners are #10-32 BHCS (3/8" to 1-1/4") with nylon-insert locknuts.
- **Intake roller span = frame width.** The 28.125" roller shafts set the intake width, just inside the 30" straight front edge of the frame (binder). Compliant wheels are spaced evenly, 10 across, with the drive train of belts and gears outboard of the side plates (`intake-v3-iso`).
- **The modelled envelope is visible.** The ball volume is a transparent shell (the grey cylinder in `main-iso`), and the Limelight fields of view are drawn as transparent frustums (`drivetrain-iso`, `main-top`). Clearance and camera sightlines were checked in CAD rather than on the robot.
- **Electronics live in the gaps the rotor leaves.** The PDP 2.0 with its 24 breakers runs along one side under the disc (`main-top`, right), and the roboRIO 2, CANivore and Pigeon 2 sit on the bellypan. The radio, CANdle and RSL are on the upright, high and clear of balls.
- **Wire management across rotation.** A slip ring at the rotor bearing, and a "cable roller" on the upright for the turret.

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. All six subassemblies come from other documents (`linked`).

- **Bought (COTS): 155 part rows, 455 pieces.** By origin:
  - vendor part numbers, 349: SDS MK5n modules, Kraken X60/X44, FR8ZZ-HexHD bearings, WCP rounded-hex shafts, REV/WCP gears and HTD pulleys, AndyMark Stealth and compliant wheels, sushi rollers, CTRE electronics (Pigeon 2.0, CANivore), the PDP 2.0 and breakers;
  - McMaster, 20;
  - FeatureScript-generated belts, 15;
  - other, 71: Limelights, the battery, rivets and hardware without vendor numbers.

  The COTS models carry their vendors' materials (alloy steel hardware, 6061/7075/5052 aluminium, Viton belts). **Fasteners:** 84 screws, 42 blind rivets, 33 standoffs and spacers, 12 nuts. That is 23% of part pieces, the least of the three studied robots: the riveted GAv3 gearbox is the exception.
- **Made by the team: 162 part rows, 293 pieces** (with a printed Onyx 140T HTD pulley, counted as made since 2026-12-12), leaving out a KiCad-exported circuit board in the drivetrain. Its 173 rows are silkscreen, soldermask, pad and footprint bodies (`new_MPM_*`): one team-designed board, whose WAGO 2606/2601 connectors are COTS.
  - **By process:**
    - router-cut plate, 194 (with the bumper plywood);
    - printed, 16;
    - machined, 14;
    - cut tube, 5;
    - unknown, 64.

    Since 2026-12-12 a team mount named after the bought part it holds counts as made: "Limelight mount", "Battery Bracket", "Radio Shield", the bearing mounts, pulley mounts and turret plate spacers. Those 17 rows had been counted as bought.
  - **By material family:**
    - **6061 aluminium, 159:** intake inner/outer/motor plates, gearbox main/helper/drive plates, shooter side plates, hood plates, the turret's inner and outer races and internal 120T rack, upright brackets and tubes, the bellypan (6.4 lb) and the top pan (5.5 lb).
    - **Polycarbonate, 18:** intake side panels, the feeder's "Ring Floor" and "Ring Ceiling", the 9 lb D-shaped "Hopper Walls" on the bumpers, and the top poly of the upright.
    - **400-series stainless, 11:** the turret roller pinion's steel pins ("Steel Rod .55 Inch"). There is also a 300-series stainless worm and steel flywheels.
    - **PLA, 7:** the printed "Hopper fins" on the upright.
    - **Wood (Balsa), 11:** the bumper backing, modelled as Balsa in place of plywood.
  - **Spelling:** one name per material (no drift).
  - **Appearance:** 6061 keeps Onshape's light grey or Default; polycarbonate is translucent; PLA prints are dark grey. Colour doesn't carry meaning here.
- **Team parts with no material: 60 rows (75 pieces).** 13 of them are the reclassified mounts and their parts. The rest are the feeder's curved shrouds and ramps (thin rolled sheet with rivet lines; *estimate*: polycarbonate or aluminium sheet), the turret's 300T spine gears and lower/upper sleeves, the intake "Drop Hard Stop", "Intake bumper v2" and the drivetrain "Inner Wall" pieces.
- **Naming:** no part-number scheme. Parts are named descriptively ("Intake outer plates") or left as "Part N" (65 of 180 team rows, assemblies included), and vendor numbers sit in the Part number column.
- **Mass (BOM):** 150.7 lb in all, made up of:
  - the battery, 12.9 lb;
  - the Bumpers group, 21.6 lb, which also holds the 9 lb hopper walls and a 5.3 lb 6061 "Part 9";
  - everything else, 116.2 lb.

  By subsystem: drivetrain 36.1 kg, intake 10.0, bumpers 9.8, turret and shooter 5.6, feeder 4.2, upright 2.5. 65 rows have no mass.

## Feature scripts

Not readable. All six subassemblies are inserted from the team's subsystem documents, and the view-only link to the robot document does not open them ("Document failed to load for version", 2026-12-11). The robot document holds only the `Moto Moto` assembly, no Part Studios.

The BOM still shows generated parts: 15 belt rows carry a belt generator's naming. Several plates have no material, which suggests they came from features the team didn't finish setting properties on. To read the code, ask 4946 for view links to the subsystem documents.

## Caveats

The sweep's caveats list (study.json `caveats`), answered:

- **One model on many rows, Drivetrain › new_MPM_silkscreen (resolved from context):** the KiCad-exported circuit board above, 157 of its silkscreen bodies. It is left out of the team counts. Raised since 2026-12-12.
- **CAD errors (noted):** Intake v3, GAv3 and Drivetrain contain errors, and !V5.0 Assembly Main a mate error. It is a released document; this does not change what was built.
- **Circuit board fragments (resolved):** the drivetrain's `new_MPM` board, 173 layer bodies, is counted as one board, not as parts.
- **Cameras (noted):** 2 Limelight 4s in the drivetrain (one mirrored), with their field-of-view frustums modelled.
- **Heavy team part (noted):** "Hopper Walls", 9 lb of polycarbonate: the large D-shaped wall around the hopper (`robot-iso`), on the bumpers. Plausible for its size.
- **Team parts without material (noted):** 60 rows, listed above.
- **Linked documents not readable (open):** four documents: Intake v3, GAv3, !V5.0 Assembly Main, and the drivetrain document, which also holds Upright Assembly and Bumpers.
- **Nested instances (noted):** three suppressed inside subassemblies: GAv3 › "Bearing mount Slip ring", Upright Assembly › a second 14" bearing, and Bumpers › "Sheet Walls". Suppressed instances stay out of the BOM.

## Dimensions seen

- Turret ring bearing: 14" (named in the BOM). Rotor bearing: 10" (BOM).
- Intake shafts: 28.125" (BOM). Drop-bar shaft: 24.75" (BOM).
- Frame (binder p.3–4): a half-circle bellypan of 16.375" radius that tapers to a 30" straight edge at the intake; the hopper grows another 1.125" past it via plexiglass sheets on the bumpers. Robot height about 30".
- Swerve: SDS MK5n in the lowest of its three gear settings: the middle setting lacked acceleration and risked brownout (binder p.4). *Estimate:* modules at the four corners under the disc.
- Sources: CAD (BOM, shots) plus the team's binder from its Chief Delphi release thread (https://www.chiefdelphi.com/t/4946-the-alpha-dogs-2026-cad-and-documentation-release/521568).

## Reference shots

`robot-iso`, `robot-front`, `robot-right`, `robot-top` (framed on the drivetrain); `main-iso`, `main-front`, `main-right`, `main-top`; isolated: `intake-v3-*`, `gav3-*`, `v5-0-assembly-main-*` (turret/shooter), `drivetrain-*`, `upright-assembly-*`, `bumpers-*`.
