# Test Robot: references used

Test Robot is a sandbox, not a real design. These notes record which human CAD each feature was modelled from, and where the model still differs from it.

## intake.fs: "Ground intake" (Part Studio "Intake")

Brief: `uv run scripts/kb.py brief intake-ground` (2026-12-11).

### References

| Reference | Used for |
|---|---|
| Pattern `kb/curated/patterns/intake-ground.md` | Layout: full-width rollers, slapdown arm, 1/4" polycarbonate outside the frame, bearings in both plates, ~2:1 roller drive |
| 4946-2026 study shots `intake-v3-iso` and `intake-v3-front` | Compliant wheels: 10 across a 2.25" roller; full-width proportions |
| 3005-2024 study shots `2-intake-iso` and `4-pivot-iso` | Chain-driven pivot with a large driven sprocket; plates tied by tube cross-members |
| frcdesign Stage 2C (slapdown intake) | Pivot reduction (#25 chain 12:48 after a planetary); dead-axle and tube rollers that stiffen the arms |
| Fact `bumper-clearance-and-gap` | Bumper envelope: 3/4" floor clearance and 1/4" gap to the frame |
| kyle-dumper block CAD (`tab-big-dumpy-block-cad-*`) | Workflow: lay out the moving group and the rule limits first, then detail |

### Layout decisions

- **Robot coordinates match drivetrain.fs.** The frame is 27" square on 2x1 rail.
- **Pivot.** The pivot axis sits 1.5" behind the frame's front face and 9" above the frame bottom.
- **Front roller.** Deployed, it sits 7" ahead of the frame and 3.5" above the floor.
- **Top roller.** It sits over the bumper's top front corner.
- **Pivot roller.** The roller drive passes through the pivot axis on a 2" tube roller, so the roller belts never change length.
- **Fit check in code.** The feature fails with an error if:
  - the deployed arm comes within 0.25" of the bumper envelope (current: 0.54"); or
  - the stowed arm (126° rotation) sticks past the frame perimeter.

  The stowed top is about 21.8" above the floor.
- **Arms tied together.** A 2x1x1/16 cross tube, drilled with the premade Tube Converter, joins the arms.
- **Premade features used.**
  - Tube Converter: the cross tube.
  - Belt & Pulley Gen: three HTD 5 mm belts, 12:24 from the motor, then 24:24 and 24:24.
  - Belt & Chain Gen: the #25 pivot chain.
- **Motors.** Both are Kraken X60 placeholders from the COTS catalog. The brief's references use an X44 for rollers, but no X44 is catalogued.

### Checklist comparison (screenshots in `screenshots/test-robot/intake/`, gitignored)

| Checklist item | Status |
|---|---|
| Rollers reach the floor contact point; nothing past the perimeter when stowed | Pass: fit check in code |
| Arm clears the bumper through the swing | Partly checked: deployed (0.54") and stowed are checked in code; intermediate angles are not |
| Every roller shaft supported at both ends in tied plates | Pass: bearings in both arm plates, plus the cross tube |
| Both arms driven together or stiffly tied | Pass: cross tube. The chain drives one side only |
| Roller drive outboard of a side plate, clear of the piece path | Belts: pass, outboard on the right. **Deviation:** both motors sit inboard of the pivot plates (X 7–11.5"), high and behind the pivot, but still inside the path's width |
| Hard stops for stowed and deployed | **Missing:** none modelled |
| No ledge or gap in the path to the indexer | **Not modelled:** there is no ramp or indexer behind the pivot roller |
| Bolts reachable, belts tensionable | **Not modelled:** no fasteners or tensioners (block-level CAD) |
| Every bearing captured | Partly: bearings fill the plate bores, with no flanges or retention |
| Proportions match the references | **Deviation:** the wheel span is 22.5" of a 27" frame (83%), against 4946's 28.125" of 30" (94%), because the pivot plates sit between the arm plates and the rollers |
| Polycarbonate looks like polycarbonate | **Deviation:** the translucent appearance did not apply; the plates render in the default colour |

### Assumptions to check before reusing this

- Frame bottom 1" above the floor (feature parameter). This is not from the KB; take it from the module datasheet.
- The bumper section, 3.5" deep and 5" tall, is assumed. The game manual sets it each year.
- The game piece is not specified. The front roller height (3.5") and wheel choice suit a mid-size piece and need retuning per game.

### Next iteration

- Pocket the pivot and arm plates. Use the premade Part Lighten; the references (4946, Kyle) are heavily pocketed.
- Add hard stops and a polycarbonate ramp from the pivot roller to the indexer.
- Move the pivot plates outboard of the arms to widen the rollers.
- Add a swing check at intermediate angles.

## Design review 2026-12-11 (user)

The user reviewed both Part Studios. These are known deviations; they were **not applied** to Test Robot. They now live in the KB as facts in `kb/curated/facts/cad-practice.json`, the brief's generic checklist, and the skill's COTS and materials rules.

| Finding | Where | What a new design does instead |
|---|---|---|
| More parts modelled than imported | `intake.fs`: compliant wheels, bearings, the planetary (a cylinder), the pivot tube roller; HTD pulleys came from Belt & Pulley Gen | Insert them from FRCDesignLib (the 2.25" compliant wheel, hex shaft, FR8ZZ bearing, pulleys and planetary all exist there), in code or into the subsystem's Assembly |
| Drive rails lie flat (2" face up) | `drivetrain.fs`: the Tube Converter blank is 2" wide by 1" tall | 2x1 rails stand on edge, 2" tall with the 1" face up. This model predates the robot studies |
| No materials on modelled parts | both files set only names and appearances | `setProperty(... PropertyType.MATERIAL ...)` on every modelled part: 6061-T6 plates and tube, polycarbonate arm plates |

### COTS still to import

- 2.25" compliant wheels (18), 1/2" rounded-hex shafts, FR8ZZ flanged bearings, the pivot planetary, and the Kraken X44 for the rollers.
