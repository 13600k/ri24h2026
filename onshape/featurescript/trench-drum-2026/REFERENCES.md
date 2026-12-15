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
| Intake pivot drive coaxial: X60 and cycloidal at the left end of the pivot | No room beside the front modules for a chain drive; 6800 drives its pivots through TTB cycloidals | Fuel lane over the drive housing is a dead section |
| Front roller and feeder motors inline at roller ends | 9470 drives its intake rollers with X60s at the front corners | The outer 3 in of those rollers is undriven |
| Shoot backward over the robot's back | Motors fit only behind the drum; 9470's drum motors sit at the back | Driver aims with the back toward the HUB |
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
- **Intake swing:** reach 11.04 in past the frame; bumper clearance 0.71 in.
- **Hood at 40°:** the lower edge clears FUEL by 3.18 in, and the shot clears the hood motor by 0.44 in.
- **Hood at 60°:** the lower edge clears FUEL by 0.57 in, and the shot clears the hood motor by 1.91 in.
- **Drum entry:** FUEL is pinched 0.01 in by the second feeder roller, and 0.37 in by the drum and hood.
- **BUMP:** the belly is 0.78 in off the floor against the 2.91 in needed to straddle level, so it scrapes across on the HDPE skids.
- **Capacity (rough):** 14 FUEL stowed, 24 deployed.
- **Block mass:** 93.5 lb without battery and bumpers (target 112, limit 115).

### Deviations

- **Capacity** is below 9470's (20+ plus 12 staged). This is the main weakness to review.
- **The ball climbs about 50°** from the front intake roller to the roller over the bumper. Prototype it.
- **Qwen triage of the front and top shots:** no real findings. It misread the TRENCH reference plate as a floating part.

## COTS still to import

Task 6 is resolving them.
