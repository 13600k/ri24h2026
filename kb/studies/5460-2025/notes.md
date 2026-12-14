<!-- kb: {"key": "5460-2025",
 "subsystems": {"5460-FRC25-101-A01": ["swerve", "electronics", "bumper"], "5460-FRC25-201-A01": ["elevator"], "5460-FRC25-304-A02": ["arm-pivot", "end-effector"],
                "5460-FRC25-402-A02": ["climber"]},
 "instances": {"5460-FRC25-101-A01": "as-built", "5460-FRC25-201-A01": "as-built", "5460-FRC25-304-A02": "as-built", "5460-FRC25-402-A02": "as-built",
               "5460-FRC25-304-A02 › CORAL": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square frame on four WCP Swerve X2St modules, with WCP bumper mounts on the modules; a laser-cut diamond-pocketed bellypan carries the battery, roboRIO 2, CANivore, Pigeon 2.0, Talon FXS, VRM and a Brainboxes switch",
  "params": {"modules": "WCP Swerve X2St (WCP-1601, FL and FR models used twice)", "count": 4, "bumper_mounts": "WCP Bumper Mounts", "source": "CD post 18"}},
 {"kind": "elevator", "summary": "two-stage continuous belt elevator on WCP inline bearing blocks, two Kraken X60s; the belts run parallel to the tubes so path length never changes and they need no take-up spring; a rear cross bar stops the stages racking; large triangular base plates rivet it to the chassis",
  "params": {"stages": 2, "rigging": "continuous, belt", "motors": [{"model": "Kraken X60", "n": 2}], "bearings": "WCP-0199 inline elevator bearing blocks", "bearing_spacing_in": "6 or more centre to centre", "counterbalance": "none (constant-force springs tried, removed)", "carriage_plus_arm_lb": "20+", "source": "CD posts 20, 30, 39"}},
 {"kind": "arm-pivot", "summary": "carbon-tube arm on a machined 50 mm aluminium shoulder shaft in three bearings (two by the big pulley, one at the shaft end), after 971's 2018 arm; a 650 mm 130T HTD belt from a 30T pulley, with two fixed idlers for wrap and no adjustable tensioner; laser-cut carriage plates fitted to the pivot tube by hand",
  "params": {"shaft": "machined from 2.5 in OD x 1.5 in ID round stock, 50 mm bearings", "belt": "650 mm (130T) HTD, 30T driver, two idlers", "encoder": "CANcoder in a team-made through-bore housing (CC-A01)", "source": "CD posts 7, 20, 27, 30"}},
 {"kind": "end-effector", "summary": "coral claw on the end of the arm that rotates: a BAG motor in a VersaPlanetary inside the carbon tube turns it, the hex output meets aluminium plates and prints; 3 in squish wheels on 15T and 24T HTD pulleys; SLS Nylon 12 parts join the laser-cut pulley to the arm",
  "params": {"rotation": "BAG motor, VersaPlanetary (CD: Lite; CAD: v2 two-stage 100:1) inside the carbon tube", "wheels": "TTB 3 in squish wheels (10)", "encoder": "CANcoder in a team-made housing", "source": "CD post 7"}},
 {"kind": "climber", "summary": "deep-cage winch climber: a Kraken X60 on a REV MAXPlanetary drives the winch cross shaft; on climb the shaft turns back one rotation, a printed latch on it releases a Dyneema loop around the climber foot, and a torsion-spring cage-centring arm springs out",
  "params": {"motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary"}], "cage": "deep", "deploy": "torsion spring, released by a printed latch on the winch shaft", "ratchet": "WCP ratchet plates", "source": "CD posts 30, 37"}},
 {"kind": "bumper", "summary": "1/2 in HDPE backer, pocketed to 1/8 in, some pockets ballasted with weight plates to lower the centre of gravity (about 30 lb in all); 7/8 in foam tile wrapped round the corners over a 1.5 in 135-degree trapezoid of softer foam",
  "params": {"backer": "1/2 in HDPE, pocketed", "padding": "7/8 in foam tile over softer foam", "mass_lb": 30, "source": "CD posts 30, 33, 35"}}
]} -->
# 5460 Strike Zone, 2025 Reefscape ("TITAN")

Studied in the browser on 2026-12-14 through the team's view-only link (study.json version 3), with a `--only robot` fix-up once the study could find a drivetrain named only by codes. The user sent it with three other Reefscape robots. 5460 is an exemplar, with no owner to ask.

The sweep read:
- the top assembly `5460-FRC25-000-A00` and its four subsystem assemblies, all in this one document;
- one level of the tree under each;
- a 1,727-row structured BOM with Name, Material, Mass and Appearance;
- 16 screenshots.

It read no Part Studios: they sit in tab folders ("Chassis - 1XX", "Elevator - 2XX", "EOAT - 3XX", "Intake - 4XX", "Random Sub-Assem", "CAD Imports"), and the model is a SolidWorks import (below).

Sources besides the CAD:
- the team's [2025 Reveal, CAD and Tech Binder Release](https://www.chiefdelphi.com/t/5460-strike-zone-2025-reveal-cad-and-tech-binder-release/493541), cited as "CD post N". Both pages of the thread were read; the KB holds page one.
- The technical binder is an image-only Google Doc, so it isn't ingested.

## Overview

A square swerve robot with a two-stage continuous elevator at the rear and a long carbon-tube arm on its carriage (`robot-top`, `main-iso`). The arm carries a coral claw that rotates on the arm's end, with squish wheels behind it at the shoulder (`5460-frc25-304-a02-iso`). There is no ground intake: "Yeeeahhhhh, no" (CD post 27). A deep-cage winch climber is at the front, shown deployed with its cage-centring arm up (`robot-right`, `5460-frc25-402-a02-iso`).

The thread credits it with 17.6 coral a match after its first event, first in Michigan (CD post 8). The team says it had its best record in team history and "made it back onto the FiMstein", the Michigan championship's final field (CD post 14).

Layout (`robot-top`):
- **101 Chassis:** four X2St modules at the corners, a diamond-pocketed bellypan, battery in the middle at the front, an orange signal light, bumpers with "5460" numbers.
- **201 Elevator:** at the rear, braced to the frame by large triangular plates. Two Limelight 4s ride on those base plates (`robot-right`).
- **304 EOAT (arm and claw):** the arm spans the robot sideways from the carriage. The claw sits past the frame on one side, the wheels on the other.
- **402 Climber:** across the front, with the winch gearbox, the U-shaped cage-centring arm and the roller bar.

## How it fits

- **Not native Onshape.** "We are not a native OnShape Team. We still use Solidworks and just Imported the model into OnShape to make the viewing easier" (CD post 18). That explains most of what the sweep found:
  - every COTS model is split into bodies, one BOM row each;
  - 1,697 of 1,703 part rows have no mass, and only the carbon-fibre tubes have a material;
  - mates aren't limited and the robot isn't fixed to the origin (CD posts 15, 16);
  - the Part Studios hold imported parts in tab folders.
- **Stiffness by bearings and bracing.** The team's advice (CD post 30):
  - buy bearing blocks (WCP/SDS); this robot uses WCP inline blocks (WCP-0199), split into 16 bodies each by the import;
  - keep at least 6" between bearings on each stage;
  - draw a force diagram and add members where it shows weakness. That added the cross bar on the back of the elevator, against the stages racking into a parallelogram.
- **Belts with no take-up.** Both the elevator belts and the arm belt are fixed-length:
  - The elevator belts run parallel to the tubes, so the path never changes length. They were tensioned once before week 1 and never touched (CD post 20).
  - The arm's path around the big pulley, the 30T pulley and two idlers is "a slight undersize" of a 650 mm (130T) belt. The idlers raise wrap on the 30T pulley so it doesn't skip (CD post 27).
- **The shoulder** is a 50 mm shaft turned from 2.5" OD x 1.5" ID round stock by a sponsor, after 971's 2018 arm (CD posts 7, 20). It runs in three bearings: two by the large pulley for the radial load of a fast arm, one at the shaft end to keep the joint parallel (CD post 30). SLS Nylon 12 parts join the laser-cut pulley to the arm.
- **The claw rotates** on a BAG motor and VersaPlanetary inside the carbon tube. A team-made through-bore encoder housing ("CC-A01", four in the robot) holds a CANcoder for closed-loop position (CD post 7).
- **Counterweight low, not springs.** Constant-force springs at the elevator base were meant to hold the first stage down so the carriage moved first. They were removed: there wasn't room for a long enough spring, and the robot was stabler than expected with a 20+ lb carriage and arm (CD post 39). Instead, ballast went into the bumpers (about 30 lb with weight plates) to stay stable at full height (CD post 30).
- **Fiber-laser sheet metal** gives hard 90° inside corners on the carriage plates' slots (CD post 30).

## Made vs bought

From the BOM, re-derived after this robot's rule fixes. Because the import splits every model into bodies, the row and piece counts overstate the parts. Runs of same-name sibling rows, collapsed to one model, give the second set of figures. All subsystems are in this document; none is linked.

- **Bought (COTS): 1,439 part rows, 2,728 pieces; 146 models, 554 pieces collapsed.**
  - **By origin:** vendor part numbers 1,713 pieces, McMaster 214, other 801.
  - The vendor parts are:
    - WCP: X2St modules (WCP-1601), inline bearing blocks (WCP-0199), gears, pulleys, sprockets, spacers (WCP-1508) and tube plugs;
    - REV MAXPlanetary;
    - TTB squish wheels and bushings;
    - VersaPlanetary;
    - CTRE CANcoders, Talon FXS, Pigeon 2.0 and CANivore.
  - **Big split models:**
    - Talon FXS and the Brainboxes switch, 221 rows each;
    - each X2St model, about 186 rows;
    - WCP-1484-001, 47 rows in each subsystem;
    - VRM, 38 rows;
    - VersaPlanetary with BAG, 36 rows.
  - **Hardware is modelled only in part:** 67 screws, 14 nuts and 2 standoffs, 3% of part pieces.
- **Made by the team: 264 part rows, 376 pieces; 145 models, 254 pieces collapsed.**
  - **By process:** unknown for all but 6 (the carbon-fibre tubes, "router-cut plate" by rule). The material column is empty on the import.
  - The CD thread names the processes: fiber-laser-cut sheet aluminium, SLS Nylon 12 prints, the CNC-turned shoulder, carbon tubes and HDPE bumper backers.
- **Team parts with no material: 258 rows**, all but the 6 carbon-fibre tubes.
- **Naming:** `5460-FRC25-<subsystem><nn>-<kind><nn>`. `101` is the chassis, `201` the elevator, `301`–`304` the EOAT, `401`–`402` the climber. `A` marks assemblies and `D` parts ("detail"). A few parts are reused from 2024: `5460-FRC24-502-D12`, WCP ratchet plates "…_2024 Robot". The custom CANcoder housing has its own code, `CC-A01` and `CC-D01`–`D05`. 65% of team rows follow the scheme.
- **Appearance:** blue and green anodize-style colours on plates and tubes (`robot-top`), black carbon tube and prints, a translucent black cover.
- **Mass:** not read. The import carries masses only on the 6 carbon-fibre tubes (0.3 lb). The thread gives 20+ lb for carriage and arm and about 30 lb for the ballasted bumpers.

## Feature scripts

None read. There is no Onshape feature tree to read: the Part Studios hold SolidWorks imports ("CAD Imports" tab), in tab folders the sweep doesn't open.

## Caveats

The sweep's caveats list, answered. 5460 isn't the user's team, and nothing here needed asking.

- **Masses missing (resolved, the import):** 1,697 of 1,703 part rows have no mass. The BOM mass (0.3 lb) is not the robot's.
- **One model on many rows (resolved, the import):** 15 models split into bodies (listed above). The counts are given both ways, and motors and cameras are counted per model.
- **Tab folders not opened (resolved, the import):** five folders hold the imported Part Studios and subassemblies. The BOM and shots cover them; there are no features to read.
- **Team parts without material (resolved, the import):** 258 rows.
- **Game piece in the BOM, 304-A02 › CORAL (resolved):** a coral in the claw, labelled `excluded`.
- **Hidden inside a subassembly, 101-A01 › 101-D20 (resolved from context):** a translucent black part (alpha 0.31), *likely* a cover hidden for viewing. It is one row of 376 team pieces.
- **Motors (resolved, partly from the write-up):** the BOM counts 3 Kraken X60 (elevator 2, climber 1) and 1 BAG (claw rotation). Not counted:
  - the swerve modules' 8 motors, which are bodies inside the X2St models;
  - whatever drives the arm pivot and the claw wheels: the CAD doesn't name it.
  - "WCP-0941" appears in pairs in the arm and the climber. It isn't on WCP's site; it is *likely* a motor or motor part, and isn't counted.
- **Cameras (resolved):** 2 Limelight 4 ("Limelight 4_NO FOV", the model without its field-of-view body) on the elevator base plates.
- **Rules fixed with this robot (2026-12-14):**
  - A drivetrain named only by codes, with modules only by SKU, is found by the battery, roboRIO and bumpers under it, so the `robot-*` shots work.
  - The `team-season-subsystem-kind` numbering is recognised (coverage 0.44 → 0.65).
  - A Brainboxes switch is bought. This moved 359-2026's "Brainbox" too.
  - Motors and cameras count once per split model. `WCP-0940` is a Kraken X60, "with BAG" a BAG motor, and "NO FOV" no longer hides a camera.
  - Caveats for tab folders not opened, and for masses missing on an import.

## Dimensions seen

- Arm belt: 650 mm (130T) HTD on a 30T pulley (CD post 27).
- Shoulder shaft: 50 mm bearings, turned from 2.5" OD x 1.5" ID stock (CD post 20).
- Elevator: two stages, at least 6" between bearings per stage (CD post 30).
- Bumpers: 1/2" HDPE pocketed to 1/8", 7/8" foam tile, 1.5" trapezoid corner block, about 30 lb (CD posts 30, 33, 35).
- Carriage plus arm: 20+ lb (CD post 39).

## Reference shots

- Framed on the drivetrain: `robot-top` (square frame, X2St corners, elevator at the rear, arm across, climber at the front), `robot-right` (side: climber foot out past the bumper, a Limelight 4 on the elevator's base plate), `robot-iso`, `robot-front`.
- Zoom to fit: `main-iso` (elevator up, arm raised, claw high), `main-right`, `main-front`, `main-top`.
- Isolated: `5460-frc25-101-a01-*` (chassis), `5460-frc25-201-a01-*` (elevator), `5460-frc25-304-a02-*` (arm and claw), `5460-frc25-402-a02-*` (climber).
