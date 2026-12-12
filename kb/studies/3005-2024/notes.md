<!-- kb: {"key": "3005-2024",
 "subsystems": {"1: Drivetrain": ["swerve", "electronics"], "2: Intake": ["intake-ground", "indexer"],
                "3: Launcher": ["shooter"], "4: Pivot": ["arm-pivot"], "5: Diverter": ["end-effector"],
                "9: Bumpers": ["bumper"], "7: Telescoping Climber": ["climber", "telescope"]},
 "instances": {"1: Drivetrain": "as-built", "2: Intake": "as-built", "3: Launcher": "as-built", "4: Pivot": "as-built",
               "5: Diverter": "as-built", "9: Bumpers": "as-built", "7: Telescoping Climber": "unknown"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square swerve frame of holed 2x1 tube with blue corner gussets; electronics stacked on a raised plate over a clear under-bumper intake tunnel",
  "params": {"frame": "holed tube, square", "modules": "REV MAXSwerve 3 in", "motors": [{"model": "NEO Vortex", "role": "drive"}, {"model": "NEO 550", "role": "steer"}], "electronics": "REV PDH with 20 ATO breakers, SPARK Flex controllers, battery on edge at the rear"}},
 {"kind": "intake-ground", "summary": "full-width under-bumper roller intake feeding a polycarbonate tunnel through the bellypan (Crescendo notes)",
  "params": {"rollers": "full-width rollers on 1/2 in rounded hex, polypropylene side plates", "motors": [{"model": "NEO Vortex", "n": 2}], "drive": "GT2 3 mm belts and 20 DP gears", "bearings": "Thunderhex 1.125 in OD flanged"}},
 {"kind": "shooter", "summary": "pivoting launcher box: two side plates of thick pocket-free sheet, two pairs of flywheel wheels on split shafts, each pair belt-driven by its own motor",
  "params": {"structure": "eight polypropylene panels tied by 6061 holed-tube crossbars with 5052 cross gussets", "flywheels": "2 x 2 stacks of 3 in MAXSpline grip wheels", "motors": [{"model": "NEO Vortex", "n": 1}], "belts": "GT2 3 mm, 90T", "printed": "PLA hubs, anti-crush tube inserts, braces"}},
 {"kind": "arm-pivot", "summary": "launcher pivot driven by #25-style chain to large plate sprockets on both sides, from a gearbox low in a holed-tube tower frame",
  "params": {"drive": "NEO through 20 DP gears to #25 chain (115 links) and custom 5052 plate sprockets with polypropylene stiffeners", "frame": "holed tube rectangle with gusset feet"}},
 {"kind": "end-effector", "summary": "diverter: a roller bar at the launcher mouth on its own linkage rod (the 'SURGE' plate), to redirect notes for amp scoring",
  "params": {}},
 {"kind": "bumper", "summary": "red bumpers with large rounded corners and a front notch at the intake",
  "params": {}}
]} -->
# 3005 RoboChargers, 2024 Crescendo ("SURGE")

Re-studied in the browser on 2026-12-11 (study.json version 2) from a private copy of the public "3005 2024: FULL ROBOT" document (Spectrum's collection link), because the public view offers no BOM. The copy gave a 615-row structured BOM with Name and Material columns, 7 top-level instances and 18 screenshots; it was trashed afterwards. 3005's design mentor gave the High Fidelity Block CAD talk ingested from YouTube, so this robot shows that workflow's output.

## Overview

A square swerve robot with a full-width under-bumper intake that feeds a polycarbonate tunnel up to a pivoting box-style launcher, a diverter roller at the launcher mouth for amp shots, and a telescoping climber at the rear.

Top-level instances: 1 Drivetrain, 2 Intake, 3 Launcher, 4 Pivot, 5 Diverter, 7 Telescoping Climber, 9 Bumpers. The numbers are the team's subsystem codes, and the gaps (6, 8) suggest subsystems that were dropped or kept in other documents. All seven come from other documents (`linked`). Whether the climber was on the competition robot is not known from the CAD, so it is labelled "unknown".

## How it fits

- **An all-REV robot.** REV MAXSwerve 3 in modules (NEO Vortex drive, NEO 550 steer), SPARK Flex controllers, the REV PDH with 20 auto-resetting ATO breakers, Thunderhex and REV flanged hex bearings, REV 20 DP gears, an UltraPlanetary (3:1 cartridge) on the diverter and a REV servo on the climber. Belts are **GT2 3 mm** (70T to 200T), not HTD 5 mm.
- **Frame and electronics.** The frame is holed tube with blue corner gussets and modules in the corners. The electronics sit on a plate raised over the intake tunnel: a breaker panel along one side, the PDH, a NucBox mini PC with a TP-Link switch, and the battery standing on edge at the rear. The tunnel runs through the middle of the frame, so the bellypan is split around it.
- **Launcher.**
  - It is a box of eight **polypropylene** panels (3A01–3A08), tied by holed 6061-T6 crossbars with **5052** cross gussets.
  - Two stacks of 3 in MAXSpline grip wheels sit side by side on custom stage shafts. A NEO Vortex drives them through custom pulleys (3A14, 3A15, 3A20) and 90T GT2 belts.
  - PLA prints fill the gaps: wheel hubs, standoff spacers, cable covers, and 16 anti-crush inserts inside the tubes. They are blue in the CAD.
- **Pivot.**
  - The launcher pivots low at the rear on a dead shaft through a holed-tube tower.
  - The big side "sprockets" are **custom 5052 plate sprockets** (3A35) with polypropylene stiffeners (3A36). A NEO drives them through 20 DP gears and a 16T #25 hub sprocket on 115-link chains, which gives a high reduction without a separate gearbox stage.
  - A hard stop sits on the tower.
- **Diverter.** A roller bar on its own small plates, linked by a long rod with REV ball-joint rod ends back to the pivot, so it moves with the launcher angle. It is driven by a NEO 550 through an UltraPlanetary and GT2 belts.
- **Intake.** Full-width rollers sit in front of the bumper notch. The side plates are polypropylene, there are Nylon and Onyx printed blocks, and the brass parts are McMaster heat-set inserts. Two NEO Vortex motors drive it through 20 DP gears and GT2 belts.

## Made vs bought

From the BOM (`source` tags checked against the shots). 3005 gives every part it makes a code: subsystem digit, letter, two digits ("3A11: Side Crossbar"; assemblies "2-06: ..."). Vendor parts keep their vendor numbers, often in the Name (REV-21-xxxx, McMaster numbers). That makes the split unusually clean.

- **Bought (COTS):** 314 part rows, 1,297 pieces. These are the REV motion and electronics parts listed above, McMaster hardware and inserts, GT2 belts, ArduCam UC-844 cameras, a TP-Link LS1005G switch and a NucBox PC. The REV models carry REV's materials (hardened alloy steel hardware, aluminium, ABS housings).
- **Made by the team:** 270 part rows, 389 pieces. Nearly every one has a material:
  - **PLA, 138 pieces, the largest single material.** Anti-crush tube inserts, standoff spacers, wheel hubs, end plugs and caps, braces, cable covers. A few prints are Onyx (10) or Nylon (4), plus one glass-filled nylon winch drum on the climber.
  - **6061 aluminium, 68 pieces** (written both "Aluminum - 6061" and "6061-T6"): drivetrain plates (1A01–1A09), launcher crossbars, pivot plates, climber tubes (1.5x1.5, 1x1, 2x2) and the bumper brackets.
  - **5052 aluminium, 42 pieces.** Bent sheet: gussets, hard-stop braces and brackets, pivot sprockets, spacer mounts.
  - **7075 aluminium, 24 pieces:** custom shafts (feed jack shaft, winch and cluster shafts) and small machined drivetrain parts (2A16, 1A63, 1G03).
  - **Polypropylene, 23 pieces:** all the launcher panels, the sprocket stiffeners, the intake side plates and the radio plate.
  - **Polycarbonate, 12 pieces:** feed rollers (tubes), mounting strips and covers.
  - Birch bumper backing, silicone rubber pads, a neoprene pad.
- **Team parts with no material: 48 rows.** These are mostly electronics mounts and placeholders (1G04, 1D99, the "Reggy" regulator mount, the NUC mount, LED strips) and leftover "Part N" bodies.
- **Lesson:** 3005 assigns a material to essentially every machined, bent and printed part, and its CAD colour follows the material (blue = PLA prints). Their thin-wall structure is polypropylene, not aluminium.

## Dimensions seen

From the BOM: 1/2 in rounded hex shafts cut to 1.5, 2.5, 3 and 5 in (REV tapped stock); GT2 belts of 60T to 200T; 20 DP gears of 18T, 30T, 34T, 60T and 66T; #25 chain of 115 links per side; climber tubes of 2x2, 1.5x1.5 and 1x1 (telescoping). Proportions from the shots: the launcher is about the full frame width, and its side panels reach about 0.7 of the frame length when stowed.

## Reference shots

`main-iso`, `main-front`, `main-right`, `main-top`; isolated: `1-drivetrain-*`, `2-intake-*`, `3-launcher-*`, `4-pivot-*`, `5-diverter-*`, `7-telescoping-climber-*`, `9-bumpers-*`.
