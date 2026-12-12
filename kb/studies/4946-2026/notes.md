<!-- kb: {"key": "4946-2026",
 "subsystems": {"Intake v3": ["intake-ground"], "GAv3": ["indexer"], "!V5.0 Assembly Main": ["turret", "shooter"],
                "Drivetrain": ["swerve", "indexer", "electronics"], "Upright Assembly": ["electronics"], "Bumpers": ["bumper"]},
 "mechanisms": [
 {"kind": "swerve", "summary": "4x SDS MK5n, Kraken X60 drive + Kraken X44 steer per module, under a lightened bellypan",
  "params": {"modules": "SDS MK5n", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer"}]}},
 {"kind": "indexer", "summary": "spinning hopper floor (rotor/spindexer): large pocketed disc on a 10\" bearing, Kraken X60 through two 20 DP spur stages and a 30T-to-140T HTD 15 mm belt",
  "params": {"motors": [{"model": "Kraken X60", "n": 1}], "bearing": "10\" ring bearing", "stages": ["26t:68t (20 DP)", "30t:68t (20 DP)", "30T:140T HTD 5 mm, 15 mm wide"], "ratio_estimate": "about 27.7:1 if all three stages are in series (estimate)"}},
 {"kind": "turret", "summary": "centre tower on a 14\" custom ring bearing, driven by a 12T roller pinion (11 steel pins), absolute angle from a 30:1 worm-geared CANcoder",
  "params": {"bearing": "14\" inner/outer ring", "pinion": "12T roller pinion, 0.55\" steel rods", "encoder": "CANcoder via 30:1 worm, diametric magnet"}},
 {"kind": "shooter", "summary": "flywheel in the turret tower: 3\" Stealth wheels (50A) on 1/2\" rounded hex, 2x Kraken X60 via 12t Falcon-spline pulleys and HTD 5 mm belts",
  "params": {"wheels": "3\" Stealth 50A", "motors": [{"model": "Kraken X60", "n": 2}, {"model": "Kraken X44", "n": 2}]}},
 {"kind": "intake-ground", "summary": "full-width over-bumper intake: 10x 2.25\" compliant wheels on two 28.125\" rounded-hex shafts, pivoting arm with side plates, Kraken X44s through 20 DP gears and HTD 5 mm belts",
  "params": {"wheels": "2.25\" compliant 35A x10", "shaft": "1/2\" rounded hex 28.125\"", "motors": [{"model": "Kraken X44", "n": 3}], "belts": ["40T", "80T", "140T", "100T"]}},
 {"kind": "indexer", "summary": "feeder 'GAv3' between hopper and tower: sushi rollers and 2\" Stealth wheels in a riveted sheet-metal gearbox, plus driven 'wings'",
  "params": {"rollers": "6x sushi roller 40A, 4x 2\" Stealth 35A, 2x 2.25\" compliant 50A", "motors": [{"model": "Kraken X44", "n": 2}]}},
 {"kind": "bumper", "summary": "D-shaped bumper that follows the round hopper at the back and a straight front behind the intake",
  "params": {}},
 {"kind": "electronics", "summary": "PDP 2.0 with 24x 40A ATO breakers, roboRIO 2, CANivore, Pigeon 2, Limelight 4 cameras (FOV frustums modelled), CANdle and radio up on the upright",
  "params": {"pdh": "PDP 2.0", "breakers": "24x 40A ATO", "cameras": "Limelight 4", "imu": "Pigeon 2.0"}}
]} -->
# 4946 The Alpha Dogs, 2026 ("Moto Moto")

Houston finalist. Re-studied in the browser on 2026-12-11 through the view-only link (study.json version 2): top assembly `Moto Moto`, 6 top-level subassemblies, a 518-row structured BOM with Name and Material columns, 16 screenshots. Every count below comes from the BOM; every dimension marked *estimate* is read off screenshots or inferred from shaft lengths.

## Overview

A round robot built around a ball hopper. The drivetrain carries a large spinning disc (the hopper floor), and a turreted shooter tower rises through its centre. Fuel comes in over the front bumper through a full-width roller intake, is stirred toward the centre by the rotor, pushed up by a feeder (`GAv3`), and fired from a flywheel in the turret.

Top-level layout (`main-top`, `main-front`, `main-right`):

- **Intake v3**, front: pivoting arm with wolf-logo side plates, two full-width compliant-wheel rollers and a drop bar.
- **GAv3**, centre-left: feeder with its own gearbox and a curved "wings" plate that guides balls toward the tower.
- **!V5.0 Assembly Main**, centre: turret plus shooter, a stepped cylindrical tower on a 14" ring bearing.
- **Drivetrain**: square swerve base, blue triangulated bellypan, rotor disc on a 10" bearing with a slip ring, electronics under and beside the disc.
- **Upright Assembly**: two vertical hole-pattern tubes with a gusseted top plate that ties the tower's top bearing back to the frame and carries the radio, CANdle and RSL.
- **Bumpers**: D-shaped.

## How it fits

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

From the BOM (`source` tags checked against the shots). Subassemblies: five of the six top-level instances come from other documents (`linked`); only Intake v3 lives in the robot document.

- **Bought (COTS):** 173 part rows, 444 pieces. Every motor (Kraken X60/X44), the SDS MK5n modules, all bearings (FR8ZZ-HexHD), WCP rounded-hex shafts, REV/WCP gears and HTD pulleys, AndyMark Stealth and compliant wheels, sushi rollers, CTRE electronics (Pigeon 2.0, CANivore), the PDP 2.0 and breakers, rivets and #10-32 hardware. The COTS models carry their vendors' materials (alloy steel hardware, 6061/7075/5052 aluminium, Viton belts).
- **Made by the team:** about 147 part rows and 265 pieces of real parts. The drivetrain also holds about 170 rows of fragments from a KiCad-exported circuit board (`new_MPM_silkscreen` ×157, resistor and LED footprints). They are one team-designed board, whose WAGO 2606/2601 connectors are COTS, so they are left out here.
  - Plates: intake inner/outer/motor plates, gearbox main/helper/drive plates, shooter side plates, hood plates, the turret's inner and outer races and the internal 120T rack, upright brackets and tubes. All are **Aluminum - 6061** (150 pieces).
  - Polycarbonate (18 pieces): intake side panels, the "Ring Floor" and "Ring Ceiling" of the feeder, the hopper walls on the bumpers, and the top poly of the upright.
  - Steel: the turret roller pinion's 11 steel pins ("Steel Rod .55 Inch", 400-series stainless) and two steel flywheels; a 300-series stainless worm pair.
  - PLA: the six printed "Hopper fins" on the upright.
  - Bumpers: the backing pieces are modelled as **Balsa**, standing in for plywood.
- **Team parts with no material: 64 pieces.** These are the feeder's curved shrouds and ramps (thin rolled sheet with rivet lines; *estimate*: polycarbonate or aluminium sheet), the turret's 300T spine gears and lower/upper sleeves, the intake "Drop Hard Stop" and "Intake bumper v2". So 4946 set materials on almost every machined plate and left them off the formed and printed-looking parts.
- **Naming:** no part-number scheme. Parts are named descriptively ("Intake outer plates") or left as "Part 25", and vendor numbers sit in the Part number column.

## Dimensions seen

- Turret ring bearing: 14" (named in the BOM). Rotor bearing: 10" (BOM).
- Intake shafts: 28.125" (BOM). Drop-bar shaft: 24.75" (BOM).
- Frame (binder p.3–4): a half-circle bellypan of 16.375" radius that tapers to a 30" straight edge at the intake; the hopper grows another 1.125" past it via plexiglass sheets on the bumpers. Robot height about 30".
- Swerve: SDS MK5n in the lowest of its three gear settings: the middle setting lacked acceleration and risked brownout (binder p.4). *Estimate:* modules at the four corners under the disc.
- Sources: CAD (BOM, shots) plus the team's binder from its Chief Delphi release thread (https://www.chiefdelphi.com/t/4946-the-alpha-dogs-2026-cad-and-documentation-release/521568).

## Reference shots

`main-iso`, `main-front`, `main-right`, `main-top`; isolated: `intake-v3-*`, `gav3-*`, `v5-0-assembly-main-*` (turret/shooter), `drivetrain-*`, `upright-assembly-*`, `bumpers-*`.
