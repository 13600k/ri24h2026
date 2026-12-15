# Trench Drum 2026: references, rulings and deviations

Design doc: `docs/superpowers/specs/2026-12-14-trench-drum-2026-design.md`. Rules: `rules-check.md` (manual numbers, 2026-12-14).

## Rulings (the agent's calls, with their cost if wrong)

| Ruling | Why | Cost if wrong |
|---|---|---|
| Archetype: trench drum shooter, no climber (CLIMBER RESERVE block) | The user left both open. This group has the most references (9470, 6800, 2910, 316, kyle-dumper) | Superstructure redesign |
| Always under 21.75 in (not only under the TRENCH) | No hood stowing before trench runs; simpler checks | Hood range and capacity limited by height |
| Cross the BUMP by scraping; HDPE skids under the belly | The user, 2026-12-14: low robots go over at full speed and scrape the belly. KB fact `rebuilt-2026-bump-scrape` | Belly wear; skids are replaceable |
| Bumper 2.0–6.5 in | R405 "entirely filling" 2.5–5.75 in, with margin both ways (rules-check.md) | None found |
| Subsystems import `layout.fs` (same-document import) | The Task 4 spike: Onshape advances the version itself; the push syncs it | Stale constants, caught by fit checks and shots |
| Intake pivot drive coaxial: X60 and MAXPlanetary at the left end of the pivot; the left arm sits on the gearbox output hex, the right arm rides an FR8 bearing on a dead shaft clamped in the right floor plate | No room beside the front modules for a chain drive; the MAXPlanetary is in FRCDesignLib (assembly insert on `pivotGearboxMate`) | Fuel lane over the drive housing is a dead section; one-sided drive twists the arms (tied by the arm tie and rollers) |
| Front roller and feeder motors inline at roller ends | 9470 drives its intake rollers with X60s at the front corners | The outer 3 in of those rollers is undriven |
| Shoot backward over the robot's back | Motors fit only behind the drum; 9470's drum motors sit at the back | Driver aims with the back toward the HUB |
| Shared helpers (cuboid, tubeX, shaftX, placeCots, nameAndMaterial …) live in `layout.fs` and are imported | One place to fix a helper; the material lint follows them | A helper change regenerates every studio |
| Floor: three 2 in rollers 62.5 mm apart on 45T belts, behind a ramp over the front modules; one inline X60 on the last roller, no reduction (speed set in software) | Stock belts; the ramp clears the module tops | Weaker grip than 9470's flex-wheel axles; motor runs slow |
| Intake R15 roller placed so both arm belts are stock 60T | Stock belts, no idlers | Roller spacing set by the belt, not by FUEL |
| Floor plates: 3/16 in 6061, also carry the intake pivot; legs flanged to the side rails | One plate per side does two jobs | Plate flex under intake impacts |
| Moving hopper walls 7.5 in long on slots; actuation not modelled | Space claimed; the intake-driven linkage is a later task | Capacity deployed (24) unproven |
| Hood: 75T 10DP arc rack on the right plate only; WCP 10T pinion on an X44 + MAXPlanetary at the jackshaft | A planetary cannot pass a shaft through, so the drive is one-sided | Hood twist; add a left rack if it binds |
| Flywheel axis (10.5, 8.75) | Keeps 0.25 in of plate above the bore notch | — |
| All electronics instanced in code; only the MK5n and the two MAXPlanetaries are assembly inserts | The "Execution error" was the addInstance `name` (spaces), not the parts | — |
| Battery and breaker in front, under the ramp, long side across (the plan said central-rear) | The drum, flywheel and six shooter motors load the back; the battery balances them, in the lowest free spot | Battery swap needs the intake raised (open item); CG moves back if swapped |
| Intake R1 motor inline at R1's left end; belt A leaves R1's right end through the right arm | A Kraken has no through shaft, so the motor cannot sit between the roller and its pulley (review, 2026-12-15) | — |
| Intake hard stops: 1/2 in acetal buttons on the floor plates' outer faces, in the arms' plane 0.6 in out from the pivot, at deployed and stowed | Further out, the deployed stop leaves the frame perimeter | High contact load near the pivot; move to a bumper-top stop if they wear |
| No Part Lighten on the SRPP arms | 2.5 in bands of 0.78 g/cc SRPP; pockets would save under 0.1 lb | ~0.1 lb |
| Hood plates pivot on the drum shaft (FR8ZZ in a hub on each plate), outboard of the belt layer | Turning about the drum axis, as 9470 and 6800 do | — |
| Bellypan pockets cut through (Isogrid lattice) | FRC pans are routed through; electronics bolt to ribs and nodes | Add solid islands under the electronics if mounting is awkward |
| Capacity below the plan's 40-FUEL target (about 14 stowed, 24 deployed) | Under 21.75 in the stowed intake takes the front 5.5 in of the hopper and the drum and hood the back 9 in; v1 keeps the simple fixed-plus-sliding walls | Fewer FUEL per cycle than 9470 (20+ plus 12 staged); next iteration: longer moving walls or a hopper that overhangs the deployed intake |
| MAXPlanetaries bolt to their plates by the Motor Mounting MAXPLANETARY face pattern (left floor plate for the intake pivot, right shooter plate for the hood) | The gearbox carries the pivot and rack loads; its own output face is the mount | — |
| Robot Shaft premade deferred | Wiring it needs a survey dialog in the browser and a rewrite of every shaft call; placeholders are named and listed | BOM shows placeholder shafts |
| Limelights deferred | Mounts depend on the final hood; FRCDesignLib has the Limelight 4 | Vision not yet placed |
| Shafts and motor pulleys are placeholders | Robot Shaft premade not wired (needs a sketch point + completed dialog); the WCP pulley's Kraken-spline bore option not captured | BOM shows stand-ins |
| Sonnet for the final review | The user asked for efficient use of the usage limit | A subtle miss; findings are adjudicated by the agent |

## Block CAD (`layout.fs`, Part Studio "Block CAD")

Workflow: `kb/curated/patterns/workflow-high-fidelity-block-cad.md`.

### References

| Reference | Used for |
|---|---|
| kyle-dumper (user's pick) block CAD: `kb/media/studies/kyle-dumper/tab-big-dumpy-block-cad-iso.png` | One block per moving group, coloured by subsystem; moving and stationary hood blocks; moving hopper wall with the intake |
| 9470-2026 `robot-right.png` | Drum at the back with its motors behind it, a large hood plate with the arc rack on its front edge, telescoping hopper walls on slots and rollers, intake pivot low at the front (about 7 in) |
| 6800-2026 `robot-right.png` | Large pocketed shooter side plates over the back modules; sector-gear hood; a square frame four FUEL wide |
| 2910-2026-reblitz `robot-right.png` | Full-width drum and hood rollers on 7075 side plates; a curved rack for the hood |
| Facts `shooter-9470-drum-ratios`, `hood-arc-rack-about-drum`, `shooter-6800-four-fuel-wide`, `roller-floor-live-wheels-plus-rollers`, `intake-arm-plate-material-trade`, `rebuilt-2026-*` | Numbers: 0.375 in compression, four X60s on the drum, X44 on arc racks, SRPP arms, the rule envelope |

### Fit-check summary (feature info, 2026-12-14)

All fit checks pass:
- **Intake swing:** reach 11.04 in past the frame; bumper clearance 0.86 in (2026-12-15, after the measured MK5n).
- **Hood at 40°:** the lower edge clears FUEL by 3.18 in, and the shot clears the hood motor by 0.44 in.
- **Hood at 60°:** the lower edge clears FUEL by 0.57 in, and the shot clears the hood motor by 1.91 in.
- **Drum entry:** FUEL is pinched 0.01 in by the second feeder roller, and 0.37 in by the drum and hood.
- **BUMP:** the belly is 1.54 in off the floor against the 2.92 in needed to straddle level, so it scrapes across on the HDPE skids (2026-12-15).
- **Capacity (rough):** 14 FUEL stowed, 24 deployed.
- **Block mass:** 93.5 lb without battery and bumpers (target 112, limit 115).
- **Modelled mass (Robot assembly BOM, 2026-12-15):** 80.65 lb without battery and bumpers, 105.08 lb in all (`bom-summary.md`). It is lower than the block estimate because wiring, fasteners and tensioners are not modelled; budget about 10 lb for them.

### Deviations

- **Capacity** is below 9470's (20+ plus 12 staged). This is the main weakness to review.
- **The ball climbs about 50°** from the front intake roller to the roller over the bumper. Prototype it.
- **Qwen triage of the front and top shots:** no real findings. It misread the TRENCH reference plate as a floating part.

## Subsystem studios (2026-12-15)

All five regenerate (`onshape_push.mjs` ok, shots in `screenshots/trench-drum-2026/<subsystem>/`).

| Studio | What it holds | References compared |
|---|---|---|
| Drivetrain | On-edge 2x1x1/8 rails (Tube Converter), 0.090 isogrid bellypan (Isogrid), HDPE skids, wire holes (Primitive); battery, PDH, breaker, roboRIO 2, VH-109, CANivore, Pigeon 2 from FRCDesignLib; MK5n corner mate connectors | 316/359/604/1706 electronics facts (KB `brief electronics`); 1987-2026 top view |
| Bumpers | Two halves, 3/4 birch + 2.5 in PE foam, full-depth corners, slotted angle brackets | KB `brief bumper`: 4946-2026 bumpers, R405 fact |
| Intake | SRPP arms, three 2 in polycarbonate rollers on 60T belts, inline X60 on R1, pivot X60 + MAXPlanetary connector, idler pivot roller | KB `brief intake-ground`: 4946-2026 Intake v3 (compliant wheels, FR8ZZ, HTD), 604 arm drive fact |
| Indexer | Floor/pivot plates, ramp, three belted rollers, inline floor X60, fixed and sliding hopper walls, ties | KB `brief indexer`: 316-2026 right view, kyle-dumper SHT5000 |
| Shooter | Pocketed side plates (Motor Mounting, Part Lighten), 4 in drum + sleeve on four X60s, brass flywheel, two feeder X60s, hood on a 75T arc rack (Spur Gear) with an X44 | KB `brief shooter`/`hood`: 2910-2026 R2 Shooter & Feeder iso, 9470/6800 hood facts |

### Deviations from the references

- **Rollers are bare 2 in polycarbonate tube.** 4946 puts 2.25 in compliant wheels on its intake rollers and 2910 feeds with compliant wheels. The plan chose rigid tubes for foam FUEL; add grip tape or wheels if pickup slips.
- **The floor has three rollers plus a ramp.** 2910 runs five rollers the whole way and 9470 uses flex-wheel axles; ours is shorter because the ramp has to clear the front modules.
- **Tight clearances rest on a measured number.** The cross tube, the floor plates and the shooter plates sit 0.25 in over `MODULE_TOP` (6.4 in = measured 6.2 in + 0.2 in uncertainty). A module swap must re-run the Block CAD fit checks.
- **No side wall over the feeder** between the hopper walls' end (y −1 in) and about y 6 in, above the shooter plates' sloping front edge. Add polycarbonate cheeks if FUEL spills.
- **Qwen triage** (2026-12-15) flagged the intake pivot roller's "free" right end and the pivot motor "outside the arm". Both are misreads: the indexer's right floor plate carries that end, and the motor sits inboard (x −9.75 to −6.9).

## COTS status

- **Route 1 (in code), FRCDesignLib:** Kraken X60 and X44, FR8ZZ bearings, WCP HTD pulleys (ids probed: `_20t_x_9mm`, `_24t_x`), WCP 10T 10DP pinion, battery, PDH, 120 A breaker, roboRIO 2, VH-109, CANivore, Pigeon 2.
- **Route 2 (Robot assembly):** 4× SDS MK5n fastened to the drivetrain corner mate connectors; 2× MAXPlanetary fastened at the intake pivot hole (left floor plate) and the shooter's hood bore (right plate), body inboard.
  - **Unverified:** that the MAXPlanetary's own origin Z is its output axis, and interference between each gearbox and its Kraken. The front view shows both in line; check with a section view before building.
- **Placeholders (named "placeholder"):**
  - 1/2 in hex and round shafts (Robot Shaft premade not wired);
  - motor HTD pulleys with a hex bore instead of the Kraken spline;
  - roller tubes, drum tube and sleeve, which are stock cut to length (modelled, with materials).
- **Not yet placed:** Limelight 4 ×2, hex collars and spacers.
