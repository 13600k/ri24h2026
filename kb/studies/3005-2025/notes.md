<!-- kb: {"key": "3005-2025",
 "subsystems": {"1: Drivetrain & Bumpers": ["swerve", "electronics", "bumper"], "2: Elevator": ["elevator"], "3: Laterator": ["end-effector"], "4: Coral Ejector": ["end-effector"],
                "5: Coral Serializer V2": ["indexer"], "6: Coral Chute": ["intake-funnel"], "7: Algae Gripper": ["end-effector"], "8: Climber V2": ["climber"]},
 "instances": {"1: Drivetrain & Bumpers": "as-built", "2: Elevator": "as-built", "3: Laterator": "as-built", "4: Coral Ejector": "as-built", "5: Coral Serializer V2": "as-built",
               "6: Coral Chute": "as-built", "7: Algae Gripper": "as-built", "8: Climber V2": "as-built", "4: Coral Ejector › Coral (Deployed)": "excluded"},
 "mechanisms": [
 {"kind": "swerve", "summary": "28.4 in square frame on four REV 3 in MAXSwerve modules (NEO Vortex drive, NEO 550 steer, SPARK Flex), a 5052 bent belly pan, birch bumper panels on a 0.25 in gap with spacers (missing from the CAD); the block CAD's battery, electronics and wires are derived in as parts",
  "params": {"modules": "REV 3 in MAXSwerve", "count": 4, "motors": [{"model": "NEO Vortex", "n": 4, "role": "drive"}, {"model": "NEO 550", "n": 4, "role": "steer"}], "frame_in": 28.375, "bumper": "birch panels, 0.25 in gap to the frame (CD post 17)", "source": "BOM, block CAD limits sketch"}},
 {"kind": "elevator", "summary": "tower and three moving stages on REV MAXLift end-mount bearing blocks (12) and MAXTube, continuous #25 chain (two chain sweeps of about 853 and 885 links), three NEO Vortex in a gearbox built into a 2x1 tube (12t steel spur to 52T/36T 20 DP, 16T #25 sprockets), bearing-on-gusset hard stops, REV magnetic home sensor and an auto carriage stop",
  "params": {"stages": 3, "rigging": "continuous, #25 chain", "motors": [{"model": "NEO Vortex", "n": 3, "via": "'2L: 2x1 Gearbox': 12t WCP-1010 steel spur, 52T and 36T 20 DP, 16T #25 hub sprockets"}], "bearings": "REV MAXLift end-mount bearing blocks (12)", "hard_stops": "bearings landing on gussets; Markforged Onyx, then MaxComposite (CD post 12)", "why_chain": "familiarity (CD post 8)", "source": "BOM and CD posts 8, 10, 12"}},
 {"kind": "end-effector", "summary": "the 'laterator': a carriage that slides the coral ejector side to side across the robot on the elevator, two NEO Vortex, with its own cable carrier; it derailed when the robot climbed the reef and loosened left to right over the season (shimmed)",
  "params": {"motors": [{"model": "NEO Vortex", "n": 2}], "structure": "carbon-fibre tube and MaxComposite", "source": "CD post 7"}},
 {"kind": "end-effector", "summary": "coral ejector on the laterator carriage, one NEO Vortex, rollers moulded in team-made moulds ('4D: Roller Mold')",
  "params": {"motors": [{"model": "NEO Vortex", "n": 1}]}},
 {"kind": "end-effector", "summary": "algae gripper: a wide truss arch with wheels at its tips, one NEO 550, moulded roller wheels ('7B: Roller Wheel Mold')",
  "params": {"motors": [{"model": "NEO 550", "n": 1}]}},
 {"kind": "indexer", "summary": "coral serializer V2: star rollers and flappers that line coral up from the chute for the ejector, one NEO Vortex, moulded rollers and flappers, carbon tubes cut on a jig ('5G: CF Tube Jig')",
  "params": {"motors": [{"model": "NEO Vortex", "n": 1}]}},
 {"kind": "intake-funnel", "summary": "coral chute from the coral station at the rear, one NEO 550",
  "params": {"motors": [{"model": "NEO 550", "n": 1}]}},
 {"kind": "climber", "summary": "climber V2: a NEO Vortex on a REV MAXPlanetary driving the arm through chain, with encoder gears and a latch; an earlier arm studio kept beside V2",
  "params": {"motors": [{"model": "NEO Vortex", "n": 1, "via": "REV MAXPlanetary"}], "cage": "deep (likely: the block CAD models a climbed deep cage)"}},
 {"kind": "electronics", "summary": "the block CAD's electronics and wiring carried into the robot as derived parts (BLOCK CAD - ELECTRONICS - CONTROL, ETHERNET and POWER, BLOCK CAD - BATTERY), with printed electronics protectors and battery box blocks around them; SPARK Flex controllers on every Vortex",
  "params": {"wiring": "derived from the block CAD's 'Block CAD Wiring' features", "controllers": "SPARK Flex on each NEO Vortex"}}
]} -->
# 3005 RoboChargers, 2025 Reefscape ("Relay")

Studied in the browser on 2026-12-14 from the public document "3005 2025: FULL ROBOT" (study.json version 3), signed in. Two fix-ups followed:
- `--only folders` read the Part Studios that the elevator document keeps in tab folders;
- `--only features` re-read short feature lists.

The user sent it with its Block CAD, `3005-2025-block`, to read as one block CAD → detail workflow against Orion DeYoe's "High Fidelity Block CAD" talk ([pattern](../../curated/patterns/workflow-high-fidelity-block-cad.md)).

The sweep read:
- the top assembly and its 8 subsystem assemblies, each a versioned link to its own "(PUBLIC)" document;
- a 660-row structured BOM with Name, Material, Mass and Appearance (offered on the public view when signed in, so no private copy was needed);
- the Show code and feature lists of all 43 Part Studios in the eight documents;
- 24 screenshots.

Sources besides the CAD:
- the team's [2025 CAD release thread](https://www.chiefdelphi.com/t/3005-robochargers-cad-release-2025/504887), cited as "CD post N".

## Overview

A square swerve robot with a tall three-stage elevator across the rear (`robot-top`, `main-iso`). The elevator carries the "laterator", a carriage that slides the coral ejector side to side so the robot can place coral on either branch without moving. Coral comes from the coral station through a chute at the rear and a serializer of star rollers in the middle of the robot. A wide algae gripper arch sits at the front, a climber on the left side. The wires are in the CAD: magenta power runs and a green CAN run go down the elevator tower through drag chains into the belly pan (`robot-right`).

At the Texas championship the robot climbed the reef, survived, and the team went on to win the event (CD posts 4, 7).

## How it fits

- **Built on the block CAD.** 23 of the 43 Part Studios start with a Derived feature from one source Part Studio (below). They span every subsystem: frame, bumpers, electronics protectors, the elevator tower, stages, gearbox and drag chains, laterator, ejector, serializer, chute, algae gripper and climber.
- **The laterator** slides the ejector left and right on the elevator carriage, on two NEO Vortex. Its structure is carbon-fibre tube and MaxComposite, "quite strong in tension". When the robot climbed the reef the laterator derailed, and it loosened left to right over the season; it was shimmed for an off-season event (CD post 7).
- **MaxComposite like polycarbonate:** laser cut is best; on a router, melt the edges to seal the weave. Don't edge-load it, because it delaminates (CD post 8).
- **Printed gears and sprockets** work at low torque with enough walls to make the teeth solid: the 7A12 sprocket is PLA (CD post 8). 237 team pieces are PLA, nearly all blue (appearance encodes the material, as in 2024).
- **Elevator on REV MAXLift.** The tower and three stages ride 12 MAXLift end-mount bearing blocks with MAXTube endcaps. Three NEO Vortex drive the chain through a gearbox built into a 2x1 tube ("2L: 2x1 Gearbox"). The hard stops are bearings that land on gussets: Onyx first, MaxComposite later for weight; one Onyx stop deformed over time (CD posts 10, 12).
- **Bumpers on a 0.25" gap** so they slide on and off easily. Spacers fill it at under 8" intervals on the real robot, but the CAD lacks them ("we forgot to add them", CD post 17).
- **Moulds and jigs are Part Studios too:** "4D: Roller Mold", "5D: Flapper Mold", "5E: Roller Mold", "7B: Roller Wheel Mold" derive the part they cast from their own document; "5G: CF Tube Jig" derives the tube.

## Block CAD to detail

The same section in `3005-2025-block` describes the block model. Here is how this robot follows it.

- **Derive source:**
  - 23 studios derive from one Part Studio: document `4ddd2ba7…`, element `8900defd…`, version `52096412…`. This is not the public Block CAD (`ae9f878d…`, element `e3c2d30e…`), and it doesn't open with this account ("Resource does not exist, or you do not have permission").
  - It is the team's own Block CAD: the parts it supplies carry the block names. The BOM holds `BLOCK CAD - BATTERY` (lead, 15.9 lb) and `BLOCK CAD - ELECTRONICS - CONTROL`, `- ETHERNET` and `- POWER` in the drivetrain.
  - So the public documents are published copies, and their derives still point at the private originals.
  - The element ids differ too (`8900defd…` against the public `e3c2d30e…`), but that says nothing: a copied document's elements get new ids, while tab folders keep theirs (checked on 469's Main and its study copy, 2026-12-14).
  - Other private sources feed single studios: laterator `41e722bd…`, ejector and algae `c7030c14…`, serializer `dd4fc294…`, gearbox `c7ba0021…` and `dd4730b2…`, tower strap `d570f9c3…`. These are *likely* COTS or shared team parts; they can't be opened.
- **Which studios don't derive the block:**
  - spacer and hard-stop studios ("2E", "2F", "2J", "3C") and the auto carriage stop;
  - small single parts: chain, encoder gears, latch, cable carrier;
  - McMaster imports;
  - moulds and jigs, which derive from their own document.
- **Up to face, not blind (followed in part):** over the 43 studios, 262 extrudes end up to a surface, 18 up to a vertex, one up to a body and one up to next, against 231 blind and 84 through all. In the block-derived studios the share is higher: "2A: Tower" 24 up to face, 12 blind; "2B: Stage 1" 6 to 1; "6A: Coral Chute" 11 to 1; "8A: Climber Drive" 17 to 8. The blind ones are mostly plate thicknesses and printed parts.
- **The block's electronics are the robot's.** The wires drawn with Block CAD Wiring in the block document reach the detailed robot as derived parts, in the same paths (compare `robot-top` in both studies). The detail adds only printed "1C: Electronics protectors" and battery-box blocks around them. Wiring is done once, in the block CAD.
- **The battery** is in the robot (derived into the drivetrain), though the block assembly left it out.
- **Envelopes kept** (`robot-top`, `main-iso` against the block's):
  - the elevator across the rear;
  - the serializer in the middle;
  - the algae arch at the front (the block's solid green arch became a pocketed truss with wheels at its tips);
  - the climber on the left;
  - the swerve corners and wire runs, identical.

  The coral chute's top plate appears to reach past the rear bumper in the robot's top view, where the block's chute stops inside the frame. It has *likely* grown since the block or is shown at another angle; unconfirmed.
- **Motors as planned:** the block inserts 8 NEO Vortex for the mechanisms, and the robot has exactly 8 outside the drivetrain (elevator 3, laterator 2, ejector 1, serializer 1, climber 1). The chute's and the algae gripper's NEO 550s have no Block CAD Insert of their own.
- **Cameras:** the block places 2 Arducam B0433. The robot has front and rear camera mounts (`1A25`, `1A26`) but no camera model.
- **Process timing:** Block CAD was 90% done within a week to a week and a half of kickoff, and the first full robot design 2.5 to 3 weeks after kickoff, with revisions until Champs. There was little prototyping: "gut feel" for the block CAD (CD post 13).

## Made vs bought

From the BOM, re-derived after this batch's rule fixes. Counts are **pieces**. All eight subsystems are `linked`.

- **Bought (COTS): 263 part rows, 1,637 pieces.**
  - **By origin:** vendor part numbers 1,015, McMaster 305, Onshape Standard Content 241, generated 14, other 62.
  - The vendor parts are mostly REV (MAXSwerve, MAXLift, MAXTube, MAXPlanetary, NEO Vortex and 550, SPARK Flex, rivets and screws), with WCP gears and KHK and McMaster parts.
  - **Fasteners are modelled in full:** 607 screws, 471 rivets, 103 nuts, 96 standoffs and spacers, 13 washers: 57% of part pieces.
- **Made by the team: 361 part rows, 649 pieces.**
  - **By process:** printed 279, router-cut plate 130, bent sheet 52, machined 50, soft goods 48, turned 20, cut tube 16, unknown 54.
  - **By material family:**
    - **PLA, 237:** blue (235) or dark grey.
    - **6061 aluminium, 72; 5052, 52; 7075, 14.**
    - **Foam, 48:** bumpers.
    - **Polypropylene, 42; Onyx, 42.**
    - **Urethane, 30:** moulded rollers.
    - Steels 52; carbon fibre 12; polycarbonate 6; birch 4 (bumper panels).
- **Team parts with no material: 13 rows;** 10 more carry a non-material (below).
- **Naming:** `<subsystem><studio letter><nn>: <Name>`, e.g. `1A01: Rear Tube`, `2L13: 12t Steel Spur Gear`, `4C03 - Left Guide Block`. Subassemblies are `<n>-<nn>: Name` (`2-05: 2x1 Gearbox`). 122 team rows match "code before a colon" (121 before the 2026-12-14 rule that a vendor SKU in Part number gives way to the name's code: `2L13: 12t Steel Spur Gear` keeps `WCP-1010` there). The studio-letter codes without a colon (`2A01`, `2B02`) and the dash form (`4C03 - …`) count as generic letters+digits. 13 rows are "Part N".
- **Appearance:** PLA is blue, aluminium dark grey, polypropylene dark grey, polycarbonate translucent; the derived electronics blocks keep their block colours (magenta power, green control, orange Ethernet).
- **Mass (BOM):** 120.8 lb in all, with 40 rows that have no mass.
  - Battery: 15.9 lb (the block's lead block).
  - Bumpers: 21.2 lb (birch panels and foam).
  - Everything else: **83.7 lb**.
  - By subsystem: drivetrain and bumpers 24.8 kg, elevator 13.8 kg, serializer 4.1 kg, laterator 3.9 kg, climber 3.6 kg, algae gripper 1.8 kg, chute 1.5 kg, ejector 1.2 kg.

## Feature scripts

From Show code of all 43 Part Studios:
- **Built-ins:** 673 sketches, 597 extrudes, 282 imports, 194 holes, 170 mate connectors, 130 fillets, 41 Derived.
- **Custom:**
  - **Surface Text:** 156 calls, the part-number labels;
  - **3D Printed:** 63, which marks printed parts;
  - **Lighten:** 29, pocketing;
  - **Robot pulley:** 25, **Robot belt:** 18, **Chain Generator:** 2;
  - **Tube Converter:** 20;
  - **Laser Joint:** 15, tab-and-slot bumper panels;
  - **Corner Overcut:** 10, **Line of Holes:** 9, **Spur gear:** 6, **Fillet All Edges:** 4, **Extrude Individual:** 1;
  - **Unnamed libraries:** `myFeature [e8db1f4]` 13 (3005's shaft generator, as in 2024), `[e8e543b]` 12, `[eab966e]` 5 (Block CAD Wiring, used in the detail too), `[e2a7db9]` 2, `[edbfe26]` 2.
- **Untied:** 21 studios have custom features not tied to parts by name, mostly "3D Printed N" (it marks a part rather than making one) and pulleys. No API calls were spent: names and the BOM settle what they make.

## Caveats

The sweep's caveats list, answered. 3005 isn't the user's team; nothing needed asking.

- **Hidden inside a subassembly, 4: Coral Ejector › Coral (Deployed) (resolved):** a coral reference model, labelled `excluded`.
- **CAD errors (noted):**
  - 1: Drivetrain & Bumpers and 3: Laterator show "More than one part is fixed";
  - 5: Coral Serializer V2 "Subassembly contains mate error".

  These are positioning issues in the published assemblies, not missing parts.
- **Floating instances, 4: Coral Ejector and 7: Algae Gripper (resolved):** they move: the ejector on the laterator, the gripper on its pivot.
- **Material field misused (noted):** "Roller Chain", "Insulated Braided Copper Wire", "PVC" and "Caron Fiber" (sic) as materials.
- **Material spelled several ways (noted):** 6061, PLA ("3D Printed PLA", "50% PLA"), steels, stainless, carbon fibre.
- **Team part with a vendor-style name (resolved):** `2L13: 12t Steel Spur Gear (… WCP-1010)` is a bought WCP gear renamed with the team's code; counted as team by its code.
- **Custom features not tied to parts (resolved):** see Feature scripts.
- **Feature lists incomplete (resolved by the `--only features` fix-up, except one):** "3: Laterator › 3C: Spacers" still lists fewer parts than its Parts folder; its spacers are tied by name in the BOM instead.
- **Rules fixed with this robot (2026-12-14):**
  - Tab folders are read one level down, in the robot and in linked documents (the elevator's TOWER and STAGE 1–3 hold 12 of its 13 studios).
  - `--only folders` reads them for saved studies.
  - A subassembly named "Drivetrain & Bumpers" no longer counts the whole drivetrain as bumpers (38.8 lb → 21.2 lb).
  - A linked document's derive from its own tabs is credited to that document.
  - A gearbox's "Vortex MAXPlanetary Input Kit" is not a motor (the climber counted 2; now 1, and the robot 18 motors: 12 NEO Vortex, 6 NEO 550).

## Dimensions seen

- Frame: 28.375" square (block CAD limits sketch). Bumper gap 0.25" (CD post 17).
- Elevator: tower plus three stages; stage 1 travel 24" (block assembly limits); #25 chain sweeps of about 853 and 885 links.
- Battery block: 15.9 lb.

## Reference shots

- Framed on the drivetrain: `robot-top` (the layout, against the block's `robot-top`), `robot-right` (side: wires down the tower, chute plate at the rear, algae arch at the front), `robot-iso`, `robot-front`.
- Zoom to fit: `main-iso`, `main-right`, `main-front`, `main-top`.
- Isolated: `1-drivetrain-bumpers-*`, `2-elevator-*`, `3-laterator-*`, `4-coral-ejector-*`, `5-coral-serializer-v2-*`, `6-coral-chute-*`, `7-algae-gripper-*`, `8-climber-v2-*`.
