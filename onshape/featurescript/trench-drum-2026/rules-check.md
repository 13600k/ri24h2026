# REBUILT 2026 rules check (before CAD)

Sources: frcmanual.com/2026/robot-construction-rules-(r) (Section 8), frcmanual.com/2026/arena (Section 5), and the official field drawing GE-26100 "BUMP" sheet 2 of 2 (https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/2026-field-dimension-dwgs.pdf, PDF page 20, REV B, 12/10/2025; drawing tolerance .XXX = +/-0.250 in, 15 deg +/-5 deg). Checked 2026-12-14.

## Numbers

| Item | Value | Citation |
|---|---|---|
| Starting size | perimeter <= 110.0 in, height <= 30 in | R104 (8.1) |
| Vertical extension | total height <= 30.0 in, measured as if resting on a flat floor, perpendicular to the perimeter polygon | R107 (8.1) |
| Horizontal extension | <= 12 in beyond vertical projection of ROBOT PERIMETER | R105 (8.1) |
| One-side rule | may extend over only 1 side at a time; extension may not reach outside that side's projection; round perimeter = infinite sides; exceptions: BUMPERS, minor protrusions (R101), MOMENTARY inconsequential extensions | R106 (8.1) |
| Extension vs bumper | extensions may not lift BUMPERS out of the BUMPER ZONE (carpet, BUMPS, TOWER BASE) | R108 (8.1) |
| BUMPER ZONE | "padding (R402-A) supported by backing (R402-B) **entirely filling** the BUMPER ZONE, a space between 2.5 in and 5.75 in from the floor"; relative to the surface the robot is driving on; tipping out of the zone is not a violation | R405 (8.4) |
| Padding | >= 2.25 in deep, >= 4.5 in tall; solid pool noodle/backer rod, PE closed cell 1.5-3.0 lb/ft3, EVA closed cell 2.0-6.0 lb/ft3, or foam floor tiles | R402-A (8.4) |
| Backing | >= 4.5 in tall, supports the padding (not cantilevered except corners) | R402-B (8.4) |
| Cover / fastening | cloth over all outward, upward, downward padding faces; rigid fastening system (no hook-and-loop, tape, cable ties) | R402-C, R402-D (8.4) |
| Bumper extent | bumper <= 4.0 in from perimeter | R403 (8.4) |
| Hard parts | hard parts <= 1.25 in out from perimeter; padding >= 2.0 in beyond any hard part; no limit inside the perimeter | R404 (8.4) |
| Corners | uncompressed padding >= 2.25 in from the corner, no gaps; mitred cloth-covered segments do not count | R406 (8.4) |
| Gaps | < 1.25 in OK if corners filled; one larger gap OK if >= 5.0 in each side of each corner covered; arcs: no gap > 1.25 in | R401 (8.4) |
| BUMP | 73.0 in wide, 44.4 in deep, 6.513 in tall; 0.5 in HDPE ramps at 15 deg, one sloping to NEUTRAL ZONE, one to ALLIANCE ZONE | 5.5 |
| BUMP profile | **Peaked**: two 15 deg ramps meeting at a crest in the middle, no flat top (GE-26100, sheet 2) | GE-26100 |
| TRENCH | 65.65 in wide, 47.0 in deep, 40.25 in tall; clearance under arm 50.34 in wide x 22.25 in tall; arm locked horizontal during the match | 5.6 |

### R405 answer (bumper top and bottom)
Wording is "entirely filling", so the padding/backing must cover the whole 2.5-5.75 in band. It is not enough to sit inside it. With padding 4.5 in tall (R402-A minimum, taller is allowed):
- bottom edge b must satisfy b <= 2.5 in and b + 4.5 >= 5.75 in, so b is 1.25 to 2.5 in, and the top is b + 4.5 = 5.75 to 7.0 in.
- Recommendation for flat carpet: **bottom 2.0 in, top 6.5 in** (0.5 in margin at the bottom edge against the 0.25 in inspection tolerance, and 0.75 in at the top). Do not put the bottom edge at exactly 2.5 in.
- R108/G410: keep the bumper in the zone on the BUMP too.

### BUMP geometry (GE-26100 sheet 2)
- Overall plastic footprint 44.40 in, so each ramp covers 22.20 in horizontally; crest 6.51 in above the floor (6.56 in to the bounding-triangle virtual sharp, 48.93 in long, 24.47 in per half).
- The ramp toe sits 0.61 in above the floor (the ramp lower edge is lifted), so tan(15 deg) x 22.2 = 5.95, plus 0.61 = 6.56 (consistent).
- The 5.5 text and manual figure do not give ramp length or flat-top length; derived from the drawing: ramp horizontal length 22.2 in (plastic footprint) or 24.47 in (virtual sharp), flat-top length 0.

## Bump clearance for W = 21.75 in

Assumptions: robot is level (frame bottom parallel to floor), wheel contact points are W apart and the robot is centred on the crest (symmetric, worst case for the belly), ramp is a sharp peak at height H = 6.513 in, slope 15 deg, wheels treated as points on the slope (wheel radius shifts contact point slightly, ignored), belly is flat the full length between wheels, belly clearance c is measured from the wheel contact plane to the lowest frame point.

- Each wheel is x = W/2 from the crest, so it rides at height H - (W/2) tan(15 deg).
- Belly height = H - (W/2) tan(15 deg) + c. It must clear the crest H:
  **c >= (W/2) tan(15 deg)**
- W = 21.75: 10.875 x 0.26795 = **2.91 in** (plus a 0.25 in tolerance margin gives about 3.2 in).
- Check: wheels at 6.513 - 2.914 = 3.60 in; belly at 3.60 + c.
- Consequence: a standard ~2 in belly clearance would touch the crest by about 0.9 in if the robot stayed level. A real robot pitches, so this is a conservative bound. The general form for any wheelbase is c = (W/2) tan(theta); it does not depend on H. For W >= 2 x 22.2 = 44.4 in the wheels are on the floor on both sides, and the requirement becomes c >= H.
- Frame ends also need approach: the front/rear frame edge (and bumper bottom at 2.0 in) meets the ramp; bumper bottom at distance d from the wheel contact must clear the ramp height too.

## Corrections to KB facts

None required. Optional refinements:
- rebuilt-2026-bump: add that the profile is peaked (no flat top), ramps 22.2 in horizontal each, toe 0.61 in above the floor, source GE-26100.
- rebuilt-2026-bumper-zone: state explicitly that R405 says "entirely filling" (so bottom <= 2.5, top >= 5.75).
- Not re-checked here (not requested): the R102 overhang wording and the 0.25 in inspection tolerance.
