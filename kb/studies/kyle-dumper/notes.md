<!-- kb: {"key": "kyle-dumper", "team": 469, "year": 2026,
 "subsystems": {"DTN1000": ["swerve", "electronics"], "INT2000": ["intake-ground"], "IDX3000": ["indexer"],
                "HPR4000": ["dumper"], "SHT5000": ["shooter", "hood"]},
 "instances": {"DTN1000": "as-built", "INT2000": "as-built", "IDX3000": "as-built", "HPR4000": "as-built", "SHT5000": "as-built"},
 "mechanisms": [
 {"kind": "swerve", "summary": "square swerve base of holed 2x1 tube with pocketed gusset plates; electronics (PDP 2.0, Pigeon, battery) placed as blocks in the block CAD first",
  "params": {"frame": "holed 2x1 tube", "blocks": ["swerve, chassis structure", "battery", "pdp 2.0", "pigeon"]}},
 {"kind": "intake-ground", "summary": "linear-deploy over-bumper intake: a pocketed frame slides out the front on two gear racks driven from one cross shaft, with the front roller driven by motors at the front corners; a hopper wall moves out with it",
  "params": {"deploy": "rack and pinion, both racks on one cross shaft", "blocks": ["intake deploy", "intake rack", "moving hopper", "kicker bar"]}},
 {"kind": "indexer", "summary": "roller floor: long rollers form the hopper floor and carry balls to the feeder; one section is fixed, one pivots",
  "params": {"blocks": ["roller floor stationary", "roller floor pivoting"]}},
 {"kind": "dumper", "summary": "large hopper: polycarbonate side walls on holed 1x1 uprights with round-tube bars across the front, extended by plates on the bumpers",
  "params": {"blocks": ["bumper hopper", "bumper hopper mirror"]}},
 {"kind": "shooter", "summary": "rear feeder/shooter tower: heavily pocketed side plates carrying a large drum, front and back feeder rollers with compliant wheels and belt-driven rollers, Krakens low on the plates",
  "params": {"blocks": ["feeder front", "feeder back", "drum", "feeder/shooter plates", "bumper shooter shield"]}},
 {"kind": "hood", "summary": "adjustable hood: a moving hood section on a gear sector at the top of the shooter tower, ahead of a stationary hood",
  "params": {"blocks": ["hood moving", "hood stationary"]}}
]} -->
# Kyle's "big dumpy" (469 Dumper Design Challenge, 2026)

**Role: exemplar, chosen by the user for its good use of high-fidelity block CAD and very good design practice overall.**

Studied in the browser on 2026-12-11 from the document's July 19 version ("Start"), view-only. The user warned that later Onshape updates may have broken the document. The current Main workspace (Aug 16) does show errors on its instances and on mate "Fastened 4"; the July 19 version regenerates cleanly.

The bumpers carry 469, and the document is a "Dumper Design Challenge" submission, so the team is 469 and the year 2026. The user's name for the design is "Kyle's dumper".

Captured: 9 tabs, 5 top-level subassemblies, the block CAD Part Studio's feature list, and 18 screenshots. View-only documents offer no BOM table, so there is no COTS list.

## Overview

A ball-hopper robot ("dumper"):
- a square swerve base;
- a linear-deploy intake that slides out the front on gear racks, pulling a hopper wall with it;
- a roller floor that carries balls back;
- a tall polycarbonate-walled hopper;
- a rear feeder and shooter tower with a large drum and an adjustable hood.

Top-level subassemblies use 469's four-digit codes: DTN1000 drivetrain, INT2000 intake, IDX3000 indexer (roller floor), HPR4000 hopper, SHT5000 feeder and shooter. Each lives in its own tab folder (DTN, INT, IDX, HPR, SHT). "Origin Cat" is an origin marker model (the cat at the origin in the shots), not a mechanism.

## How it fits

### Block CAD: why the user picked this document

- **One block CAD Part Studio, "big dumpy block cad".** It has about 357 features in folders, one per subsystem:
  - limits (3);
  - drivetrain (20);
  - intake, moving hopper (95);
  - roller floor (48);
  - electronics (63);
  - bumper attachments (19);
  - feeder/shooter (109).
- **Twenty named block parts, one per real part or moving group.** Bumpers; swerve, chassis structure; battery; intake deploy; intake rack; kicker bar; moving hopper; roller floor stationary; roller floor pivoting; pigeon; pdp 2.0; bumper hopper and its mirror; bumper shooter shield; feeder back; drum; feeder front; hood moving; hood stationary; feeder/shooter plates.
- **Colour by subsystem.** Blue is the intake, purple the roller floor, orange and yellow the feeder and drum, red the hood, and grey the structure and hopper walls. The whole robot reads at a glance.
- **A "limits" folder comes first.** It holds the rule envelope (frame perimeter, height and extension limits) that every block is checked against. This is the frcdesign and 3005 practice of putting game-manual limits in the layout.
- **Moving groups are separate blocks.** For example, roller floor stationary and pivoting, and hood moving and stationary. Positions and clearances can then be checked before any detailed CAD exists.
- **Electronics are blocked in early** (battery, PDP 2.0, Pigeon), so wiring space is reserved rather than found later.
- **Detailed subassemblies follow the blocks.** The final robot (main shots) matches the block layout closely: intake at the front, roller floor in the middle, drum and hood at the rear, hopper walls on the sides.

### Mechanisms

- **Intake.**
  - Two long gear racks run fore and aft along the frame sides. One cross shaft drives the pinions on both sides, so the intake can't rack.
  - The front roller frame is pocketed plate with diagonal ribs. The roller motors sit at its front corners, out of the ball path.
- **Roller floor.** Five long rollers on pocketed links, driven by belts along one side. Part of the floor pivots.
- **Feeder and shooter.**
  - Tall side plates pocketed in a triangular web, tied by round tubes.
  - A large-diameter drum. Feeder rollers carry orange compliant wheels in a dense row.
  - Belts run on the outboard face. Motors sit low and outboard of the ball path.
  - The hood is driven by a gear sector at the top.
- **Hopper.** Polycarbonate walls bolted to holed 1x1 uprights, with round-tube bars across the front opening. The bumpers carry hopper extension plates, like 4946-2026's plexiglass on the bumpers.

## Dimensions seen

None measured: no BOM and no variables. Proportions from the shots:
- the shooter tower is about 0.3 of the frame length;
- the deployed intake reaches about half a frame length past the bumper.

## Reference shots

- `main-iso`, `main-front`, `main-right`, `main-top`;
- block CAD: `tab-big-dumpy-block-cad-iso` and `tab-big-dumpy-block-cad-front`, the best images of high-fidelity block CAD in the KB;
- isolated: `dtn1000-*`, `int2000-*`, `idx3000-*`, `hpr4000-*`, `sht5000-*`.

The top-right corner of `main-right` and of the block CAD front shot is blanked: the crop removes the view cube there and cuts into the model.
