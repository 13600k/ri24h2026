<!-- kb: {"key": "3005-2025-block", "team": 3005, "year": 2025,
 "subsystems": {"BLOCK CAD - DRIVETRAIN": ["swerve"], "BLOCK CAD - BELLY PAN": ["electronics"], "BLOCK CAD - BUMPERS": ["bumper"],
                "BLOCK CAD - ELEVATOR TOWER": ["elevator"], "BLOCK CAD - ELEVATOR FIRST": ["elevator"], "BLOCK CAD - ELEVATOR SECOND": ["elevator"], "BLOCK CAD - ELEVATOR THIRD": ["elevator"],
                "BLOCK CAD - LATERATOR BASE": ["end-effector"], "BLOCK CAD - LATERATOR CARRIAGE": ["end-effector"], "BLOCK CAD - LATERATOR DRIVE": ["end-effector"],
                "BLOCK CAD - CORAL EJECTOR (DEPLOYED)": ["end-effector"], "BLOCK CAD - CORAL FLAP (STOWED)": ["end-effector"],
                "BLOCK CAD - ALGAE GRIPPER": ["end-effector"], "BLOCK CAD - ALGAE GRIPPER DRIVE": ["end-effector"],
                "BLOCK CAD - CORAL CHUTE": ["intake-funnel"], "BLOCK CAD - CORAL SERIALIZER V2": ["indexer"],
                "BLOCK CAD - CLIMBER": ["climber"], "BLOCK CAD - CLIMBER DRIVE": ["climber"],
                "BLOCK CAD - ELECTRONICS - CONTROL": ["electronics"], "BLOCK CAD - ELECTRONICS - ETHERNET": ["electronics"], "BLOCK CAD - ELECTRONICS - POWER": ["electronics"]},
 "instances": {"Coral": "excluded", "Algae": "excluded", "CLOSE REEF": "excluded", "FAR REEF": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "block CAD of a 28.4 in square frame on four REV 3 in MAXSwerve modules (placed by a 'Block CAD Insert' feature), a belly pan block and a 15 lb polyurethane bumper block",
  "params": {"modules": "REV 3 in MAXSwerve (4, Block CAD Insert)", "frame_in": 28.375, "bumper_block": "polyurethane material for a realistic mass (15 lb)"}},
 {"kind": "elevator", "summary": "block CAD of a three-stage continuous elevator: tower and three stage blocks on REV MAXLift end-mount bearing blocks (12, Block CAD Insert), with left and right chain-path blocks and drag-chain blocks; each stage is a limited slider in the block assembly (stage 1: 24 in)",
  "params": {"stages": 3, "rigging": "continuous chain (chain path blocks RH and LH)", "bearings": "REV MAXLift end-mount bearing blocks (12)", "stage1_travel_in": 24, "mates": "STAGE 1/2/3 MOTION sliders with limits"}},
 {"kind": "end-effector", "summary": "block CAD of the laterator (a carriage that slides the coral ejector side to side on a base, with its own drive and drag chain), the coral ejector and flap in deployed and stowed states, and an algae gripper with its drive",
  "params": {"lateral": "LATERATOR MOTION slider with limits", "states": "CORAL EJECTOR and CORAL FLAP each modelled DEPLOYED and STOWED"}},
 {"kind": "intake-funnel", "summary": "block CAD of a coral chute (polycarbonate) from the coral station, laid out from the 55-degree station sketches",
  "params": {"material": "polycarbonate (3.0 lb block)"}},
 {"kind": "indexer", "summary": "block CAD of a coral serializer that lines coral up below the chute; a V2 block replaced the first (both kept in the Part Studio, V2 in the assembly)",
  "params": {"versions": "CORAL SERIALIZER and CORAL SERIALIZER V2"}},
 {"kind": "climber", "summary": "block CAD of a deep-cage climber and its drive, checked against a climbed cage modelled from the manual",
  "params": {"field_check": "Cage (Climbed) part in the Part Studio"}},
 {"kind": "electronics", "summary": "wiring in the block CAD: 36 'Block CAD Wiring' features run 4, 8 and 10 mm wires between mate connectors on Block CAD Insert devices (roboRIO 2, PDH, main breaker, battery, VH-109 radio, RPM, switch, RSL, Arducams, SB50 connectors, NEO Vortex motors), in power, CAN, Ethernet and control folders",
  "params": {"wires": {"4 mm": 15, "8 mm": 16, "10 mm": 5}, "devices": "Block CAD Insert: NI roboRIO 2, REV PDH, main breaker, battery, VH-109 and OM5P radios, REV RPM, TP-Link LS1005G switch, RSL, 2 Arducam B0433, 2 Anderson SB50, 8 NEO Vortex", "folders": "ELECTRONICS - DEVICES, POWER SYSTEM, ETHERNET, CONTROL, CAN"}}
]} -->
# 3005 RoboChargers, 2025 Reefscape: Layout & Block CAD

Studied in the browser on 2026-12-14 from the public document "0: Layout & Block CAD (PUBLIC)" (study.json version 3). Two fix-ups followed:
- `--only code`, after the Onshape session was found to have lapsed mid-sweep (a signed-out view offers no Show code);
- a second `--only code`, after a parser fix (below).

The user sent it with the detailed robot, `3005-2025`, as one block CAD → detail workflow to read against Orion DeYoe's "High Fidelity Block CAD" talk ([pattern](../../curated/patterns/workflow-high-fidelity-block-cad.md)).

The sweep read:
- the one Part Studio, "LAYOUT & BLOCK CAD": its Show code (665 features) and feature list;
- the "Block CAD Assembly" and its 29-row BOM;
- 50 screenshots.

By hand, in the view-only browser:
- the assembly's mate list;
- one slider's dialog, for its limits;
- the named positions panel;
- the layout sketches' geometry, from Show code.

Sources besides the CAD:
- the team's [2025 CAD release thread](https://www.chiefdelphi.com/t/3005-robochargers-cad-release-2025/504887), cited as "CD post N";
- the talk, cited by timestamp in the pattern.

## Overview

A whole robot in one Part Studio of 38 solid, colour-coded parts named `BLOCK CAD - <SUBSYSTEM>`, in ALL CAPS as the talk recommends (`main-iso`):
- a square drivetrain on four MAXSwerve modules, with a belly pan and red bumpers;
- a three-stage continuous chain elevator (browns and tans);
- a "laterator" carriage (purple) that slides the coral ejector side to side;
- a green algae gripper;
- a coral chute and serializer (teal);
- a grey climber;
- the electronics, with **the wires themselves** in magenta (power) and green (CAN) running up the elevator through drag chains (`main-iso`, `robot-right`).

The robot built on it is "Relay" (CD post 1).

## How it fits

The checklist from the talk, item by item (followed, departed from, not visible):

- **Layout sketches first, in vehicle coordinates: followed.**
  - The feature tree opens with a SKETCHES folder (30 features): "EXTENSION LIMITS, SIDE" and "TOP", then "DRIVETRAIN & BUMPERS, SIDE" and "TOP".
  - Then the field, drawn from both approach directions: "CORAL STATION, FORWARD/BACKWARD", "REEF, FORWARD/BACKWARD/TOP", "PROCESSOR, FORWARD/BACKWARD", "NET", and "CAGE, DEEP (ANGLED)", "DEEP (VERTICAL)" and "SHALLOW". This is the talk's concept-template step.
  - Then one layout sketch per mechanism ("Mechanical, Elevator, Side", "Mechanical, Laterator", "Coral Layout", "Algae Layout", "Funnel Layout"…).
  - The limits sketch's geometry puts the floor at y = 0 and the frame sides at x = ±14.19 in (a 28.375 in frame). The extension limits sit at ±32.19 in (frame + 18 in, R105) and the height limit at 42 in (R104): the origin is on the floor at the robot's centre.
- **Block CAD in the same Part Studio, grouped by subsystem: followed.** After SKETCHES come 23 folders, one per subsystem or field element:
  - DRIVETRAIN, BUMPERS, REEF, CORAL & GUIDES, ELEVATOR (85 features);
  - LATERATOR, ALGAE GRIPPER (+ DRIVE), LATERATOR DRIVE, ALGAE, CORAL EJECTOR, CORAL SERIALIZER (+ V2), CORAL CHUTE;
  - CAGE, CLIMBER (+ DRIVE), DRAG CHAIN;
  - ELECTRONICS - DEVICES / POWER SYSTEM / ETHERNET / CONTROL / CAN.
- **One lump part per subsystem, ALL CAPS, colour coded: followed.** Moving groups are separate parts (ELEVATOR TOWER, FIRST, SECOND, THIRD; LATERATOR BASE, CARRIAGE).
- **Every subsystem, bumpers, battery and PDH as blocks: followed.** `BLOCK CAD - BATTERY` is a block in the studio (the talk's 2024 lesson was a forgotten battery). The Block CAD Assembly doesn't insert it, but the detailed robot derives it into its drivetrain. The PDH, main breaker, roboRIO and radio come in as Block CAD Insert devices, most of them merged into the ELECTRONICS blocks.
- **COTS at real size: followed, by a custom feature.** "Block CAD Insert" (39 calls, from its own document) places catalogued blocks by type:
  - 4 REV 3 in MAXSwerve modules, 8 NEO Vortex, 12 REV MAXLift end-mount bearing blocks;
  - a MAXPlanetary and an UltraPlanetary;
  - roboRIO 2, PDH, main breaker, battery, VH-109 and OM5P radios, REV RPM, TP-Link switch, RSL;
  - 2 Arducam B0433 and 2 Anderson SB50.

  The feature also offers FTC parts (Control Hub, servo horns).
- **Mate limits in the block assembly: followed.** The assembly has 16 mates. The sliders "STAGE 1 MOTION", "STAGE 2 MOTION", "STAGE 3 MOTION" and "LATERATOR MOTION" and three revolutes all show the limits icon. STAGE 1 MOTION's dialog gives limits of −24.25 in to −0.25 in (24 in of travel).
- **Named positions or configurations: departed from.** The named positions panel is empty, and there are no configurations. Discrete states are separate parts instead: "CORAL EJECTOR (DEPLOYED)" and "(STOWED)", "CORAL FLAP (DEPLOYED)" and "(STOWED)", "Cage (Climbed)".
- **Field check: followed, in the same assembly.** There is no separate field assembly. The block assembly holds instance folders "CLOSE REEF (4)" and "FAR REEF (1)". The Part Studio models the reef, coral, algae and a climbed cage from the layout sketches.
- **Wiring in the block CAD: new since the talk.** 36 "Block CAD Wiring" features (from their own document; named "#title - #length", so each reports its length) sweep wires between mate connectors:
  - 4 mm: 15 wires, *likely* CAN and signal;
  - 8 mm: 16, power;
  - 10 mm: 5, battery and main feed.

  They run through intermediate mate connectors with entry and exit tangents. Most of the 97 mate connectors in the studio are wire endpoints. This is the workflow of the 2025 talk "You Should CAD Your Wires" (CD post 6: "a first look at several custom Onshape features developed by RoboChargers members").
- **Extrude end conditions:** 118 blind, 40 up to face, 13 up to vertex, 8 through all, 2 up to next. Blind is expected in block CAD, whose depths come from the layout. The talk's up-to-face rule is for the detail stage (see the robot).

## Block CAD to detail

How the robot document, `3005-2025`, builds on these blocks (details in that study's section of the same name):
- **Derived, not referenced.** 23 of the robot's 43 Part Studios start with a Derived feature from one Part Studio of 3005's own Block CAD.
  - That document is private (`4ddd2ba7…`); this public one is a published copy, so the derives in the public robot documents point at the original.
  - The derived parts carry these blocks' names (`BLOCK CAD - BATTERY`, `BLOCK CAD - ELECTRONICS - POWER`…).
- **Every subsystem derives:** frame, bumpers, the elevator tower, stages, gearbox and drag chains, laterator, ejector, serializer, chute, algae gripper, climber. Spacers, hard stops, moulds, jigs and imports don't.
- **Up to face, mostly.** In the block-derived studios most depth-setting extrudes end up to a face (the elevator tower 24 against 12 blind; the chute 11 against 1). Over the whole robot it is 282 up-to against 231 blind.
- **The wiring carries through.** The ELECTRONICS blocks, with the wires merged in, are derived into the robot's drivetrain as parts. The wire paths in the robot are these, unchanged, so wiring is done once, here.
- **Envelopes held.** The robot's top and iso views match the block's, subsystem by subsystem. The algae arch's solid block became a pocketed truss inside the same outline. The coral chute's top plate is the one visible difference: it appears to reach past the rear bumper in the robot's top view.
- **Motors as planned:** 8 NEO Vortex inserted here; 8 in the robot's mechanisms.

## Made vs bought

Not meaningful for a block model: every row is a block the team modelled. The BOM counts:
- 26 team rows and 4 rows the rules call COTS by name (the elevator chain RH and LH, and the drag-chain blocks);
- game pieces and the reef, labelled `excluded`.

Two blocks carry a material for a realistic mass, as the talk suggests for sim and rough PID: BUMPERS (polyurethane, 15 lb) and CORAL CHUTE (polycarbonate, 3.0 lb). The others have none.

## Feature scripts

From Show code (665 features):
- **Built-ins:** 206 sketches, 181 extrudes, 97 mate connectors, 30 construction planes, 16 mirrors, 15 points, 9 fillets, 7 transforms, 4 revolves.
- **Block CAD Insert** (39): COTS blocks by type, listed above.
- **Block CAD Wiring** (36, the `myFeature [eab966e]` library; its calls carry `"title" : "Block CAD Wiring"`): wires.
- **Advanced Variables** (`refVariables`, 3): variables from another document, beside the "Variables" Variable Studio tab.

## Caveats

The sweep's caveats list, answered. 3005 isn't the user's team; nothing needed asking.

- **Loose parts at top level, floating instances (resolved, by design):** a block assembly is parts, not subassemblies. The floating ones move on limited sliders and revolutes or are grouped.
- **CAD error on BLOCK CAD - DRIVETRAIN (noted):** "More than one part is fixed" (its badge). The error marker carries no other reason.
- **Game piece in the BOM (resolved):** Coral and Algae instances, and the reef folders, labelled `excluded`.
- **Heavy team part, BUMPERS 15 lb (resolved):** a block given a material for mass, not a part.
- **Masses missing, team parts without material (resolved, by design):** blocks.
- **Show code not offered (resolved):** the first sweep ran after the Onshape session had lapsed. A signed-out view of a public document offers no Show code, Properties or Applications. The fix-up read it signed in. The study now refuses to start signed out.
- **Custom features not tied to parts (resolved):**
  - Block CAD Insert sets a merge scope in 23 of its 39 calls, merging the device into a block. The other 16 stand alone: the `Arducam B0433` part, and *likely* `BLOCK CAD - BATTERY`;
  - Block CAD Wiring merges each wire into its scope, the ELECTRONICS blocks;
  - the wiring features' own names are templated ("#title - #length").
- **Rules fixed with this document (2026-12-14):**
  - **Show code calls nested after other feature blocks** (3005 wraps sketches in `if (true) { … }`) were missed: 70 of 665 features here, 219 in 3005-2024 and 94 in 469-2026. The parser now searches each call from its block's start.
  - `--only code` re-reads such studios.
  - The study checks the Onshape session first.

## Dimensions seen

- Frame: 28.375 in (limits sketch, ±14.19 in). Extension limit: frame + 18 in each side. Height limit line: 42 in.
- Elevator stage 1 travel: 24 in (STAGE 1 MOTION limits −24.25 to −0.25 in).
- Wires: 4, 8 and 10 mm diameters.

## Reference shots

- Zoom to fit: `main-iso` (the whole block robot, wires in magenta and green), `main-front`, `main-right`, `main-top`.
- Framed on the drivetrain: `robot-*` (`robot-right`: wires running down the elevator into the belly pan).
- The Part Studio: `tab-layout-block-cad-iso` and `-front` (with the climbed cage and the reef).
- Each block isolated: `block-cad-*-iso` and `-front`, with `context-block-cad-*` in place.
