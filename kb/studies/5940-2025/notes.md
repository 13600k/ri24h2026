<!-- kb: {"key": "5940-2025",
 "subsystems": {"A-0100 Drivebase": ["swerve", "electronics", "bumper"], "A-0200 Elevator": ["elevator", "wrist"], "A-0300 Intake": ["intake-ground"],
                "A-0400 Indexer": ["indexer"], "A-0500 End Effector": ["end-effector"], "A-0600 Climber": ["climber"]},
 "instances": {"A-0100 Drivebase": "as-built", "A-0200 Elevator": "as-built", "A-0300 Intake": "as-built", "A-0400 Indexer": "as-built",
               "A-0500 End Effector": "as-built", "A-0600 Climber": "as-built", "A-0300 Intake › Coral": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "29.5 x 29.5 in frame of 2x1 1/16 in wall tube on WCP Swerve X2i modules, 'dropped' on 1x1 tubes to lower the centre of gravity, with the electronics mounted upside down under the bellypan behind bolt-on panels",
  "params": {"modules": "WCP Swerve X2i (simplified models), geared for 15 ft/s", "count": 4, "motors": [{"model": "Kraken X60", "n": 4, "role": "drive"}, {"model": "Kraken X44", "n": 4, "role": "steer (binder; the CAD shows X60s)"}], "frame": "2x1 1/16 in wall tube, 29.5 x 29.5 in", "electronics": "bottom-facing, 1/16 in polycarbonate access panels on 10-32 screws", "source": "binder p.4, CD post 14"}},
 {"kind": "elevator", "summary": "two-stage cascade elevator on SDS bearing blocks, two Kraken X60s at 7:1 to #25 chain (313 links), Dyneema cascade runs tensioned by WCP ratchet blocks, two 10 lb constant-force springs counterbalancing, a rolling chain tensioner; full height in 0.5 s",
  "params": {"stages": 2, "rigging": "cascade, #25 chain and Dyneema", "motors": [{"model": "Kraken X60", "n": 2, "via": "10t:70T 20 DP, 7:1"}], "bearings": "SDS elevator bearing blocks", "springs": "2 x 10 lb constant force", "tensioner": "rolling, spring-loaded", "time_to_top_s": 0.5, "source": "binder p.7-8"}},
 {"kind": "wrist", "summary": "end-effector pivot on the carriage: a cantilevered end effector on a 3.5 in ID X-contact bearing and a 1 in bushing, 52.08:1 with a #25 chain final stage (60T plate sprocket) and a sliding tensioner, CTRE magnetic encoder",
  "params": {"motors": [{"model": "Kraken X60", "n": 1, "note": "changed to an X44 for weight after the CAD (CD post 17)"}], "ratio": "52.08:1", "bearing": "TTB 4 in OD x 3.5 in ID X-contact", "encoder": "CTRE magnetic encoder"}},
 {"kind": "end-effector", "summary": "'horse' end effector, after Penn State's RI3D: one Kraken X60 drives a coral side (5.55:1) and an algae side (6.66:1), so it places coral and grabs algae in quick succession; printed gear-pulley combos save weight",
  "params": {"motors": [{"model": "Kraken X60", "n": 1}], "ratios": {"coral": "5.55:1", "algae": "6.66:1"}, "structure": "1x1 tube frame (Tube Converter) with coral and algae gussets", "source": "binder p.9"}},
 {"kind": "intake-ground", "summary": "full-width coral ground intake that takes coral at any angle: a free-pivoting front roller, silicone-wrapped printed TPU rollers and polycarbonate wedges; deployed by a gearbox through dual #25 chain at 65.33:1; a carbon-fibre L1 bar on a polycarbonate sector gear (Kraken X44) blocks the intake for L1 scoring",
  "params": {"motors": [{"model": "Kraken X60", "n": 2, "role": "rollers and deploy"}, {"model": "Kraken X44", "n": 1, "role": "L1 bar"}], "deploy": "dual #25 chain, 65.33:1", "rollers": "printed TPU wrapped in silicone tubing, a full row of flex wheels with no gaps", "source": "binder p.5, CD post 15"}},
 {"kind": "indexer", "summary": "indexer ('gut') that receives, turns and stores coral: front star wheels rotate it, an asymmetric roller layout cuts jams, 2 in flex wheels feed the end effector over a bent polycarbonate tray; a beam break ejects a second coral",
  "params": {"motors": [{"model": "Kraken X60", "n": 1}], "shafts": "all at 2:1", "wheels": "star wheels, 2 in flex wheels", "source": "binder p.6"}},
 {"kind": "climber", "summary": "6 lb deep-cage climber after the Rusthounds RI3D: a torsion spring flips it out of the frame, 'spear' and 'fly swatter' plates centre the cage, a 1 in round tube and a 1/8 in gusset bear on one cage tube, and a Kraken X60 on a 25:1 MAXPlanetary spools string to lift in 1.5 s",
  "params": {"motors": [{"model": "Kraken X60", "n": 1, "via": "REV MAXPlanetary 25:1, string spool"}], "cage": "deep", "mass_lb": 6, "deploy": "torsion spring", "lift_time_s": 1.5, "source": "binder p.10"}},
 {"kind": "electronics", "summary": "upside-down electronics under the bellypan; a 'Pi Motel' case with four Rock 5C computers on a custom PCB that distributes power over PCIe connectors, for four Arducam OV2311 cameras (two on the front swerve modules, two on the elevator); VH-109 radio",
  "params": {"cameras": "4 Arducam OV2311", "coprocessors": "4 Rock 5C in the 'Pi Motel'", "radio": "Vivid Hosting VH-109"}},
 {"kind": "bumper", "summary": "bumpers on wood backing with pool-noodle padding, laid out in their own Part Studio from a 'bumper zone' sketch and variables (#bumperSpacing = 3/16 in, #woodWidth = 0.74 in)",
  "params": {"backing": "wood, 0.74 in", "gap_in": 0.1875, "mass_lb": 16.9}}
]} -->
# 5940 BREAD, 2025 Reefscape ("Taiyaki")

Studied in the browser on 2026-12-13 through the team's view-only link (study.json version 3). A `--only features` fix-up followed, after the study learned to read feature lists where Show code is hidden. The user sent it with three other Reefscape robots, and on 2026-12-14 confirmed the bar above the elevator is its cable chain. 5940 is an exemplar, with no owner to ask.

The sweep read:
- the top assembly `A-0000-Taiyaki` and its 6 subsystem assemblies, each a versioned link to its own document;
- one level of the tree under each;
- a 556-row structured BOM with Name, Material, Mass and Appearance;
- the feature lists of all 25 Part Studios in the six subsystem documents, which all open through this link;
- 20 screenshots, including drivetrain-framed `robot-*`.

Sources besides the CAD:
- the team's [2025 CAD Release](https://www.chiefdelphi.com/t/team-5940-bread-2025-cad-release/501347), cited as "CD post N";
- its 10-page technical binder (a Google Drive PDF, now ingested), cited as "binder p.N";
- the [team page](https://www.team5940.org/2025).

## Overview

A square swerve robot with a two-stage cascade elevator in the middle and a pivoting end effector on its carriage. Coral comes off the floor at any angle through a full-width front intake, turns in the indexer ("gut"), and passes to a one-motor end effector ("horse") that holds coral and algae at once (binder p.3, p.9). A light deep-cage climber sits at the side. The team page lists a regional win and a Houston division final lost by one point.

Layout (`robot-top`, `main-right`, `main-iso`):
- **A-0100 Drivebase:**
  - the frame on "dropped" X2i modules;
  - the electronics upside down under the bellypan;
  - the Pi Motel;
  - two cameras on the front modules;
  - the bumpers.
- **A-0200 Elevator:** the cascade in the middle, carriage at the bottom (`main-right`), with the radio and two cameras near the top. The tall bar above it is the cable chain, modelled straight at full length (the user, 2026-12-14).
- **A-0300 Intake:** across the front, deployed in the CAD (`main-iso`): star wheels on the front roller, silicone-wrapped rollers behind.
- **A-0400 Indexer:** behind the intake, under the carriage.
- **A-0500 End Effector:** on the carriage pivot; two wheeled jaws, coral above and algae below (`a-0500-end-effector-iso`).
- **A-0600 Climber:** a vertical tube with a winch spool, at the side (`a-0600-climber-iso`).

## How it fits

- **Electronics upside down, since 2023.** Everything electrical faces down under the bellypan and is reached by flipping the robot and taking off 1/16" polycarbonate panels held by 10-32 screws, so the whole superstructure sits on top without blocking access. The panels' holes wore oval and broke after a few weeks (CD post 14).
- **"Dropped swerve":** 1x1 tubes lower the X2i modules relative to the frame, for less ground clearance and a lower centre of gravity (binder p.4).
- **Cascade on chain.** Two Kraken X60s at 7:1 (10t:70T) drive 313 links of #25 chain, and Dyneema runs carry the second stage. Both stages ride SDS bearing blocks.
  - Two 10 lb constant-force springs counterbalance the carriage to cut current draw.
  - A rolling spring tensioner keeps the chain from skipping under hard acceleration.
  - The elevator reaches full height in 0.5 s, and its momentum throws algae into the net (binder p.7, team page).
- **A cantilevered pivot.** The end effector hangs off one side of the carriage on a 3.5" ID X-contact bearing and a 1" bushing, at 52.08:1 with a #25 chain final stage and a sliding tensioner (binder p.8). The CAD drives it with a Kraken X60; the team later fitted an X44 for weight, and dropped a RealSense depth camera that had its own Pi on the carriage (CD post 17). The CAD shows neither the X44 nor the RealSense.
- **One motor, two game pieces.** The end effector's single Kraken X60 runs the coral side at 5.55:1 and the algae side at 6.66:1, through printed gear-pulley combos (binder p.9).
- **Pickup from any angle.** The intake's front roller is free to pivot, polycarbonate wedges centre the coral, and the rollers are printed TPU sleeved in silicone tubing.
  - A row of 2" flex wheels with gaps missed coral lying across the robot, because a coral's wall is thinner than the gaps; a solid row of wheels fixed it (CD post 15).
  - A gearbox deploys the intake through dual #25 chain at 65.33:1.
  - A carbon-fibre bar, swung by a Kraken X44 on a polycarbonate sector gear, blocks the intake for L1 scoring and hooks the front roller down (binder p.5).
- **The climber is light.** It weighs 6 lb. A torsion spring flips it out of the frame after the match starts. "Spear" and "fly swatter" plates centre the deep cage, and a 25:1 MAXPlanetary spools string to lift the robot in 1.5 s (binder p.10).
- **Layout-driven Part Studios.** Most studios start with `Derived 1`, pulling in a shared layout, then sketches named "layout", "Swerve outline", "Electronics layout", a "no no zones" folder and a "bumper zone" sketch. This is layout-first design, like 3005's block CAD, though without Show code the derive sources aren't readable.

## Made vs bought

From the BOM, re-derived after this robot's rule fixes. Counts are **pieces**, checked against the shots. All six subsystems are `linked`.

- **Bought (COTS): 240 part rows, 847 pieces.**
  - **By origin:** Onshape Standard Content fasteners 350, vendor part numbers 263, generated 26 (belts, chain), McMaster 2, vendor STEP 1, other 205.
  - The "other" pieces: the simplified X2i module bodies (whose Kraken X60s are modelled), SDS elevator blocks, rope pulleys, rivets, the cable chain, the constant-force springs and the VH-109 radio.
  - **Fasteners are modelled in full:** 349 screws, 47 rivets, 26 standoffs and spacers, 18 washers, 7 nuts: 35% of part pieces.
- **Made by the team: 278 part rows, 453 pieces.**
  - **By process:**
    - router-cut plate, 229;
    - printed, 142;
    - turned, 32 (`HEX-0.5-2.75`-style hex shafts);
    - bent sheet, 7;
    - cut tube, 2;
    - unknown, 40.
  - **By material family:**
    - **6061 aluminium, 198:** plates, gussets, tube and standoffs.
    - **ABS, 79, PLA, 39, TPU, 16:** prints, including the intake's TPU rollers and the `PLLY-HEX-20-5mm` pulleys.
    - **Polycarbonate, 36:** panels, the tray, wedges and the sector gear.
    - **Polypropylene, 14.**
    - **5052, 7:** bent sheet.
    - **7075, 5.**
    - **Wood, 5:** the bumper backing.
    - **Carbon fibre, 1:** the L1 bar.
    - **Silicone, 2.**
- **Team parts with no material: 25 rows**, mostly "Part N" and crush blocks.
- **Naming:**
  - 148 team rows carry `P-<subsystem><nn>` part codes (`P-0201` elevator, `P-1201` carriage), set in the Part number column by a "Parametric Part Numbers" feature in every studio. Assemblies are `A-<nn>00`.
  - Generated stock carries its size as the part number: `HEX-0.5-4.375` hex shafts, `HEXSPCR-…` hex spacers, `STNDF-…` standoffs, `PLLY-HEX-22-5mm` pulleys.
  - 12 rows are generic "Part N".
- **Appearance:** 6061 is mostly light grey, with some dark grey and light-orange accents; ABS prints dark grey; PLA orange or dark grey; polycarbonate translucent grey; bumper wood light orange; bumpers blue.
- **Mass (BOM):** 138.6 lb in all, with 88 rows that have no mass.
  - Battery: 12.9 lb.
  - Bumpers: 16.9 lb (wood backing 13.7 lb of it).
  - Everything else: **108.8 lb**, under the 115 lb limit. It includes the X60 pivot motor the team later swapped for an X44.
  - By subsystem: drivebase 31.8 kg (with battery and bumpers), elevator 12.6 kg, intake 10.0 kg, end effector 3.0 kg, indexer 2.9 kg, climber 2.6 kg (5.8 lb, against the binder's 6 lb).

## Feature scripts

Show code isn't offered: the six subsystem documents open through the link, but a view-only link share's tab menu holds only "Open in new browser tab" and "Applications" (checked 2026-12-13). The feature lists were read instead (25 studios). They name these FeatureScripts:
- **Parametric Part Numbers:** in every studio; writes the `P-xxxx` part numbers.
- **Chain Generator** (elevator main), **Robot belt** (indexer), **FRC belt calculator** (intake gearbox): chain and belts. Belt parts appear as "53T HTD Belt"-style rows.
- **Spur gear** (`Spur gear (? teeth)`, intake): the catalogued spur gear feature.
- **Tube Converter** (end effector, climber): 1x1 tube frames.
- **Custom Configurable HTD Pulley**, derived ("floating idler"), and printed `PLLY-HEX-…` pulleys.
- **Hole features driven by variables** (`Ø #holeDiameterV2 THRU`, counterbores from `#cBoreDiameter`).
- **Sheet metal** (`Finish sheet metal model`, "crossbar sheet metal"), **Composite part** and **Derived** at the top of most studios.

Which parts the chain generator, the spur gear and the robot belt made isn't tied by names: the three "custom feature not tied" caveats.

## Caveats

The sweep's caveats list, answered. 5940 isn't the user's team, so only the cable chain was asked.

- **Tall bar above the elevator (resolved, the user, 2026-12-14):** "that bar above 5940 is it's cable chain", modelled straight at full length. Not a part sticking out of the robot.
- **Game piece in the BOM, A-0300 Intake › Coral (resolved):** a "fake coral" reference model, labelled `excluded`.
- **Cameras in the CAD, 4 Arducam OV2311 (resolved from context):** two on the front swerve modules (binder p.4) and two on the elevator ("Back 2 Cams Assembly"), one per Rock 5C in the Pi Motel. The RealSense the team dropped is not in the CAD (CD post 17).
- **Floating instance, A-0500 End Effector (resolved):** it pivots on the carriage; the degree of freedom is the pivot.
- **Part Studio named as old, A-0600 Climber › "P-0699 1x3 crush block Copy 1" (resolved from context):** a copied crush-block studio in the climber document; nothing in the BOM comes from it under that name.
- **Motors (resolved, with a lag noted):** the BOM holds 17 (16 Kraken X60, 1 X44):
  - drivebase 8;
  - elevator 2 and pivot 1;
  - intake 2 plus the L1 bar's X44;
  - indexer 1, end effector 1, climber 1.

  The binder gives the swerve X60 drive and X44 steer, and the team moved the pivot to an X44 (CD post 17). The robot as run *likely* had 11 X60 and 6 X44.
- **Show code not offered (resolved, a link-share limit):** all six subsystem documents; the feature lists were read instead (rule added 2026-12-13).
- **Custom features not tied to parts (noted):** Chain Generator 1, Spur gear (? teeth), Robot belt 5. Without Show code they can't be mapped; the chain and belt rows show what they made.
- **Team parts without material (noted):** 25 rows.
- **Material spelled several ways (noted):** "Aluminum - 6061" and "6061-T6"; "3D Printed PLA" and "PLA".
- **Material in the name differs (likely a slip, open; caveat added 2026-12-14 with 9470-2026):** three generated standoffs named `PLA-STNDF-<length>-<ID>-<OD>` have Material "Aluminum - 6061". They are the only `PLA-STNDF` rows. The name says printed PLA and the material says aluminium; a printed standoff is *likely*, so the Material cell is probably a default left unchanged (open).
- **Rules fixed with this robot (2026-12-13):**
  - A "Simplified Swerve X2i" that still holds its motors no longer reports them missing.
  - `P-0101`/`A-0100` numbering is recognised (coverage 0% → 50%).
  - The OV2311 camera module is bought, which also cleared a false "duplicate subassembly" between the drivebase and the elevator.
  - Feature lists are read where Show code is hidden, and only default-named features ("Chain Generator 1") count as untied custom features there, not renamed sketches.

## Dimensions seen

- Frame: 29.5" x 29.5" frame perimeter dimensions, 2x1 1/16" wall tube (binder p.4).
- Elevator: 2 stages, 7:1, 313-link #25 chain, 2 x 10 lb constant-force springs, top in 0.5 s (binder p.7).
- Pivot: 52.08:1, 3.5" ID x 4" OD X-contact bearing (binder p.8).
- Intake deploy 65.33:1 (binder p.5). Climber 25:1, 6 lb, 1.5 s (binder p.10).
- Bumpers: 0.74" wood, 3/16" spacing to the frame (Bumpers studio variables).

## Reference shots

- Framed on the drivetrain: `robot-top` (square frame, elevator mid-left, end effector and climber), `robot-iso`, `robot-front`, `robot-right`.
- Zoom to fit: `main-iso`, `main-right` (side view, carriage low, pivot, cable chain bar above), `main-front`, `main-top`.
- Isolated: `a-0100-drivebase-*`, `a-0200-elevator-*`, `a-0300-intake-*`, `a-0400-indexer-*`, `a-0500-end-effector-*`, `a-0600-climber-*`.
