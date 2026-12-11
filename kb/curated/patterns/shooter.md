<!-- kb: {"kind": "shooter", "references": [{"robot": "4946-2026"}, {"robot": "frcdesign-2a-shooter"}, {"robot": "3005-2024"}]} -->
# Flywheel shooter

## What it is

One or more flywheels that grip a game piece against a hood or second wheel and launch it. A separate feeder stage hands pieces in one at a time. Accuracy comes from consistent compression, enough wrap (contact time) and a rigid structure.

## Typical parts

- **Flywheel wheels:** low-compression and grippy: Stealth, solid roller or Colson, 3–4" diameter, on 1/2" rounded hex.
- **Motors:** two Kraken X60s, usually close to 1:1 through HTD 5 mm belts with 12 T spline pulleys.
- **Feeder:** a compliant wheel or a belt set ahead of the flywheel; sticky game pieces need both sides powered.
- **Side plates:** 1/4" polycarbonate or aluminium, spaced by standoffs that also carry cameras and ball guides; the plates mount to the drive rails.
- **Hood or backing:** a polycarbonate sheet or foam backing sets the compression; the compression is tuned by prototyping.

## Dimensions seen

- Flywheel diameter: 4" (frcdesign 2A reference design); 3" Stealth 50A (4946-2026).
- Plate thickness: 1/4" polycarbonate side plates (frcdesign 2A).

## Fit checklist

- Compression is fixed by design: the hood or second-wheel gap is dimensioned from the game piece, not eyeballed.
- The flywheel shaft runs in bearings in both side plates, and the plates are tied by at least three standoffs.
- The feeder sits upstream of the flywheel and hands pieces in one at a time; nothing touches the piece between feeder and flywheel except the guides.
- Motors and belts sit outboard or below, out of the piece path; belt centre distances come from stock belt sizes.
- The exit path clears the robot's own structure (upright, cameras, turret ring) at every hood angle.

## Reference robots

- **4946-2026.** The flywheel sits inside the turret tower (`v5-0-assembly-main-*` shots): 3" Stealth wheels on two Kraken X60s, fed from the hopper by the GAv3 feeder.
- **3005-2024 ("SURGE").** A pivoting box launcher: two large side plates tied by holed-tube cross-members, two flywheel stacks side by side on split shafts, each with its own outboard motor and belt. The pivot is low at the rear, chain-driven to large plate sprockets on both sides. Study shots: `3-launcher-*`, `4-pivot-*`, `main-right`.
- **frcdesign Stage 2A basic shooter** (https://frcdesign.org/learning-course/stage2/2a/introduction/): 4" roller wheels, 1/4" polycarbonate plates and a single compliant feeder wheel.
