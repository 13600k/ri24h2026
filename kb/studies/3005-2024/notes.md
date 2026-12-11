<!-- kb: {"key": "3005-2024",
 "subsystems": {"1: Drivetrain": ["swerve", "electronics"], "2: Intake": ["intake-ground", "indexer"],
                "3: Launcher": ["shooter"], "4: Pivot": ["arm-pivot"], "5: Diverter": ["end-effector"],
                "9: Bumpers": ["bumper"], "7: Telescoping Climber": ["climber", "telescope"]},
 "instances": {"1: Drivetrain": "as-built", "2: Intake": "as-built", "3: Launcher": "as-built", "4: Pivot": "as-built",
               "5: Diverter": "as-built", "9: Bumpers": "as-built", "7: Telescoping Climber": "unknown"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square swerve frame of holed 2x1 tube with blue corner gussets; electronics stacked on a raised plate over a clear under-bumper intake tunnel",
  "params": {"frame": "holed 2x1 tube, square", "electronics": "breaker panel, PDH, battery on edge at the rear"}},
 {"kind": "intake-ground", "summary": "full-width under-bumper roller intake feeding a polycarbonate tunnel through the bellypan (Crescendo notes)",
  "params": {"rollers": "full-width compliant rollers", "drive": "belt from a side-mounted motor"}},
 {"kind": "shooter", "summary": "pivoting launcher box: two side plates of thick pocket-free sheet, two pairs of flywheel wheels on split shafts, each pair belt-driven by its own motor",
  "params": {"structure": "two side plates tied by holed tube cross-members", "flywheels": "2 x 2 wheel stacks"}},
 {"kind": "arm-pivot", "summary": "launcher pivot driven by #25-style chain to large plate sprockets on both sides, from a gearbox low in a holed-tube tower frame",
  "params": {"drive": "chain to large sprockets each side", "frame": "holed tube rectangle with gusset feet"}},
 {"kind": "end-effector", "summary": "diverter: a roller bar at the launcher mouth on its own linkage rod (the 'SURGE' plate), to redirect notes for amp scoring",
  "params": {}},
 {"kind": "bumper", "summary": "red bumpers with large rounded corners and a front notch at the intake",
  "params": {}}
]} -->
# 3005 RoboChargers, 2024 Crescendo ("SURGE")

Studied in the browser on 2026-12-11 from the public "3005 2024: FULL ROBOT" assembly (Spectrum's collection link). Public documents offer no BOM table, so this study has 7 top-level instances and 18 screenshots and no BOM or variables. 3005's design mentor gave the High Fidelity Block CAD talk ingested from YouTube, so this robot shows that workflow's output.

## Overview

A square swerve robot with a full-width under-bumper intake that feeds a polycarbonate tunnel up to a pivoting box-style launcher, a diverter roller at the launcher mouth for amp shots, and a telescoping climber at the rear.

Top-level instances: 1 Drivetrain, 2 Intake, 3 Launcher, 4 Pivot, 5 Diverter, 7 Telescoping Climber, 9 Bumpers. The numbers are the team's subsystem codes, and the gaps (6, 8) suggest subsystems that were dropped or kept in other documents. Whether the climber was on the competition robot is not known from the CAD, so it is labelled "unknown".

## How it fits

- **Frame and electronics.** The frame is holed 2x1 tube with blue corner gussets and swerve modules in the corners. The electronics sit on a plate raised over the intake tunnel: a breaker panel along one side, the PDH, and the battery standing on edge at the rear. The tunnel runs through the middle of the frame, so the bellypan is split around it.
- **Launcher.**
  - Two large side plates are tied together by holed-tube cross-members with cross-shaped gussets.
  - Two flywheel wheel stacks sit side by side on split shafts. Each stack has its own motor, mounted outboard on the plate and belted to the wheels.
  - Bearings are pressed into the side plates.
- **Pivot.**
  - The launcher pivots low at the rear on a dead shaft through a holed-tube tower.
  - Large plate sprockets on both sides are driven by chain from a gearbox on a lower cross-member, which gives a high reduction without a separate gearbox stage.
  - A hard stop (the round bumper puck) sits on the tower.
- **Diverter.** A roller bar on its own small plates, linked by a long rod back to the pivot so that it moves with the launcher angle. It sits in front of the launcher mouth.
- **Intake.** Full-width rollers sit in front of the bumper notch. A side motor drives them by belt, and a smooth polycarbonate floor carries notes up into the launcher.

## Dimensions seen

None measured. There was no BOM and no variables. Proportions from the shots: the launcher is about the full frame width, and its side plates extend about 0.7 of the frame length when stowed.

## Reference shots

`main-iso`, `main-front`, `main-right`, `main-top`; isolated: `1-drivetrain-*`, `2-intake-*`, `3-launcher-*`, `4-pivot-*`, `5-diverter-*`, `7-telescoping-climber-*`, `9-bumpers-*`.
