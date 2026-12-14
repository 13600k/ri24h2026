<!-- kb: {"key": "1678-2025",
 "subsystems": {"1678-2025-B-0100 Drivetrain": ["swerve", "electronics", "bumper"], "1678-2025-B-0700 Elevator and Pivot": ["elevator", "wrist"],
                "1678-2025-B-1200 End Effector Rembrandts Style": ["end-effector"], "1678-2025-B-1400 Orbit Intake": ["intake-ground"],
                "1678-2025-B-1500 Orbit Indexer": ["indexer", "intake-funnel"], "1678-2025-B-0200 Algae Intake": ["intake-ground"],
                "1678-2025-B-1800 Poof Climber": ["climber"]},
 "instances": {"1678-2025-B-0700 Elevator and Pivot": "as-built", "1678-2025-B-0100 Drivetrain": "as-built", "1678-2025-B-1500 Orbit Indexer": "as-built",
               "1678-2025-B-1200 End Effector Rembrandts Style": "as-built", "1678-2025-B-0200 Algae Intake": "as-built",
               "1678-2025-B-1800 Poof Climber": "as-built", "1678-2025-B-1400 Orbit Intake": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "26 x 26 in square frame on WCP Swerve X2 modules (two Kraken X60 each), 5052 bent-sheet bellypan with the electronics, cone bumper mounts; a pocketed 7075 plate under the elevator doubles as its hard stop",
  "params": {"modules": "WCP Swerve X2 (configurable; X2t per the team)", "count": 4, "motors": [{"model": "Kraken X60", "n": 8}], "frame_in": [26, 26], "bellypan": "1/16 in pocketed 5052 (team site)", "electronics": "CTRE PDP 2.0, roboRIO 2.0, VRM, 2 REV MPM, Pigeon 2.0, CANivore"}},
 {"kind": "elevator", "summary": "two-stage continuous elevator rigged with Dyneema rope on a single aluminium-tube drum, driven by two Kraken X60s through a 12T:36T HTD stage (3:1), with the stages riding WCP inline clamping bearing blocks",
  "params": {"stages": 2, "rigging": "continuous, Dyneema rope (one rope set) wound on a riveted aluminium-tube drum", "motors": [{"model": "Kraken X60", "n": 2, "via": "12T WCP pulleys to a 36T Markforged-printed pulley, 3:1"}], "bearings": "8 WCP-0897 inline clamping bearing blocks (MR126 rollers)", "sheet": "5052 bent parts", "source": "CD release thread posts 9-12 and the BOM"}},
 {"kind": "wrist", "summary": "end-effector pivot on a dead-axle tube on the elevator carriage, driven by a Kraken X44 through 20 DP gear stages and a 165T HTD belt, with 41T/41T/40T gears turning two encoders for absolute position",
  "params": {"motors": [{"model": "Kraken X44", "n": 1}], "drive": "10t:48t and 18t:64t 20 DP, 165T HTD belt", "encoder": "41T and 40T spur gears (vernier pair)"}},
 {"kind": "end-effector", "summary": "'Rembrandts style' coral and algae end effector (credited to 4481 and 111): one Kraken X60 runs 2 in 60A compliant wheels that grip the coral and 3 in 40A stealth wheels for algae, on carbon-fibre and polypropylene plates",
  "params": {"motors": [{"model": "Kraken X60", "n": 1}], "wheels": "4 x 2 in REV 60A compliant, 2 x 3 in AndyMark 40A stealth", "plates": "carbon fibre epoxy and polypropylene", "earlier": "a WCP end effector in earlier revisions (CD post 15)"}},
 {"kind": "intake-ground", "summary": "'Orbit Intake' (after 1690): a full-width four-bar coral ground intake with a roller of compliant stars, deployed through #25 chain and gears by Kraken X60s, feeding a polycarbonate ramp",
  "params": {"motors": [{"model": "Kraken X60", "n": 2}], "rollers": "5 in compliant stars on 1/2 in hex, 1.125 in ThunderHex bearings", "drive": "#25 chain (68L) on 32T/18T sprockets, 60t 20 DP gears, 80T and 120T HTD belts", "structure": "four-bar arms, polycarbonate ramp, acetal parts"}},
 {"kind": "indexer", "summary": "'Orbit Indexer': funnel and ramp that turn the coral and centre it into the end effector, with six 3 in 35A compliant wheels on HTD belts from one Kraken X60",
  "params": {"motors": [{"model": "Kraken X60", "n": 1}], "wheels": "6 x 3 in AndyMark 35A compliant", "spacers": "20 configurable printed spacers"}},
 {"kind": "intake-ground", "summary": "separate algae intake: a pivoting frame with a full-width roller, two Kraken X44s through 20 DP gears and a 160T belt, that hands algae to the end effector",
  "params": {"motors": [{"model": "Kraken X44", "n": 2}], "drive": "8t:62t and 18t:68t 20 DP gears, 160T HTD belt"}},
 {"kind": "climber", "summary": "'Poof Climber' (after 254): deep-cage climber that catches one cage bar with two spinning 3 in flex wheels and a latch, then pulls it back and down; a Kraken X60 on a MAXPlanetary and a Kraken X44 drive it",
  "params": {"motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary"}, {"model": "Kraken X44", "n": 1, "role": "flex-wheel intake"}], "cage": "deep", "earlier": "a Rembrandts-style climber in earlier revisions (CD post 15; a 'Rembrandts Climber' document on the team's release page)"}},
 {"kind": "electronics", "summary": "CTRE PDP 2.0 (switched to it for an extra motor channel), roboRIO 2.0, VRM and two MPMs, Vivid Hosting VH-109 radio, CANdle, two Limelight 4s (one on the elevator, one on the climber)",
  "params": {"cameras": "2 Limelight 4", "pdh": "CTRE PDP 2.0", "radio": "Vivid Hosting VH-109"}}
]} -->
# 1678 Citrus Circuits, 2025 Reefscape ("SubLime")

Studied in the browser on 2026-12-13 through the team's enterprise view-only link (1678.onshape.com, `?aa=true`). This is a study.json version 3 sweep, with two `--only bom` fix-ups. The user sent it with three other Reefscape robots. 1678 is an exemplar; there is no owner to ask.

The sweep read:
- the top assembly `1678-2025-O-0000` and its 7 top-level subassemblies, each a versioned link to its own document;
- one level of the tree under each (604 instances);
- an 824-row structured BOM with Name, Material, Mass and Appearance;
- 22 screenshots, including drivetrain-framed `robot-*`.

Sources besides the CAD (no binder exists for 2025):
- the team's [2025 CAD, Code and Strategy Release](https://www.chiefdelphi.com/t/1678-citrus-circuits-2025-cad-code-and-strategy-release/502199) on CD, cited as "CD post N";
- the [2025 robot page](https://www.citruscircuits.org/2025-robot), cited as "team site".

## Overview

A square swerve robot with a tall two-stage elevator at the rear. The end effector pivots on the carriage, and three intakes feed it: a full-width coral ground intake at the front, an indexer that turns the coral, and a separate algae intake. The team scored coral on all four reef levels with the elevator and end effector, and climbed the deep cage (team site). The subsystem names credit the teams the designs came from:
- "Orbit Intake" and "Orbit Indexer" after 1690;
- "End Effector Rembrandts Style" after 4481 (and 111, CD post 15);
- "Poof Climber" after 254.

The team: "We did a lot of stealing this year" (CD post 15).

Top-level layout (`robot-iso`, `robot-top`, `robot-right`):
- **Drivetrain:** the frame, four Swerve X2 modules, the electronics on the bellypan, the battery, and one foam body for the bumpers.
- **Elevator and Pivot:** at the rear. The drum and its two motors sit low (`robot-right`), and the carriage carries the end effector's pivot, a Limelight and the robot signal light.
- **Orbit Intake:** front, deployed past the bumper in the CAD (`robot-iso`), with star-wheel rollers.
- **Orbit Indexer:** behind the intake, a funnel of compliant wheels on the bellypan.
- **End Effector Rembrandts Style:** above the indexer, on the pivot. In the CAD it is swung back over the robot (`robot-top`).
- **Algae Intake:** a frame across the rear-left with a long roller.
- **Poof Climber:** on the left side, with flex wheels and a Limelight.

## How it fits

- **Rope, not belt or chain.** The elevator is continuous, rigged with Dyneema rope on a drum cut from aluminium tube (CD posts 9-10). Two Kraken X60s drive it through WCP 12T pulleys and a 36T pulley printed on the Markforged, 3:1. The rope ties off to a short 3/8" standoff and a large washer riveted to the drum, as on the team's 2023 robot. One rope set lifts the stages, protected by the elevator support plate and a sponsor panel. It was replaced once during the season and re-tensioned now and then, as it stretched.
- **Bearing blocks.** Eight WCP inline clamping bearing blocks (WCP-0897, MR126 rollers) guide the stages. A pocketed 5/16" 7075 plate bolted to the drivetrain tubes under the elevator is the bottom hard stop (team site).
- **The pivot rides the carriage.** The end effector pivots on a dead-axle tube on the carriage (team site). A Kraken X44 drives it through two 20 DP stages (10t:48t, 18t:64t) and a 165T HTD belt.
  - Absolute position comes from a 41T/41T/40T gear set (`Spur gear (41 teeth)`, `Spur gear (40 teeth)`) turning two encoders, a vernier pair (CD post 20).
- **One motor in the end effector.** It runs 2" 60A compliant wheels that grip the coral and 3" 40A stealth wheels for algae, on carbon-fibre and polypropylene side plates.
- **Coral path:** the four-bar ground intake (star-wheel rollers, two Kraken X60s, #25 chain), then a polycarbonate ramp. The indexer's six 3" compliant wheels turn the coral and centre it, and two 2" compliant wheels in the end effector grip it (team site).
- **Algae** comes in through its own pivoting roller frame (two Kraken X44s), which feeds the algae side of the end effector (team site).
- **Deep cage.** The climber catches one cage bar between two spinning 3" flex wheels and a latch, then pulls the cage back and down to lift the robot (team site). A Kraken X60 on a REV MAXPlanetary does the pulling, and a Kraken X44 spins the wheels. A Limelight 4 rides on the climber.
- **Bent 5052 for anything bent:** "most bent sheet aluminum parts will be 5052" (CD post 14). The bellypan and drivetrain brackets (`1678-25-P-0102`, `0103`, `0113`, `0114`, `0120`, `0121`) are 5052, and the plates elsewhere are 6061 or 7075.
- **The battery is hard to get out:** "Every 1678 battery is a pain to take out" (CD post 18). It lies flat in the middle of the frame under the indexer (`robot-top`), with the intake and indexer above it.

## Made vs bought

From the BOM, re-derived after this robot's rule fixes. Counts are **pieces** (each row's quantity times its parents'), checked against the shots. All seven subassemblies are `linked`.

- **Bought (COTS): 506 part rows, 998 pieces.**
  - **By origin:** vendor part numbers 621 (WCP, REV, AndyMark, Thrifty), McMaster 24, generated 17 (HTD belts), other 336.
  - The "other" pieces are mostly vendor models without numbers:
    - the CTRE PDP 2.0, split into 145 bodies;
    - REV's MAXPlanetary parts, split into 22 and 35 bodies;
    - Kraken X60 motors modelled as assemblies;
    - the Swerve X2 internals.
  - **Fasteners are mostly left out.** There are 115 screws, almost all in the drivetrain, and 66 standoffs and spacers: 13% of part pieces, against 51% on 1987-2026.
- **Made by the team: 277 part rows, 451 pieces.**
  - **By process:**
    - router-cut plate, 99;
    - printed, 43;
    - bent sheet, 11;
    - machined, 1 (a brass part on the climber, *likely* a counterweight or latch pin);
    - unknown, 296: parts with no material.
  - **By material family:**
    - **6061 aluminium, 62:** elevator, intake and climber plates.
    - **5052 aluminium, 11:** bent sheet in the drivetrain and elevator.
    - **7075 aluminium, 10:** small plates and the elevator hard-stop plate.
    - **PLA, 22, plus 21 "3D Printed":** the indexer's 20 configurable spacers and 36T pulleys.
    - **Polycarbonate, 15:** the intake ramp and guards.
    - **Acetal, 9.**
    - **Polypropylene, 2** and **carbon fibre, 1:** end-effector plates.
    - **Foam, 1:** the bumper body.
- **Team parts with no material: 177 rows**, spread across every subsystem: elevator 40, intake 37, climber 34, indexer 22, end effector 21, algae intake 15, drivetrain 8. Most of them are generic "Part N" rows and printed-looking parts (*estimate*, from their dark grey appearance).
- **Naming:**
  - 175 team rows carry the code `1678-25-P-<subsystem><nn>` (parts), and assemblies are `1678-2025-B-<subsystem>00`. The subsystem digits match the assembly numbers: 07 elevator, 01 drivetrain, 12 end effector, 14 intake, 15 indexer, 02 algae intake, 18 climber.
  - Parts reused from older designs keep their old code (`1678-25-P-0613` and `0616` in the end effector, `09xx` in the climber), and one is a typo (`1578-25-P-1543`).
  - 77 rows are generic "Part N".
- **Appearance:** 6061 is light grey; 7075, printed parts and carbon fibre are dark grey; polycarbonate is translucent; the intake's compliant stars and wheels are green; the bumper is team green.
- **Mass (BOM):** 109.9 lb in all, but 459 rows have no mass, so this is a floor.
  - Battery: 13.1 lb.
  - Bumpers: 3.7 lb, one foam body only.
  - Everything else: **93.1 lb**.
  - By subsystem: drivetrain 28.5 kg (with battery and bumper body), elevator and pivot 7.4 kg, intake 6.2 kg, climber 2.5 kg, algae intake 2.4 kg, indexer 1.4 kg, end effector 1.4 kg.

## Feature scripts

Show code isn't readable:
- Six of the seven subsystem documents don't open through the enterprise link ("did not open", 2026-12-13).
- The drivetrain document opens, but a view-only link share's tab menu holds no Show code (only "Open in new browser tab" and "Applications"; checked on 5940-2025 the same day). Its six feature lists were read instead (`--only features`).
  - "Part Studio 1" is the frame: sketches, folders "tube side", "center rails", "belivipan" (bellypan), "Sheet metal bumper" and "bumpers", a **Tube Converter**, and Derived parts (one is the 120 A main breaker).
  - "Limelight Mount" starts from a Derived part and a mate connector. The WCP 1109 studios and "Limelight Mount - Part 4" are imported STEP files.

What the BOM shows of the team's tools:
- **A gear generator:** "Spur gear (41 teeth)" and "Spur gear (40 teeth)" carry the default name of the catalogued "Spur gear" custom feature.
- **A belt generator:** HTD belts named by tooth count ("165T HTD Belt", "80T 5M 15mm Wide Belt").
- **Configurable parts:** "Spacer (Configurable)", "Swerve X2 (Configurable)", "MAX Planetary Configurable".
- **A "Reference Cube" in every subsystem:** five of them, plus a "reference tube" (suppressed) in the climber. *Likely* how each subsystem document is placed in robot coordinates, as an Origin Cube does.

## Caveats

The sweep's caveats list, answered. 1678 isn't the user's team, so there is no owner to ask.

- **One model on many rows, PDP_2.0_NO BREAKERS (145), REV-21-2101 (22), REV-21-2104 (35) (resolved):** STEP models split into bodies: the PDP 2.0 and the MAXPlanetary's stages. Each counts as one part in the lessons. The first sweep printed the REV-21-2101 caveat twice (two gearboxes); caveats are now de-duplicated.
- **Cameras in the CAD, 2 Limelight 4 (resolved):** one on the elevator carriage and one on the climber, matching the team's "two Limelight 4 vision systems" (team site).
- **Motors (resolved, with one open):** the BOM holds 19 motors (15 Kraken X60, 4 X44):
  - drivetrain 8;
  - elevator 2 and pivot 1;
  - intake 2, indexer 1, end effector 1, algae intake 2;
  - climber 2.

  The team site says 18. Which one isn't counted there is open; the site may leave out the pivot motor. Either way it is under the PDP 2.0's channels, and the team says it switched to the PDP 2.0 for one more motor (CD release thread).
- **Team parts without material (noted):** 177 rows, listed by subsystem above.
- **Material spelled several ways (noted):** "6061-T6" and "Aluminum - 6061".
- **Printed parts without the plastic (noted):** 21 pieces say only "3D Printed", mostly configurable spacers. *Estimate:* PLA or Markforged Onyx, like the 36T elevator pulley.
- **Linked documents not readable (open):** Elevator and Pivot, Orbit Indexer, End Effector Rembrandts Style, Algae Intake, Poof Climber and Orbit Intake.
- **Show code not offered, 1678-2025-B-0100 Drivetrain (resolved, a link-share limit):** the six studios' feature lists were read instead; see Feature scripts.
- **Nested tree read short (resolved from the BOM):** the tree read of Drivetrain returned only its Reference Cube, but the BOM lists its 181 rows. The tree read missed it; the counts above use the BOM.
- **Suppressed "reference tube" in the climber (resolved):** a reference body, already left out of the BOM.
- **Old versions (resolved):** the earlier Rembrandts-style climber and WCP end effector (CD post 15) are not in this assembly. The team's release page links the old climber as a separate document.
- **Rules fixed with this robot (2026-12-13):**
  - The `1678-25-P-0701` numbering is a recognised pattern now; coverage went from 2% to 61%.
  - Connectors (RJ45, terminals), Limelight fan models, e-chains, vendor CAD files with numeric names ("139700_EP01", "141138_SW") and the VH-109 radio are bought now.
  - The BOM read no longer toggles a panel that was already open, and it clicks the visible "Expand all". On this enterprise page both had failed: the first sweep read only the top level.
  - Where Show code is hidden, the feature lists are still read, and the caveat is one per document.

## Dimensions seen

- Frame: 26" x 26" (team site); `robot-top` shows a square frame with rounded-corner bumpers about 4" deep (*estimate*).
- Elevator drive: 12T to 36T HTD 5 mm, 3:1; the drum is aluminium tube (CD post 10).
- Hard-stop plate: 5/16" pocketed 7075 (team site). Bellypan: 1/16" pocketed (team site).
- Wheels: 2" 60A and 3" 40A (end effector), 3" 35A (indexer), 3" 60A flex (climber), 5" compliant stars (intake).

## Reference shots

- Framed on the drivetrain: `robot-iso` (intake deployed, star rollers), `robot-top` (square frame, elevator at the rear, end effector swung back), `robot-right` (side view: four-bar intake, drum low in the elevator base), `robot-front`.
- Zoom to fit: `main-*` (the Limelights' field-of-view bodies dominate them).
- Isolated: `1678-2025-b-0700-elevator-and-pivot-*`, `1678-2025-b-1200-end-effector-rembrandts-style-*`, `1678-2025-b-1400-orbit-intake-*`, `1678-2025-b-1500-orbit-indexer-*`, `1678-2025-b-0200-algae-intake-*`, `1678-2025-b-1800-poof-climber-*`, `1678-2025-b-0100-drivetrain-*`.
