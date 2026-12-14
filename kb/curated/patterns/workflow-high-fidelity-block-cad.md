<!-- kb: {"kind": "workflow", "references": [{"robot": "3005-2025-block", "note": "the talk's team, a year on: layout and block CAD studied with its detailed robot"}, {"robot": "3005-2025", "note": "detail derived from the block CAD, traced studio by studio"}, {"robot": "3005-2024", "note": "talk author's team; CAD and block CAD linked from their Chief Delphi release"}, {"robot": "3005-2023"}, {"robot": "kyle-dumper", "note": "the user's pick for good block CAD practice"}]} -->
# High Fidelity Block CAD (FRC 3005 RoboChargers)

Source: Orion DeYoe (FRC 3005 mentor design lead, REV Robotics), "High Fidelity Block CAD", 2024 FIRST Mentor Conference, https://www.youtube.com/watch?v=GBdY-TMNkeI. Written by Claude from the talk's transcript and slides. The auto-captions say "2005" where the speaker says 3005.

## What it is

A layout-sketch → **block CAD** → detail CAD workflow. Block CAD is a simplified 3D model of the whole robot, built in the **same Part Studio as the layout sketches** and tied to them. Each subsystem, or each kinematically separate piece, is **one solid "lump" part**, colour-coded. The fidelity is high: belts, motors, gears and some shafts are modelled at their real positions, and plates at their real thickness. Centre-to-centre distances and powertrain layouts are settled here, not later ([04:07](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=247s)).

Subsystem documents never reference the layout sketches. Each one *derives* only its block-CAD parts, plus the neighbours it touches, and models the real parts on top of them ([05:57](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=357s)).

Why it is worth it:
- It solves the "how do we build it" problems early, such as tube versus plate-and-standoff construction, and powertrain packaging ([06:59](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=419s)).
- A clickable robot model exists early, for team buy-in, sim, rough PID from fake densities and wire planning ([08:49](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=529s)).
- The model is more stable than one constrained to sketches. Sketch IDs break when lines are deleted, and the block CAD acts as a translation layer ([11:03](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=663s)).
- Big structural changes, such as moving an arm pivot, propagate cleanly ([15:28](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=928s)).
- New CAD students can model detail parts without having to understand the geometry math ([13:33](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=813s)).

## Steps

1. **Concept documents.** Each robot concept gets its own document, made from a template that already has the side-view field elements, drawn from both approach directions ([19:06](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1146s)).
2. **Layout sketches.** Put them first in the feature tree. Use several sketches as layers:
   - a template sketch with the extension limits, bumpers and drivetrain (with swerve, you know the drivetrain right after kickoff)
   - one sketch for each subsystem

   Use **vehicle coordinates**: the origin is on the floor at the centre of the robot, both left-right and front-back. That has been the standard since 1678 and Spectrum.

   Draw each mechanism in several positions and tie them together with equal constraints and triangulation.

   By the time block CAD starts, the sketches must be **fully constrained**. A layout sketch is not for click-and-drag; the block assembly is for that ([22:11](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1331s)).
3. **Block CAD**, in the same Part Studio:
   - Group the features by subsystem, so all of the intake's features sit together and can be deleted and remodelled in one go ([19:06](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1146s)).
   - Model each mechanism in its start configuration, or at a convenient orthogonal angle.
   - Each subsystem is one part. Add fake tabs to keep it joined.
   - Use ALL-CAPS names and colour code the parts ([24:50](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1490s)).
4. **Block assembly**, in the same document:
   - mates with **limits**, so the ranges of motion are real
   - configurations for discrete states
   - **Named positions** (start, extended, scoring presets)
   - drop it into a field assembly to check reach and angle of attack in 3D ([28:57](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1737s))
5. **Derive into subsystem documents.** Each subsystem has its own document and derives only the block parts it needs: itself plus anything it interfaces with or could interfere with. Show those block parts **transparent purple**, or any colour that stands out ([35:55](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=2155s)).
6. **Detail CAD on top.**
   - Constrain to the derived block parts. Use **up-to-face** extrudes, never a typed blind thickness, so block changes propagate.
   - Take shaft centres from the block parts.
   - The outline can be stylised or pocketed, but must **never exceed the block envelope** ([37:21](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=2241s)).
7. **Wire it in the block CAD** (3005, 2025; Orion DeYoe's 2025 New England Mentor Conference talk "You Should CAD Your Wires", announced in [CD 504887 post 6](https://www.chiefdelphi.com/t/3005-robochargers-cad-release-2025/504887/6); seen in `3005-2025-block`). Place the electronics as blocks, then route each wire as a swept body between mate connectors on the devices, through intermediate connectors with entry and exit tangents, at its real diameter (3005: 4, 8 and 10 mm). Merge the wires into the ELECTRONICS blocks, so the detailed robot derives the wiring with everything else and never redraws it.
8. **Late season.** Drop the process and model directly when you are iterating on a well-defined robot ([38:29](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=2309s)).

One experienced person (a mentor or senior student) owns the block CAD and keeps it healthy, using Onshape versions to push only complete states ([16:52](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1012s)).

## Typical parts

What goes into the block model ([30:15](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1815s)):
- **Every** subsystem, even at low detail, so the space around it is claimed.
- The main structural elements that subsystems mount to.
- Drivetrain and **bumpers**.
- Critical electronics: **battery** (3005 forgot it in 2024 and it hurt packing) and PDH.

Where to add more detail ([32:17](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1937s)):
- Interfaces between subsystems, especially moving joints. Both sides of an arm/tower joint must be fully defined so separately modelled halves drop together.
- Tightly packaged areas. 3005's 2024 intake was "shrink-wrapped" around the drivetrain, so it got belt paths, plates, mounting blocks and even standoffs.
- Critical geometry: unequal four-bars, over-centre latches, cams.
- Complicated powertrains.

Where to leave detail out ([34:14](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=2054s)):
- Isolated mechanisms. 3005's 2024 launcher only needed its envelope and wheel positions.
- Tube brackets.
- Parts implied by others: a gear implies its shaft, and some gearbox plates are implied too.
- Fasteners.

## Dimensions seen

Modelling rules from the talk ([24:50](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=1490s)):

| Element | How to model it |
|---|---|
| Tube frame | Solid rectangular blocks at the real tube size; no need to hollow them |
| Motors | Cylinders of the correct size |
| Gears | Cylinders at the **tooth outside diameter**, not the pitch diameter. Never model anything smaller than it really is, because the space claims must be conservative. |
| Shafts (when needed) | 13.75 mm round for rounded hex, or the spacer OD where clearance matters (3005's printed spacers are about 3/4 in) |
| Belts | One extrude that is the belt path around both pulleys, modelled at the **pulley width**, with no pulley cylinders. It claims the space and fixes the centre-to-centre. |
| Gear faces | Full face width, up to the bearing bosses |
| Bearings | Small bosses for the flanges, to check clearance |
| Plate perimeters | **Rounded arcs**, not jagged outlines. An arc's centre implies a shaft or pivot and gives a concentric constraint target. |
| Plates | Real material thickness (for example 1/4 in polycarbonate) |

## Fit checklist

- [ ] The layout sketches come first in the feature tree, are fully constrained, and use the vehicle origin (floor, robot centre).
- [ ] Every subsystem, the bumpers, the battery and the PDH exist as block parts.
- [ ] Gears are modelled at the tooth OD, belts at the pulley width, and motors at their real diameter and length.
- [ ] Every moving joint is fully defined on both sides (pivot axis, bearing bosses, hard stops).
- [ ] The block assembly mates have limits, and named positions cover start, stow and every scoring preset.
- [ ] Checked in the field assembly for reach and angle of attack, with the mechanism in each named position.
- [ ] Detail parts use up-to-face and constraints to the block parts, never typed thicknesses or centre distances.
- [ ] No detail part exceeds its block envelope.
- [ ] The electronics are blocks and every wire is routed in the block CAD at its real diameter, so the detail derives the wiring.

## Reference robots

- **3005 RoboChargers 2025 (Reefscape): `3005-2025-block` with `3005-2025`.** The talk's workflow a year on, studied as a pair on 2026-12-14.
  - **Followed:**
    - layout sketches first: extension limits, drivetrain and bumpers, then the field from both approach directions, then one sketch per mechanism, all in vehicle coordinates;
    - one Part Studio with a folder per subsystem;
    - ALL-CAPS colour-coded blocks;
    - block assembly sliders and revolutes with limits (stage 1: 24");
    - reef instances in the block assembly for the field check;
    - 23 of 43 detail Part Studios derive the blocks, and they extrude mostly up to face;
    - envelopes held.
  - **New:**
    - a "Block CAD Insert" feature that places COTS blocks by type (MAXSwerve, NEO Vortex, MAXLift bearing blocks, roboRIO, PDH, radio, battery);
    - a "Block CAD Wiring" feature: 36 wires, derived into the robot as parts.
  - **Departed:**
    - no named positions or configurations: deployed and stowed states are separate block parts;
    - the battery block is left out of the block assembly (the robot has it).
  - **The release has a catch:** the public detail documents derive from a private original Block CAD, not from the published one.
  - Shots: the block's and the robot's `robot-top` and `main-iso`.

- 3005 RoboChargers 2024 (Crescendo) and 2023 (Charged Up). The CAD and a separate block-CAD document are linked from their Chief Delphi CAD release posts ([39:41](https://www.youtube.com/watch?v=GBdY-TMNkeI&t=2381s)).
- **kyle-dumper (469 Dumper Design Challenge, 2026).** The user's pick for good block CAD, studied at its July 19 version.
  - One "big dumpy block cad" Part Studio has about 357 features in one folder per subsystem, with a "limits" folder first for the rule envelope, and builds 20 named blocks.
  - The blocks are one per real part or moving group (for example, roller floor stationary and pivoting, hood moving and stationary) and are coloured by subsystem.
  - The detailed subassemblies DTN1000–SHT5000 follow the blocks closely.
  - Shots: `tab-big-dumpy-block-cad-iso` and `-front`, against `main-iso` and `main-right`.

## How this maps onto this repo

- **Layout plus block CAD.** These become one agent-owned Feature Studio per robot, for example `layout_block.fs`. It emits the layout as sketch or construction geometry in vehicle coordinates, followed by one colour-coded, ALL-CAPS-named lump part per subsystem. This is the repo's "master skeleton" rule made explicit.
- **Subsystem Part Studios.** These use the block parts as references, the code equivalent of Derive, and take every plate face, thickness and shaft centre from them instead of hard-coding numbers.
- **Checking the model.** Push screenshots of the block model are the first look-right check, before any detail exists. Build the block model before detail parts whenever a design has more than one mechanism.
