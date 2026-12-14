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

Re-studied in the browser on 2026-12-12 (study.json version 3, the one-sweep study). The study used a private copy of the public "3005 2024: FULL ROBOT" document (Spectrum's collection link), because the public view offers no BOM; the copy was trashed afterwards.

The sweep read:
- the 615-row structured BOM with Name, Material, Mass and Appearance;
- the Show code of 28 Part Studios in the seven linked public subsystem documents;
- 22 screenshots, including drivetrain-framed `robot-*`.

3005's design mentor gave the High Fidelity Block CAD talk ingested from YouTube, so this robot shows that workflow's output.

## Overview

A square swerve robot with a full-width under-bumper intake that feeds a polycarbonate tunnel up to a pivoting box-style launcher, a diverter roller at the launcher mouth for amp shots, and a telescoping climber at the rear.

Top-level instances: 1 Drivetrain, 2 Intake, 3 Launcher, 4 Pivot, 5 Diverter, 7 Telescoping Climber, 9 Bumpers. The numbers are the team's subsystem codes, and the gaps (6, 8) suggest subsystems that were dropped or kept in other documents. All seven come from other documents (`linked`). Whether the climber was on the competition robot is not known from the CAD, so it is labelled "unknown".

## How it fits

- **An all-REV robot.** REV MAXSwerve 3 in modules (NEO Vortex drive, NEO 550 steer), SPARK Flex controllers, the REV PDH with 20 auto-resetting ATO breakers, Thunderhex and REV flanged hex bearings, REV 20 DP gears, an UltraPlanetary (3:1 cartridge) on the diverter and a REV servo on the climber. Belts are **GT2 3 mm** (70T to 200T), not HTD 5 mm.
- **Frame and electronics.** The frame is holed tube with blue corner gussets and modules in the corners. The electronics sit on a plate raised over the intake tunnel: a breaker panel along one side, the PDH, a NucBox mini PC with a TP-Link switch, and the battery standing on edge at the rear. The tunnel runs through the middle of the frame, so the bellypan is split around it. Sheet parts are **riveted**: 252 blind rivets, 155 of them in the pivot tower.
- **Launcher.**
  - It is a box of eight **polypropylene** panels (3A01–3A08), tied by holed 6061-T6 crossbars with **5052** cross gussets.
  - Two stacks of 3 in MAXSpline grip wheels sit side by side on custom stage shafts. A NEO Vortex drives them through custom pulleys (3A14, 3A15, 3A20) and 90T GT2 belts.
  - PLA prints fill the gaps: wheel hubs, standoff spacers, cable covers, and 16 anti-crush inserts inside the tubes. They are blue in the CAD.
- **Pivot.**
  - The launcher pivots low at the rear on a dead shaft through a holed-tube tower.
  - The big side "sprockets" are **custom 5052 plate sprockets** (3A35) with polypropylene stiffeners (3A36). A NEO drives them through 20 DP gears and a 16T #25 hub sprocket on 115-link chains, which gives a high reduction without a separate gearbox stage.
  - A hard stop sits on the tower.
- **Diverter.** A roller bar on its own small plates, linked by a long rod with REV ball-joint rod ends back to the pivot, so it moves with the launcher angle. It is driven by a NEO 550 through an UltraPlanetary and GT2 belts.
- **Drawings.** The robot document holds a drawing, "3A35: Pivot Sprocket Drawing 1", for the custom plate sprocket: the one part that needed a print for manufacturing.
- **Intake.** Full-width rollers sit in front of the bumper notch. The side plates are polypropylene, there are Nylon and Onyx printed blocks, and the brass parts are McMaster heat-set inserts. Two NEO Vortex motors drive it through 20 DP gears and GT2 belts.

## Made vs bought

From the BOM. Counts are **pieces** (each row's quantity times its parents'). The `source`, `process` and `origin` tags were checked against the shots. 3005 gives every part it makes a code: subsystem digit, letter, two digits ("3A11: Side Crossbar"; assemblies "2-06: ..."). Vendor parts keep their vendor numbers, often in the Name (REV-21-xxxx, McMaster numbers). That makes the split unusually clean.

- **Bought (COTS): 315 part rows, 1,385 pieces.** By origin:
  - vendor part numbers, 785: REV motion and electronics, GT2 belts and pulleys, the MAXSwerve modules;
  - Onshape Standard Content fasteners, 371;
  - McMaster, 73: inserts, rod ends, set screws;
  - FeatureScript-generated belts, 22 ("Robot belt");
  - other, 134: ArduCam UC-844 cameras, a TP-Link LS1005G switch, a NucBox PC, a Limelight 2.

  The REV models carry REV's materials (hardened alloy steel hardware, aluminium, ABS housings). **Fasteners are modelled in full**: 523 screws, 252 rivets, 110 nuts, 77 standoffs and spacers, 11 washers. That is 54% of all part pieces, the most of the three studied robots.
- **Made by the team: 269 part rows, 433 pieces.** Two rules changed these counts on 2026-12-12. The "OMAP Radio Mount (2337)", team 2337's public printed design, counts as made. The Robot Signal Light counts as bought. 108 rows carry a code, and 12 are left as "Part N".
  - **By process (guessed from material, name and stock):**
    - printed, 183;
    - router-cut plate, 127 (with the wooden bumper backing);
    - bent 5052 sheet, 38;
    - turned 7075 shafts, 11;
    - cut tube, 5;
    - unknown, 69 (mostly parts without a material).
  - **By material family:**
    - **PLA, 172 pieces, the largest:** anti-crush tube inserts, standoff spacers, wheel hubs, end plugs and caps, braces, cable covers. A few prints are Onyx (11), nylon (4) or glass-filled nylon (1, the climber winch drum).
    - **6061 aluminium, 68:** drivetrain plates (1A01–1A09), launcher crossbars, pivot plates, climber tubes (1.5x1.5, 1x1, 2x2) and the bumper brackets.
    - **5052 aluminium, 42:** gussets, hard-stop braces and brackets, pivot sprockets, spacer mounts.
    - **7075 aluminium, 27:** custom shafts (feed jack shaft, winch and cluster shafts) and small machined drivetrain parts.
    - **Polypropylene, 23:** all the launcher panels, the sprocket stiffeners, the intake side plates and the radio plate.
    - **Polycarbonate, 15:** feed rollers (tubes), mounting strips and covers.
    - Birch bumper backing (4), silicone (3) and neoprene (1) pads.
  - **Spelling drift:** 6061 is "Aluminum - 6061" and "6061-T6"; PLA is "PLA" and "3D Printed PLA"; 7075 is "7075 Aluminum" and "Aluminum - 7075". The bought Robot Signal Light's Material field says "RSL", a part name rather than a material.
  - **Appearance follows material:**
    - PLA prints are **blue** (162 of 172 pieces);
    - 6061, 5052 and polypropylene are dark grey (anodised or black);
    - parts with no material are mostly "Default" or blue.

    So colour tells a print from metal at a glance in their CAD.
- **Team parts with no material: 49 rows.** These are mostly electronics mounts and placeholders (1G04, 1D99, the "Reggy" regulator mount, the NUC mount, LED strips) and leftover "Part N" bodies.
- **Mass (BOM):** 105.7 lb counted, 47.9 kg: drivetrain 14.5 kg, launcher 9.0, pivot 6.9, climber 5.3, intake 5.2, bumpers 4.7, diverter 2.3. Without the battery (modelled at 15 lb) and the bumpers (10.4 lb), that is about 80 lb. 86 rows have no mass, so the real robot is heavier.
- **Lesson:** 3005 assigns a material to essentially every machined, bent and printed part, and its CAD colour follows the material. Their thin-wall structure is polypropylene, not aluminium.

## Feature scripts

From Show code in all 28 Part Studios of the seven linked subsystem documents, plus their feature and part lists. Not read: 4 of the 10 studios in 4: Pivot, and 2 of the 8 in 1: Drivetrain (over the per-document cap of 6).

- **Folders everywhere.** 3005 files almost every feature into a folder named after the part it makes ("Top & Bottom Panels (8)", "Shooter Stage 1 Pulley (14)"; 38 folders in 3A Launcher Structure). In the UI only the folders show, so the study takes feature names from Show code.
- **Custom FeatureScripts by number of features:**
  - **Surface Text, 86:** engraves each part's code on the part itself. 22 are renamed after the part they label ("3A09"), and the "SURGE" lettering on the diverter is one too.
  - **A shaft generator** (`myFeature [e8db1f4]`, 36, in 13 studios): it models the bought REV tapped hex shafts and names each with its REV number ("3A13: Shooter Shaft (REV-21-2817)"). Identified with the API in 3A.
  - **Line of Holes, 24:** hole patterns in the holed tube and plates (4A, 4B, 7A).
  - **Fillet All Edges, 23.**
  - **Tube Converter, 20:** 1A, 3A, 4A, 7A.
  - **Robot belt, 10:** GT2 belts in 2B, 4E and 5B; `myFeature [e7d914b]` makes the 3 mm belts in 3A.
  - **CNC reliefs:** Dogbone (9), Corner Overcut (2) and Laser Joint (4, tab-and-slot) on the router-cut intake and launcher plates.
  - **Lighten, 4.**
  - **Extrude Individual, 3:** in 4A it makes the tube blanks 4A01–4A08, which Tube Converter then turns into tube (API).
  - **Spur gear, 1:** 3A40 Pivot Gear (API).
  - **`myFeature [e8e543b]`, 15, in 5 studios:** touches small PLA prints (4A33, 4A34; API), so probably a print generator.
  - **Timing Belt Pulley, 8:** pulleys in 3A, not tied to parts by name ("Timing Belt Pulley 4–8").
  - **`myFeature [edbfe26]`, 1** (template "#gentype #teeth", in 4B): a gear or pulley generator by its name; not confirmed.
  - **refVariables:** variables only.
- **The exact map from two API calls** (evalFeatureScript, 2026-12-12; in total 60 part-feature ties):
  - 4A Superstructure: Extrude Individual → 4A01–4A08; Tube Converter → 4A01–4A10; Line of Holes and Fillet All Edges → 4A11–4A13, 4A17, 4A19, 4A20; Lighten → 4A19, 4A20, 4A30, 4A31; Surface Text → 4A32–4A34, 4A36.
  - 3A Launcher Structure: the shaft generator → 3A13, 3A28–3A30, 3A33; Spur gear → 3A40; the belt feature → the 65t, 90t and 100t 3 mm belts.

  Every other tie came from names; a library tied in one studio counts as known in the others.
- **Derived from a block CAD (traced 2026-12-14):** 9 studios (1A, 2A, 3A, 4A, 4B, 5A, 5C, 7A, 9A) start with a Derived feature from one private Part Studio (document `05587a7f…`), *likely* the 2024 Block CAD the talk describes. Three more studios derive from another private source (`d58686ed…`; 4C, 4E, 5A), and spacers and end plugs derive from their own document.
- **Re-read 2026-12-14:** a parser fix found calls it had missed (a call that follows other feature blocks inside its own; a Derived feature whose source sits on later lines). The counts above are from the re-read; the API ties are kept.
- **Lesson for our designs:** plates and tubes start as blanks (Extrude Individual), then Tube Converter, Line of Holes, Lighten and the CNC relief features finish them. Every part carries its code twice: in its name and engraved on it. Bought shafts are modelled by a generator that fills in the vendor number.

## Caveats

The sweep's caveats list (study.json `caveats`), answered:

- **One model on many rows, 1: Drivetrain › REV-11-1956 (resolved from context):** REV's Mini Power Module ("Mini Power Module (REV-11-1956)" in the PDH assembly) is imported as 100 one-body rows. It is one bought part: the COTS row count is 99 too high, and 100 of the 101 bought ABS pieces are its bodies. Raised since 2026-12-12.
- **CAD errors (noted):**
  - 4: Pivot contains a mate error;
  - 2: Intake contains an error;
  - 1: Drivetrain shows an error marker, and its tooltip gives no reason. Its only badges are "Other part(s) fastened to origin" and newer versions.

  The public document is like this; it does not change what was built.
- **Newer versions (noted):** six linked subsystems contain instances that have newer versions in their own documents (9: Bumpers is inserted from a version of its document, and that version is current). The FULL ROBOT assembly may lag the subsystem documents a little.
- **Cameras (open):** 6 in the CAD:
  - a Limelight 2 and 2 ArduCam UC-844 on the pivot (4D: LL & Camera Mount);
  - 1 ArduCam on the launcher (3B: Launcher Camera Mount);
  - 2 ArduCams on the climber.

  The pivot document also keeps "OLD - 4D: Camera Mount" and "OLD - 4G: LL Mount" Part Studios, so the camera layout changed during the season. Which ran at the last event is not known.
- **Part Studios named as old (noted):** "OLD - 4D: Camera Mount" and "OLD - 4G: LL Mount" in 4: Pivot.
- **Feature list incomplete (noted):** the climber document's LIMELIGHT3GCAD_STEP studio, a Limelight 3G imported as STEP whose 35 bodies repeat names. Its parts are not in the robot's BOM; the climber's BOM carries 2 ArduCams and a 7A30 Limelight 3G Mount.
- **Custom feature not tied (noted):** `myFeature [edbfe26]` in 4B Pivot Drive, one use; probably a gear or pulley generator (see Feature scripts). No API call was spent on a single use.
- **Custom feature not tied, 3A Timing Belt Pulley 4–8 (noted, found by the 2026-12-14 re-read):** pulley features beside the 3 mm belts; the pulleys are in the BOM by size. No API call.
- **Materials (noted):** 49 team rows have none. The spelling drift and the "RSL" Material cell are above.
- **Nested instances (noted):** one level under each subassembly (97 instances), nothing is hidden. The suppressed ones are:
  - in 2: Intake, a 2F01 plate, two screws and a "Part 3";
  - in 9: Bumpers, whole copies of DRIVETRAIN and PIVOT STRUCTURE and the frame plates 1A01 and 1A08. These are reference geometry for designing the bumpers in context, kept suppressed so they stay out of the BOM. That is a habit worth copying.
- **Climber (open):** labelled "unknown" in the header. Whether the telescoping climber ran at every event is not in the CAD.

## Dimensions seen

From the BOM: 1/2 in rounded hex shafts cut to 1.5, 2.5, 3 and 5 in (REV tapped stock); GT2 belts of 60T to 200T; 20 DP gears of 18T, 30T, 34T, 60T and 66T; #25 chain of 115 links per side; climber tubes of 2x2, 1.5x1.5 and 1x1 (telescoping). Proportions from the shots: the launcher is about the full frame width, and its side panels reach about 0.7 of the frame length when stowed.

## Reference shots

`robot-iso`, `robot-front`, `robot-right`, `robot-top` (framed on the drivetrain); `main-iso`, `main-front`, `main-right`, `main-top`; isolated: `1-drivetrain-*`, `2-intake-*`, `3-launcher-*`, `4-pivot-*`, `5-diverter-*`, `7-telescoping-climber-*`, `9-bumpers-*`.
