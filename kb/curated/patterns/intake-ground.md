<!-- kb: {"kind": "intake-ground", "references": [{"robot": "4946-2026"}, {"robot": "frcdesign-2c-slapdown"}, {"robot": "3005-2024"}]} -->
# Ground intake (over-bumper roller intake)

## What it is

A full-width set of rollers that reaches over the bumper to the floor and pulls game pieces into the frame. It is usually on a pivoting ("slapdown") arm that stows inside or just above the frame perimeter. Its only job is to get the piece inside the robot; centring and serialising happen afterwards, inside the frame.

## Typical parts

- **Rollers:**
  - compliant wheels (2–2.25" diameter, 35A–50A) packed along 1/2" rounded-hex shafts; 4946 uses 10 across;
  - or dead-axle rollers (polycarbonate or aluminium tube with printed or bearing end caps) that double as standoffs between the arms.
- **Arm and side plates:**
  - 1/4" polycarbonate or SRPP outside the frame, because aluminium bends there;
  - aluminium for secondary plates that only locate axles.
- **Roller drive:**
  - one Kraken X44/X60 or NEO at a small reduction (about 1.5–2:1), through 20 DP gears and HTD 5 mm belts (9 mm wide);
  - roller surface speed of at least 2x the robot's top speed.
- **Pivot drive:**
  - a planetary plus a chain or belt stage, about 30:1–42:1 in total;
  - one cross shaft drives both arms so they can't twist.
- **Bearings and retention:**
  - FR8ZZ-style 1.125" OD flanged hex bearings in both plates for every shaft;
  - shaft-end screws or collars;
  - bearing retention plates where a bearing can't be flanged in.
- **What is COTS and what is made** (4946-2026 BOM): the compliant wheels, rounded-hex shafts, FR8ZZ bearings, HTD pulleys and belts, gears, planetary, motors, spacers and fasteners are all FRCDesignLib inserts. The team models only the plates, the drop bar, hard stops and brackets, and gives each a material.

## Dimensions seen

- Roller shaft length ≈ frame width minus about 2": 28.125" shafts behind a 30" straight front edge (4946-2026).
- Wheel diameter: 2.25" compliant (4946-2026); 2" Stealth on the feeder side.
- Pivot reduction: 42:1 in the frcdesign reference design (16:1 MAXPlanetary × 12:48 sprocket).
- Last roller: on a fixed plate inside the frame, which keeps the pivot low (frcdesign 2C).

## Fit checklist

- Deployed, the rollers reach the floor contact point of the game piece; stowed, nothing protrudes past the frame perimeter beyond what the rules allow.
- The arm clears the bumper top and corners through the whole swing (check the side view at 3–4 angles).
- Every roller shaft is supported at both ends, in plates that are tied together by standoffs or dead axles.
- Both arms are driven from one cross shaft, or a stiff connection ties them together.
- The roller drive sits outboard of a side plate, clear of the game-piece path, with the belt tension set by stock belt sizes.
- Wheels, shafts, bearings, pulleys and the planetary are FRCDesignLib inserts, not modelled cylinders; arm plates are polycarbonate and other plates 6061-T6, set as materials.
- Hard stops exist for stowed and deployed positions; the motor and wiring path stays clear of the swing.
- The game-piece path from roller contact to the indexer has no ledge or gap smaller than the piece.

## Reference robots

- **4946-2026 (Houston finalist).** Full-width compliant-wheel rollers on 28.125" shafts with wolf-logo side plates and a drop bar; Kraken X44s through 20 DP gears and HTD belts. Study shots: `intake-v3-iso`, `intake-v3-front`. Run `kb.py robot 4946 2026`.
- **frcdesign Stage 2C slapdown intake** (https://frcdesign.org/learning-course/stage2/2c/introduction/). Reference design: three dead-axle rollers, 1/4" polycarbonate main plates on 2x1 tube with nut strips, and a 42:1 pivot.
- **3005-2024 ("SURGE").** A full-width under-bumper intake feeding a polycarbonate tunnel through the bellypan; the electronics plate is raised over the tunnel. Study shots: `2-intake-*`, `1-drivetrain-iso`. The High Fidelity Block CAD talk slides show the same robot as blocks (`kb.py search "3005 intake block CAD"`).
