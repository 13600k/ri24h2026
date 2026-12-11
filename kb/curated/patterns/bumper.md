<!-- kb: {"kind": "bumper", "references": [{"robot": "4946-2026"}, {"robot": "frcdesign-1e-bumpers"}, {"robot": "469-2026"}]} -->
# Bumpers

## What it is

Pool noodles on a plywood backing, in team-colour fabric, wrapped around the frame perimeter. They're mounted so they come off quickly. The rules (height zone, ground clearance, cutouts) change every year, so the numbers come from the current game manual.

## Typical parts

- **Backing:** a 3/4" plywood strip with pool noodles. Older manuals specified two 2.5" noodles on a 5" tall backing; check the current year's.
- **Mount brackets:** 3/16" aluminium brackets on the frame with slots, taking threaded studs on the bumper, plus pins or latches.
- **CAD:** a block model swept along the frame outline in its own Part Studio and assembly, derived from the main layout sketch.

## Dimensions seen

- Layout: about 3/4" ground clearance and a 1/4" gap to the frame (frcdesign 1E); 469-2026 (team reference) parametrised ground clearance as a master variable (1.75" in V16).
- 4946-2026 followed its half-circle frame with a D-shaped bumper and extended the hopper 1.125" past the bellypan with plexiglass sheets on the bumpers.

## Fit checklist

- The bumper sits in the year's height zone and ground clearance at every corner, including over the modules.
- Corners are fully covered; any cutout (for a climber or intake) follows the manual.
- Mount studs land on frame rails or brackets with a clear path to slide the bumper on and off.
- Intake and other mechanisms clear the bumper top and corners when deployed and stowed.

## Reference robots

- **frcdesign Stage 1E bumpers and bumper mounting** (https://frcdesign.org/learning-course/stage1/1e/exercise4/).
- **4946-2026:** D-shaped bumper on a half-circle frame (`bumpers-*`, `main-top` shots).
- **469-2026 (team reference, not best practice):** bumper parameters in masterVariables.
