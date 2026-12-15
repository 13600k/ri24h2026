# Trench Drum 2026: design

Date: 2026-12-14. Onshape: "Trench Drum 2026" in "Claude FRC Robots" (`robots.trench-drum-2026` in `onshape/registry.json`).
Plan: `~/.claude/plans/robot-cad-practice-create-dazzling-lollipop-*.md`.

## Intent

This is robot CAD practice. The user asked for a 2026 FRC robot designed in a new document, using what the agent has learned:
- the REBUILT manual facts;
- 14 studied 2026 robots;
- the curated patterns (swerve, intake, indexer, shooter, bumper, high-fidelity block CAD);
- the user's 2026-12-11 review of Test Robot: import COTS from FRCDesignLib, give every modelled part a material, stand 2x1 rails on edge.

Success means the CAD looks and fits like human REBUILT CAD, and its numbers trace to the manual and the studied robots.

The user left the archetype and the climber to the agent.

## Goals, non-goals, anti-goals

**Goals:**
- A complete scoring robot: swerve, an over-bumper intake, a hopper and roller floor, and a full-width drum shooter with an adjustable hood.
- It always fits under the TRENCH.
- A block CAD with fit checks in code, then subsystem Part Studios in robot coordinates, inserted whole into one assembly.

**Non-goals for v1:**
- a climber (only a reserved volume);
- wiring runs;
- fasteners.

**Anti-goals** (failure even if it regenerates):
- modelled COTS;
- parts without a material;
- rails lying flat;
- numbers that contradict the manual;
- anything over 21.75 in, or past the frame perimeter in the start configuration.

## Constraints (rules-check.md, checked against the manual)

| Rule | Value |
|---|---|
| Perimeter (R104) | ≤ 110 in (27 in square frame: 108 in) |
| Height cap (R107; TRENCH 5.6) | 30 in overall; this design holds itself to 21.75 in, 0.5 in under the TRENCH's 22.25 in |
| Extension (R105, R106) | ≤ 12 in past the perimeter, one side at a time |
| Bumpers (R402–R406) | must fill 2.5–5.75 in entirely; this design runs them 2.0–6.5 in, with 3/4 in plywood and 2.5 in padding (3.25 in deep, under the 4 in limit) |
| BUMP | peaked: 15° ramps, 6.51 in crest, no flat top. A level 21.75 in wheelbase would need 2.91 in of belly clearance, but low robots scrape across at full speed (the user, 2026-12-14). So the belly carries HDPE skids and nothing hangs below the pan |
| FUEL | 5.91 in foam balls |

## Approaches considered

**1. Trench drum shooter (chosen).** A low robot with:
- a slapdown intake;
- a roller floor;
- a full-width fixed drum shooter with a hood that turns about the drum on arc racks.

It is modelled on 9470, 6800, 2910 and 316, and on kyle-dumper for the block CAD. It has the most references of any group and is the simplest design that competed at a high level.

**2. Turret plus dye rotor** (1987, 4946, 604, 1706). It shoots on the move, but it is far more complex: a ring bearing, a slip ring or coaxial drive, and a centre column.

**3. Roller floor plus turret** (359, 469). A middle path, with fewer references.

## Decisions (the agent's calls)

**Coordinates.** Vehicle coordinates: origin on the floor at the robot centre, +Z up, front −Y, robot right +X.

**Master variables.** They live in `layout.fs` as exported constants. Each subsystem file imports it with `Layout::import`, a same-document import.
- Onshape updates the import version itself when `layout.fs` changes (the Task 4 spike).
- `onshape_push.mjs` syncs the version from the live editor before pushing, and writes it back to the repo file.

**Frame.**
- 27 in square, 2x1x1/8 6061 rails on edge.
- 0.090 in bottom-mounted bellypan, with HDPE skids under the centre line.
- Swerve from FRCDesignLib: SDS MK5n preferred, Kraken X60 drive and X44 steer.

**Intake.**
- Slapdown pivot at (y −12.25, z 8.5) in, just above the front modules; the pivot roller hands FUEL to the floor.
- Arm rollers sit at FUEL centre height in front (2022-style: the ball climbs over the front roller) and over the bumper corner.
- Stowed, the front roller stands straight above the pivot and the stowed intake closes the hopper's front.
- The arms are 1/4 in SRPP (9470).
- The pivot is driven by an X60 and a MAXPlanetary coaxial with it (after 6800's coaxial pivot reducers), the gearbox bolted to the left floor plate by its face pattern; the rollers by an X60 inline at the front roller's left end (9470), with stock 60T belts to the other two. Acetal hard stops near the pivot set the deployed and stowed angles.
- Swing reach is 11.04 in; bumper clearance is 0.86 in (with the measured MK5n).

**Hopper.**
- Polycarbonate walls 24 in apart, four FUEL across.
- Sliding wall sections move out 6.5 in with the intake (9470, 316).

**Roller floor.**
- The intake's pivot idler roller hands FUEL to a polycarbonate ramp over the front modules, then three 2 in floor rollers 62.5 mm apart (stock 45T belts) on a line sloping down toward the shooter, the last driven by an inline X60.
- An X60 inline at the last roller.
- Electronics and the battery sit under the floor.

**Shooter.**
- A 4 in drum, 23.75 in long, with its axis at (y 8, z 13.5) in.
- FUEL enters at the drum's front, low (140°), from two feeder rollers, and rides up the front under the hood, compressed 0.375 in (9470).
- It leaves backward, over the robot's back, at the hood's exit angle.
- The hood turns about the drum axis, with an exit angle of 40–60°: its outboard plates pivot on the drum shaft (a bearing in each plate's hub). An X44 on a MAXPlanetary, bolted to the right shooter plate behind and above the drum, drives a WCP 10T 10 DP pinion on a 75T arc rack cut into the right hood plate only (a planetary cannot pass a shaft through to the other side).
- Four drum X60s sit inboard behind the drum, belted outboard.
- A brass flywheel on a jackshaft adds inertia (9470, 2910 and 6800 all have one).

**Climber.** A reserved volume behind the drum, left of centre.

**Mass.**
- Block estimate: 93.5 lb without battery and bumpers.
- The detail target is ≤ 112 lb; the studied REBUILT robots are 108–112.

## Delegation (the user's request)

- **The agent (Opus):** the design and all FeatureScript.
- **Sonnet:** browser chores, the manual check, push tooling, COTS look-ups, the assembly and the reviews.
- **Qwen:** screenshot triage and drafting. It costs no usage.

The browser is one resource with one holder at a time.

## Known weaknesses (for review)

- **Capacity misses the plan's 40-FUEL target.** The rough estimate is 14 FUEL stowed and 24 deployed, plus a couple staged at the feeder; 9470 holds 20+ plus 12 staged. Under the 21.75 in cap, the stowed intake takes the front 5.5 in of the hopper and the drum and hood the back 9 in. The next iteration should lengthen the moving walls or let the deployed hopper overhang the intake (ruled in REFERENCES.md).
- **Climbing the intake.** The ball climbs about 50° from the front roller to the roller over the bumper. Prototype it; an extra roller or a top guide may be needed.
- **Hood range.** It is limited to 40–60° by the FUEL entry under the hood's lower edge.
- **No side wall over the feeder.** The hopper walls end at y −1 in; from there to about y 6 in, FUEL staged at the feeder is held only by the shooter plate's sloping front edge (up to centre height) and the hood sheet above. Add a polycarbonate cheek on each plate if FUEL spills there.
- **Module numbers are measured, with ±0.2 in uncertainty.** Frame bottom 1.75 in, footprint 6.1 in and top 6.2 in come from the FRCDesignLib MK5n (Task 6). The cross tube, the floor plates and the shooter plates clear the module tops by 0.25 in, so a module swap must re-run the fit checks.

## Left to the builder

- Fasteners, wiring runs and pocketing patterns.
- Exact belt and chain sizes: set from stock lengths with the premade generators.
