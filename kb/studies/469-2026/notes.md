<!-- kb: {"key": "469-2026", "role": "team-reference",
 "subsystems": {"SHT0000": ["turret", "shooter"], "INT0000": ["intake-ground"],
                "469_2026A_DTN_0000": ["swerve", "electronics", "bumper"], "DTN4481": ["electronics"],
                "what": ["electronics"], "whit": ["electronics"]},
 "instances": {"SHT0000": "as-built", "INT0000": "as-built", "469_2026A_DTN_0000": "as-built", "DTN4481": "as-built",
               "what": "as-built", "whit": "as-built", "CLM0000": "excluded", "CLM1010": "excluded", "CLM5000": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "4x SDS MK5n on a 29 x 25 in (module to module) frame of holed 2x1 tube, lattice-pocketed bellypan, sized from masterVariables",
  "params": {"modules": "SDS MK5n", "count": 4, "chassis_in": [29, 25], "source": "masterVariables chassisWidth/chassisLength"}},
 {"kind": "turret", "summary": "turreted shooter on a round plate atop the superstructure, Kraken X44-driven",
  "params": {"motors": [{"model": "Kraken X44", "n": 5, "note": "whole SHT0000 group: turret, flywheel, hood, feed"}]}},
 {"kind": "shooter", "summary": "flywheel shooter: 4 in solid urethane wheels (45A) with a 4 in brass flywheel for inertia, 20 DP gears and HTD 5 mm belts",
  "params": {"wheels": "TTB 4 in solid urethane 45A x2", "flywheel": "4 in brass", "gears": "20 DP 18-32 T", "pulleys": "HTD 5 mm 15-36 T"}},
 {"kind": "intake-ground", "summary": "pivoting ground intake: 2x Kraken X60, pivot through #25 chain (12T to 42T) with a through-bore encoder, rollers through 20 DP gears",
  "params": {"motors": [{"model": "Kraken X60", "n": 2}], "pivot": "#25 chain 12T:42T", "encoder": "WCP through-bore"}},
 {"kind": "electronics", "summary": "PDP 2.0 with 24 breakers, roboRIO, CANivore, Pigeon 2 on the bellypan; Limelight 4 x2 and 3G on fixed mounts with modelled FOV frustums",
  "params": {"cameras": ["Limelight 4", "Limelight 4", "Limelight 3G"]}},
 {"kind": "bumper", "summary": "rectangular bumpers, ground clearance set as a master variable (1.75 in in V16)",
  "params": {"ground_clearance_in": 1.75}}
]} -->
# 469 Robotics Team 469, 2026 (CORNELIUS XXVI), team reference

**Role: team reference, not a best-practice exemplar.** Much of this CAD, including the camera mounts, was designed by the user (469), who says it is not necessarily the best example. Use it to see how 469 structures a robot document (top-down layout, master variables, naming) and what was actually built. For how to design a mechanism well, prefer the exemplar studies.

Studied in the browser on 2026-12-11 from version **"V16 post troy"** (Mar 30), read-only, not the live workspace. The workspace's Main branch has later edits that overlay newer shooter and intake versions (SHT4000_V2, SHT1100, INT_1000), so it is not as-built.

Captured: top assembly `469_2026A_0000` (9 top-level instances), a 521-row structured BOM (187 with part numbers), the `469_2026A_GEO` layout Part Studio, `masterVariables`, and 24 screenshots.

## Overview

A square swerve robot with a turreted flywheel shooter on top of a holed-tube superstructure, a funnel hopper feeding the turret, a pivoting ground intake (hidden in V16's display state), and three Limelights.

Top-level instances in V16 and how they relate to the real robot. The user confirmed these labels on 2026-12-11; the cameras are DTN4481, what and whit.

- **SHT0000:** turret, shooter, hopper funnel and the superstructure uprights. As-built.
- **469_2026A_DTN_0000:** drivetrain, electronics and bumpers. As-built.
- **INT0000:** ground intake, hidden in the V16 display but on the robot. As-built.
- **DTN4481, what, whit:** Limelight 4, Limelight 4 and Limelight 3G mounts. As-built.
- **CLM0000** (suppressed), **CLM1010**, **CLM5000:** climber attempts. **Excluded**: the user says the climber never worked and never went on the real robot. Whole-robot shots that show CLM1010 are labelled accordingly.

## How it fits

- **Top-down layout.** `469_2026A_GEO` is a layout-only Part Studio (0 parts) of sketches and planes:
  - "Game Manual Defined Variables";
  - locked "[DO NOT EDIT]" top and side chassis-plus-bumper sketches;
  - a "ball path" sketch;
  - shooter planning sketches on `SHT_TOP` and `SHT_SIDE` planes;
  - a "Camera Plane" and a "Fixed Position Limelight" sketch;
  - "Intake Side".

  Subsystems are built against these, which matches the frcdesign and 3005 top-down workflow.
- **Master variables drive the chassis.** `chassisWidth` 29 in and `chassisLength` 25 in (module to module), plus `chassisLoweringKit` 0 in, `bumperGroundClearance` 1.75 in, `bumperCutoutCenter` 0 in and `bumperCutoutWidth` 0 in.
- **Frame.** Holed 2x1/1x1 tube with tube plugs, and 2 in and 1 in #10 standoffs. The bellypan is pocketed in a diamond lattice. The electronics sit on it: PDP 2.0 with 24 ATO breakers along one side, roboRIO, CANivore and Pigeon 2.
- **Shooter.**
  - Two 4 in solid urethane wheels (TTB, 45A) plus a 4 in brass flywheel for stored energy.
  - Shafts are 1/2 in hex (WCP-0911/0914/0915) in 1.125 in OD flanged rounded-hex bearings, retained by snap rings and shaft-end screws.
  - Kraken X44s drive through 8 mm SplineXS hex adapters, 20 DP gears (18, 20, 32 T) and HTD 5 mm pulleys (15–36 T).
- **Intake.**
  - The pivot runs from a Kraken X60 through #25 chain (12T steel to 42T SplineXL sprocket), with a WCP through-bore encoder on the pivot.
  - The rollers run from a second X60 through 14T:48T 20 DP gears.
  - A bronze flanged bushing is used where a bearing would not fit.
- **Cameras.** Two Limelight 4s and a Limelight 3G sit on fixed mounts, with their fields of view modelled as transparent frustums for sightline checks. They are large in the whole-robot shots, so ignore them when judging proportions.

## Dimensions seen

- Chassis 29 × 25 in module to module (masterVariables). Bumper ground clearance 1.75 in (masterVariables, V16).
- Shooter wheels 4 in (BOM).

## Reference shots

`main-iso`, `main-front`, `main-right`, `main-top` (these include the excluded CLM1010 and the camera frustums); isolated: `sht0000-*`, `int0000-*`, `469-2026a-dtn-0000-*`, `dtn4481-*`, `what-*`, `whit-*`; layout: `tab-469-2026a-geo-*`. The `clm*` shots are excluded at ingest.
