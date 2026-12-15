# Trench Drum 2026: robot assembly BOM summary

Source: the Robot assembly's flattened BOM (columns Name, Material, Mass), exported with the BOM panel's "Export to CSV" in the browser (0 API calls). 156 BOM rows. Totals were summed from the CSV with a script; Qwen's condensed numbers were wrong (it reported 0.00 lb and no unmaterialled rows), so they were not used. Qwen's motor counts (13 and 5) did agree.

## Mass

| Quantity | Value |
|---|---|
| Total (all 156 rows, quantity x mass) | 105.08 lb |
| Battery (Robot Battery ES17-12) | 12.89 lb |
| Bumpers (backing, padding, brackets, front and back) | 11.55 lb |
| **Without battery and bumpers** | **80.65 lb** |
| Cap / plan target | 115 lb / 112 lb |
| Margin to the 112 lb target | 31.4 lb |

The 80.65 lb is under the target, but it is not the whole robot. Not yet modelled: wiring, fasteners in the Part Studios, chain and belt tensioners, coatings, and the two MAXPlanetary gearbox mounting plates. "Simplified PDH" has no mass value (counted as 0). The Mass and section properties tool was opened but the instance selection would not take all 11 instances, so the BOM sum is the number to use.

## Motors (from the BOM)

- Kraken X60: 13 (rows 30, 84, 85, 116 to 121 are 9 single rows, plus 4 in the SDS MK5n rows). Matches the expected 13.
- Kraken X44: 5 (1 hood, plus 4 steering in the SDS MK5n rows). Matches the expected 5.
- Total 18, no difference.

## Rows with no material or no mass

All of these come from FRCDesignLib (the library parts carry a mass but no Onshape material, shown as "- None -"). None of the parts we modelled lacks a material.

- Robot Battery ES17-12 (12.89 lb), 120A Main Breaker (0.24 lb), Robot Radio VH-109 (0.4 lb)
- Simplified PDH: no material and no mass value
- 13 Kraken X60 rows/quantities (WCP-0940, 1.2 lb each) and 5 Kraken X44 (WCP-0941, 0.75 lb each)
- MAXPlanetary Vortex Input Plate x2, 3:1 Slice x6, Output Slice x2 (REV)

## Modelled by us vs FRCDesignLib

- Modelled by us (FeatureScript Part Studios, each with a material): rails, bellypan, BUMP skids, bumper backing, padding and brackets, floor and pivot plates, ramp, hopper walls and ties, intake arms and ties, shooter side plates, drum tube, sleeve, hubs, flywheel, hood plates, motor plates, standoffs, rollers and axles. Belts (neoprene) and the 1/2 in hex and round shafts (named "(placeholder: Robot Shaft)") also come from our code or premade features.
- FRCDesignLib (linked public documents, part numbers present): battery, breaker, radio, Kraken X60 and X44, rounded-hex flanged bearings, 15t pulley (WCP-1420), 10t spur gear (WCP-0750), the "Part 1" aluminium 6061 spacers and plates that come with the pulleys, 4x SDS MK5n modules (turret, wheel, L plate, spacers, screws) and 2x MAXPlanetary (REV) gearboxes, plus their McMaster and REV screws.

## What looked wrong

- The Robot assembly's five Part Studio instances were all fixed (the first fix is the anchor, the other four are fixed too). Onshape shows a warning triangle on each, which is expected.
- The four SDS MK5n modules were fastened to the four Drivetrain corner mate connectors. A module's own origin sits at its corner and the body extends into one quadrant, so each needed a different rotation (reorient secondary axis presses in the Fasten dialog) to sit inside the frame: 0 presses at the front-right corner (+X, -Y), 1 at front-left, 2 at rear-left, 3 at rear-right. In the top view all four modules now sit inside the frame corners. The front-left module is also configured Side B and the others Side A (a leftover from a test; no visible effect on placement).
- The two MAXPlanetary (REV) gearboxes are now fastened. Each has an instance-origin mate connector fastened to a mate connector picked on a plate bore: the intake gearbox to the circular edge of the pivot hole on the left floor and pivot side plate's inner face, the hood gearbox to the connector at the hood bore on Shooter side plate R's inner face. Flipped so each 2.25 in body sits inboard of its plate (intake x from -12.0 toward -9.75, hood x from 12.0 toward 9.8), centred on the bore axis in the side view. Not yet checked: that the MAXPlanetary origin's Z really is the output shaft direction (the connector Z points outward, -X intake and +X hood) and no interference check was run against the Krakens and bearings.
- Bumpers are a solid ring 4.5 in high (2.0–6.5 in) with no gap at the wheels in the iso view; nothing obviously wrong, but check the bumper-to-wheel clearance later.
