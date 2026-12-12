<!-- kb: {"kind": "swerve", "references": [{"robot": "2910-2023"}, {"robot": "4946-2026"}, {"robot": "469-2026"}]} -->
# Swerve drivebase

## What it is

Four COTS swerve modules (SDS MK4i/MK4n/MK5n, WCP X2, REV MAXSwerve, Thrifty, TheNiftyBot MK4.5n) at the corners of a box-tube frame. A bellypan squares the frame and doubles as the electronics board. The chassis size is a master variable that everything else is laid out from.

## Typical parts

- **Frame:** 2x1 or 1x1 box tube with 1/8" walls on the outer rails, plus cross members where loads come in. 2x1 rails stand on edge, 2" tall with the 1" face up and the hole pattern on the tall faces (kyle-dumper `dtn1000-iso`, 3005-2024 `1-drivetrain-front`).
- **Bellypan:** 1/16"–0.090" aluminium, pocketed (saving 3–4 lb) with pre-drilled holes for every electronic part.
- **Modules:** COTS swerve, each with a drive motor (Kraken X60) and a steer motor (Kraken X44/X60). Insert the modules, motors and electronics from FRCDesignLib; never model them.
- **Electronics on the bellypan:** PDH/PDP, roboRIO, CANivore, Pigeon 2, breakers; the battery sits low and central.
- **Bumper mounts:** brackets with slots that take studs on the bumper.

## Dimensions seen

- Module-to-module chassis 29" × 25" (469-2026 masterVariables; team reference, not best practice).
- Half-circle frame of 16.375" radius tapering to a 30" straight edge, on MK5n in the low gear setting (4946-2026 binder).
- Frame tube wall: 1/8" (2910-2023).

## Fit checklist

- Modules sit fully inside the frame corners; the wheels and the module tops clear the bumpers and frame rails through a full steering rotation.
- The bellypan has mounting holes for every electronic part, and the frame rails near the PDH have grommeted wire holes.
- The battery is low and central, with a strap path and a clear lift-out direction.
- Bumper mounts line up with the bumper's backing, and the bumper ground clearance matches the year's manual.
- Cross members leave room for the mechanisms' motor and wire drops.
- The 2x1 rails stand on edge (2" tall, 1" face up), not flat.
- Modules, motors, electronics and the battery are FRCDesignLib inserts; tubes, bellypan and brackets carry a material (6061-T6 aluminium).

## Reference robots

- **2910-2023** (frcdesign writeup, https://frcdesign.org/mechanism-examples/drivebase/swerve/2910_2023_dt/): MK4i, a pocketed bellypan, 1/8" box tube, and a brass rail for weight distribution.
- **4946-2026:** half-circle MK5n base carrying a 10" rotor bearing and slip ring (`drivetrain-*` shots).
- **469-2026 (team reference, not best practice):** chassis set from masterVariables (chassisWidth, chassisLength, bumperGroundClearance), studied from version "V16 post troy".
