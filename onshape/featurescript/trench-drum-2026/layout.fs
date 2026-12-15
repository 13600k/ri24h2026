FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");

// Layout and block CAD for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Block CAD".
// Source of truth: onshape/featurescript/trench-drum-2026/layout.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
//
// The exported constants below are the robot's master variables. Every subsystem file imports this studio
// (Layout::import, same document) and takes its numbers from here, so the detail follows the block CAD.
// Workflow: kb/curated/patterns/workflow-high-fidelity-block-cad.md (3005, kyle-dumper): one colour-coded, ALL-CAPS block per
// subsystem or moving group, with the rule envelope and fit checks in code. Rule numbers: rules-check.md beside this file.
//
// Vehicle coordinates: origin on the floor at the robot centre, +Z up, front of the robot = -Y, robot right = +X.
// Side-view points are 2D vectors (y, z). Side-view angles (theta) are measured from +Z toward the front (-Y):
// polar(c, r, theta) = (c.y - r sin theta, c.z + r cos theta).

// ---------- Rules (rules-check.md) ----------
export const PERIMETER_MAX = 110 * inch;          // R104
export const TRENCH_CLEARANCE = 22.25 * inch;     // 5.6, under the TRENCH arm
export const HEIGHT_CAP = 21.75 * inch;           // design cap: 0.5 in under the TRENCH, at all times
export const EXTENSION_MAX = 12 * inch;           // R105, one side at a time (R106)
export const BUMPER_ZONE_LOW = 2.5 * inch;        // R405: the bumper must fill 2.5-5.75 in entirely
export const BUMPER_ZONE_HIGH = 5.75 * inch;
export const BUMPER_PAD_MIN_H = 4.5 * inch;       // R402
export const BUMPER_MAX_DEPTH = 4 * inch;         // R403
export const BUMPER_HARD_MAX = 1.25 * inch;       // R404
export const BUMP_HEIGHT = 6.513 * inch;          // 5.5, peaked (GE-26100)
export const BUMP_ANGLE = 15 * degree;

// ---------- Game piece ----------
export const FUEL_D = 5.91 * inch;                // 5.10.1

// ---------- Frame and swerve ----------
export const FRAME_SIZE = 27 * inch;              // square: 108 in perimeter
export const FRAME_HALF = FRAME_SIZE / 2;
export const RAIL_W = 1 * inch;                   // 2x1x1/8 on edge: 1 in face up, 2 in tall
export const RAIL_H = 2 * inch;
export const RAIL_WALL = 0.125 * inch;
export const FRAME_BOTTOM = 1.75 * inch;          // SDS MK5n default: 2 in tube between its L plate and turret (measured, Task 6)
export const FRAME_TOP = FRAME_BOTTOM + RAIL_H;
export const BELLYPAN_T = 0.090 * inch;           // bottom-mounted, pocketed
export const SKID_T = 0.125 * inch;               // HDPE wear strips under the pan: low robots scrape over the BUMP
export const SKID_W = 1.0 * inch;
export const SKID_X = 3.0 * inch;                 // strip centres at +-SKID_X
export const SKID_HALF_LEN = 9.0 * inch;
// SDS MK5n (FRCDesignLib "Swerve" V240, default config; measured in the browser, Task 6 report): wheel axis about 2.6 in in from the
// outer frame faces, a 6.1 in square footprint from the outer corner, motors about 6.2 in (+-0.2) above the floor.
export const MODULE_INSET = 2.6 * inch;           // wheel axis from the frame's outer edge
export const MODULE_FOOTPRINT = 6.1 * inch;       // square, from the frame's outer corner
export const MODULE_INNER = FRAME_HALF - MODULE_FOOTPRINT;  // the footprint's inner faces, in x and in y
export const MODULE_TOP = 6.4 * inch;             // measured 6.2 in, plus its uncertainty
export const MODULE_L_PLATE_T = 0.31 * inch;      // L plate under the rails
export const WHEEL_D = 4 * inch;

// ---------- Bumpers ----------
export const BUMPER_BOTTOM = 2.0 * inch;          // rules-check.md: 1.25-2.5 legal, 2.0 recommended
export const BUMPER_TOP = 6.5 * inch;
export const BUMPER_BACKING_T = 0.75 * inch;      // birch plywood (6800, 604)
export const BUMPER_PADDING = 2.5 * inch;
export const BUMPER_DEPTH = BUMPER_BACKING_T + BUMPER_PADDING;

// ---------- Hopper ----------
export const HOPPER_INNER_HALF = 12 * inch;       // 24 in between the walls: four FUEL across
export const HOPPER_WALL_T = 0.125 * inch;        // polycarbonate
export const HOPPER_FRONT = -7.75 * inch;         // fixed walls start behind the stowed intake
export const HOPPER_BACK = -1.0 * inch;           // and end at the shooter side plates
export const HOPPER_MOVING_LEN = 6.5 * inch;      // the moving walls slide out this far with the intake
export const HOPPER_MOVING_BOTTOM = 10.5 * inch;
export const HOPPER_MOVING_WALL_LEN = HOPPER_MOVING_LEN + 1.0 * inch; // a 6.5 in slot plus ends; overlaps the fixed wall 1 in when deployed

// ---------- Roller floor (slopes down to the feeder) ----------
export const FLOOR_ROLLER_D = 2 * inch;
export const FLOOR_LINE_FRONT = vector(-12.25, 8.5) * inch;  // roller-centre line, through the intake pivot
export const FLOOR_LINE_BACK = vector(0.0, 4.56) * inch;
export const FLOOR_COS = (FLOOR_LINE_BACK[0] - FLOOR_LINE_FRONT[0]) / norm(FLOOR_LINE_BACK - FLOOR_LINE_FRONT);
// Spaced 2.46 in along the floor line: 20T-20T HTD 5 mm pulleys on a stock 45T belt (pt-centre-distance-from-belt).
export const FLOOR_ROLLER_PITCH = 62.5 * millimeter;
// Three driven rollers nearest the shooter (roller-floor-live-wheels-plus-rollers); a fourth would overhang the front module's top.
export const FLOOR_ROLLER_Y = [-2 * FLOOR_ROLLER_PITCH * FLOOR_COS, -FLOOR_ROLLER_PITCH * FLOOR_COS, 0 * inch];
export const FLOOR_RAMP_Y = [-10.75 * inch, FLOOR_ROLLER_Y[0] - FLOOR_ROLLER_D / 2 - 0.15 * inch]; // polycarbonate ramp over the front modules
export const FLOOR_RAMP_T = 0.125 * inch;

// ---------- Intake (slapdown over the front bumper), deployed positions ----------
export const INTAKE_PIVOT = vector(-12.25, 8.5) * inch;      // also the pivot roller, which hands FUEL to the floor
export const INTAKE_R1 = vector(-22.0, 3.25) * inch;         // front roller at about FUEL centre height
export const INTAKE_R2 = vector(-17.25, 9.0) * inch;         // over the bumper's top front corner
// R15 sits off the R1-R2 line, bulging outward, so both arm belts are stock 60T HTD 5 mm on 20T pulleys (C = (300 - 100) / 2 mm,
// pt-centre-distance-from-belt) and FUEL rides a convex roller arc. The pivot roller is an idler: no belt reaches it.
export const INTAKE_C_ARM = 100 * millimeter;
const INTAKE_SPAN = INTAKE_R2 - INTAKE_R1;
const INTAKE_SPAN_U = INTAKE_SPAN / norm(INTAKE_SPAN);
export const INTAKE_R15 = (INTAKE_R1 + INTAKE_R2) / 2 + vector(-INTAKE_SPAN_U[1], INTAKE_SPAN_U[0]) *
        sqrt(INTAKE_C_ARM ^ 2 - (norm(INTAKE_SPAN) / 2) ^ 2);
export const INTAKE_ROLLER_D = 2 * inch;
export const INTAKE_PLATE_R = 1.25 * inch;                   // arm plate material around each roller
export const INTAKE_PLATE_X = 12.25 * inch;                  // inner face of the 1/4 in SRPP arm plates
export const INTAKE_STOWED_R1_ANGLE = 90 * degree;           // stowed: front roller straight above the pivot
export const MOTOR_R = 1.18 * inch;                          // Kraken X60 body radius (block size)
export const MOTOR_LEN = 3.0 * inch;

// ---------- Shooter: full-width drum, arc-rack hood ----------
export const DRUM_AXIS = vector(8.0, 13.5) * inch;
export const DRUM_D = 4 * inch;
export const DRUM_HALF_LEN = 11.875 * inch;
export const COMPRESSION = 0.375 * inch;                     // 9470
export const HOOD_INNER_R = DRUM_D / 2 + FUEL_D - COMPRESSION;
export const BALL_PATH_R = DRUM_D / 2 + FUEL_D / 2 - COMPRESSION / 2;
export const HOOD_SPAN = 40 * degree;                        // hood surface from the exit edge down
export const HOOD_EXIT_MIN = 40 * degree;                    // exit elevation range (hood exit edge angle)
export const HOOD_EXIT_MAX = 60 * degree;
export const HOOD_PLATE_R = 9.5 * inch;
export const HOOD_RACK_R = 3.75 * inch;                      // arc rack behind the drum, under the pinion jackshaft
export const HOOD_ROLLER_D = 1.25 * inch;
export const SHOOTER_PLATE_X = 12 * inch;                    // inner face of the 1/4 in side plates
export const PLATE_T = 0.25 * inch;
// Side-plate outline (y, z): notched above the back modules, its front edge sloping back under the hood.
export const SHOOTER_PLATE_OUTLINE = [vector(-1.0, 3.0) * inch, vector(MODULE_INNER - 0.25 * inch, 3.0 * inch), vector(MODULE_INNER - 0.25 * inch, MODULE_TOP + 0.25 * inch),
        vector(13.25 * inch, MODULE_TOP + 0.25 * inch), vector(13.25, 15.25) * inch, vector(12.25, 17.75) * inch, vector(9.75, 17.75) * inch,
        vector(6.25, 15.5) * inch, vector(1.5, 9.0) * inch, vector(-1.0, 7.0) * inch];
export const BELT_LAYER = [12.25 * inch, 12.85 * inch];      // outboard belt and pulley layer
export const HOOD_PLATE_LAYER = [12.95 * inch, 13.2 * inch]; // hood plates ride outermost
export const BALL_ENTRY_ANGLE = 140 * degree;                // FUEL meets the drum here (front, low)
export const FEEDER_ROLLERS = [vector(2.75, 5.0) * inch, vector(6.0, 6.05) * inch];
export const FEEDER_D = 2 * inch;
export const DRUM_MOTORS = [vector(11.75, 9.75) * inch, vector(11.75, 12.25) * inch]; // two each side, inboard
export const FLYWHEEL_AXIS = vector(10.5, 8.75) * inch;      // brass flywheel on a jackshaft (9470, 2910, 6800); bore 0.69 in above the plate notch
export const FLYWHEEL_D = 4 * inch;
export const HOOD_JACKSHAFT = vector(11.0, 16.5) * inch;     // X44 + MAXPlanetary on the right plate; its output carries the pinion
export const HOOD_DRIVE_LEN = 3.9 * inch;                    // X44 (about 1.7 in) on a two-stage MAXPlanetary (about 2.2 in)

// ---------- Stations on the side rails' tops between the modules (y ranges), so brackets never overlap ----------
export const FLOOR_PLATE_LEGS = [[-MODULE_INNER + 0.25 * inch, -MODULE_INNER + 1.75 * inch], [-3.25 * inch, -1.0 * inch]];
export const BUMPER_SIDE_BRACKET_Y = [-4.5 * inch, 4.0 * inch];   // 2 in wide
export const SHOOTER_BRACKET_Y = [[0.8 * inch, 2.0 * inch], [5.4 * inch, 7.0 * inch]];
export const BUMPER_END_BRACKET_X = [5.5 * inch, 1.5 * inch];     // front (clear of the modules), back (clear of the climber reserve)

// ---------- Electronics ----------
export const BATTERY_BOX = { "x" : [-3.55 * inch, 3.55 * inch], "y" : [-11.0 * inch, -4.4 * inch] }; // lying flat, 3 in tall

// ---------- Block masses (lb) for the estimate; battery and bumpers are outside the 115 lb limit ----------
const ROBOT_MASS_TARGET = 112;

/** Side-view point at radius r and angle theta about c (theta from +Z toward the front). */
export function polar(c is Vector, r is ValueWithUnits, theta is ValueWithUnits) returns Vector
{
    return vector(c[0] - r * sin(theta), c[1] + r * cos(theta));
}

/** Rotates side-view point q about p by angle a (counter-clockwise with +Y right and +Z up). */
export function rotateYZ(q is Vector, p is Vector, a is ValueWithUnits) returns Vector
{
    const d = q - p;
    return p + vector(d[0] * cos(a) - d[1] * sin(a), d[0] * sin(a) + d[1] * cos(a));
}

/** The intake's stow rotation: how far the arm turns (clockwise in the side view) from deployed to stowed. */
export function intakeStowAngle() returns ValueWithUnits
{
    const d = INTAKE_R1 - INTAKE_PIVOT;
    var a = atan2(d[1], d[0]);
    if (a < 0 * degree)
        a += 360 * degree;
    return a - INTAKE_STOWED_R1_ANGLE;
}

/** The intake's key side-view points after turning `turn` from deployed toward stowed (0 = deployed). */
export function intakePoints(turn is ValueWithUnits) returns map
{
    return { "pivot" : INTAKE_PIVOT,
            "r2" : rotateYZ(INTAKE_R2, INTAKE_PIVOT, -turn),
            "r15" : rotateYZ(INTAKE_R15, INTAKE_PIVOT, -turn),
            "r1" : rotateYZ(INTAKE_R1, INTAKE_PIVOT, -turn) };
}

/** Roller-floor centre height at y. */
export function floorCentreZ(y is ValueWithUnits) returns ValueWithUnits
{
    const f = FLOOR_LINE_FRONT;
    const b = FLOOR_LINE_BACK;
    return f[1] + (b[1] - f[1]) * (y - f[0]) / (b[0] - f[0]);
}

/** Where a ball leaves the hood (centre) and its unit direction, for exit edge angle theta. */
export function shotExit(theta is ValueWithUnits) returns map
{
    return { "point" : polar(DRUM_AXIS, BALL_PATH_R, theta), "dir" : vector(cos(theta), sin(theta)) };
}

annotation { "Feature Type Name" : "Trench Drum block CAD",
        "Feature Type Description" : "Rule envelope, colour-coded block parts and fit checks for the Trench Drum 2026 robot." }
export const trenchDrumBlockCad = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Deployed ghosts", "Default" : true }
        definition.ghosts is boolean;

        annotation { "Name" : "Field references", "Default" : true }
        definition.field is boolean;
    }
    {
        var blocks = [];   // { name, key, query, ghost, of, mass, counts }

        // ---- Drivetrain ----
        const fh = FRAME_HALF;
        const fb = FRAME_BOTTOM;
        const ft = FRAME_TOP;
        cuboid(context, id + "frame" + "front", -fh, fh, -fh, -fh + RAIL_W, fb, ft);
        cuboid(context, id + "frame" + "back", -fh, fh, fh - RAIL_W, fh, fb, ft);
        cuboid(context, id + "frame" + "left", -fh, -fh + RAIL_W, -fh + RAIL_W, fh - RAIL_W, fb, ft);
        cuboid(context, id + "frame" + "right", fh - RAIL_W, fh, -fh + RAIL_W, fh - RAIL_W, fb, ft);
        const mIn = MODULE_INNER;   // inner edge of the module footprint
        cuboid(context, id + "frame" + "panA", -mIn, mIn, -fh, fh, fb - BELLYPAN_T, fb);
        cuboid(context, id + "frame" + "panB", -fh, fh, -mIn, mIn, fb - BELLYPAN_T, fb);
        for (var s in [-1, 1])
        {
            cuboid(context, id + "frame" + ("skid" ~ (s + 1)), s * SKID_X - SKID_W / 2, s * SKID_X + SKID_W / 2, -SKID_HALF_LEN, SKID_HALF_LEN,
                fb - BELLYPAN_T - SKID_T, fb - BELLYPAN_T);
        }
        blocks = append(blocks, finishBlock(context, id, "frame", "FRAME", color(0.6, 0.6, 0.62), 9));

        const corners = [["moduleFL", "MODULE FL", -1, -1], ["moduleFR", "MODULE FR", 1, -1], ["moduleBL", "MODULE BL", -1, 1], ["moduleBR", "MODULE BR", 1, 1]];
        for (var c in corners)
        {
            const sx = c[2];
            const sy = c[3];
            const xr = sx > 0 ? [mIn, fh] : [-fh, -mIn];
            const yr = sy > 0 ? [mIn, fh] : [-fh, -mIn];
            const xt = sx > 0 ? [mIn, fh - RAIL_W] : [-fh + RAIL_W, -mIn];
            const yt = sy > 0 ? [mIn, fh - RAIL_W] : [-fh + RAIL_W, -mIn];
            cuboid(context, id + c[0] + "wheel", xt[0], xt[1], yt[0], yt[1], 0 * inch, fb - MODULE_L_PLATE_T);
            cuboid(context, id + c[0] + "plate", xr[0], xr[1], yr[0], yr[1], fb - MODULE_L_PLATE_T, fb);
            cuboid(context, id + c[0] + "tab", xt[0], xt[1], yt[0], yt[1], fb, ft);
            cuboid(context, id + c[0] + "motors", xr[0], xr[1], yr[0], yr[1], ft, MODULE_TOP);
            blocks = append(blocks, finishBlock(context, id, c[0], c[1], color(0.22, 0.22, 0.25), 5.5));
        }

        const bx = BATTERY_BOX;
        cuboid(context, id + "battery" + "body", bx.x[0], bx.x[1], bx.y[0], bx.y[1], fb, fb + 3 * inch);
        blocks = append(blocks, finishBlock(context, id, "battery", "BATTERY", color(0.08, 0.08, 0.08), 13));

        cuboid(context, id + "electronics" + "centre", -mIn, mIn, -4.0 * inch, -1.0 * inch, fb, 3.0 * inch);
        cuboid(context, id + "electronics" + "right", 4.0 * inch, mIn, -mIn, -4.0 * inch, fb, 3.25 * inch);
        cuboid(context, id + "electronics" + "left", -mIn, -4.0 * inch, -mIn, -4.0 * inch, fb, 3.25 * inch);
        blocks = append(blocks, finishBlock(context, id, "electronics", "ELECTRONICS", color(0.2, 0.7, 0.3), 6));

        // ---- Bumpers ----
        const bo = fh + BUMPER_DEPTH;
        cuboid(context, id + "bumpers" + "front", -bo, bo, -bo, -fh, BUMPER_BOTTOM, BUMPER_TOP);
        cuboid(context, id + "bumpers" + "back", -bo, bo, fh, bo, BUMPER_BOTTOM, BUMPER_TOP);
        cuboid(context, id + "bumpers" + "left", -bo, -fh, -fh, fh, BUMPER_BOTTOM, BUMPER_TOP);
        cuboid(context, id + "bumpers" + "right", fh, bo, -fh, fh, BUMPER_BOTTOM, BUMPER_TOP);
        blocks = append(blocks, finishBlock(context, id, "bumpers", "BUMPERS", color(0.8, 0.1, 0.1), 15));

        // ---- Intake: stowed (start configuration), plus a deployed ghost ----
        intakeBlock(context, id + "intake", intakeStowAngle(), true);
        blocks = append(blocks, finishBlock(context, id, "intake", "INTAKE", color(1.0, 0.55, 0.0), 12));

        // ---- Hopper ----
        const hi = HOPPER_INNER_HALF;
        const hw = HOPPER_WALL_T;
        for (var s in [-1, 1])
        {
            // Stepped over the front module, as the detailed floor and pivot plates are.
            const step = -MODULE_INNER + 0.25 * inch;
            cuboid(context, id + "hopperFixed" + ("wall" ~ (s + 1)), s > 0 ? hi : -hi - hw, s > 0 ? hi + hw : -hi, step, HOPPER_BACK, ft, HEIGHT_CAP);
            cuboid(context, id + "hopperFixed" + ("wallFront" ~ (s + 1)), s > 0 ? hi : -hi - hw, s > 0 ? hi + hw : -hi, HOPPER_FRONT, step,
                MODULE_TOP + 0.25 * inch, HEIGHT_CAP);
        }
        cuboid(context, id + "hopperFixed" + "tie", -hi - hw, hi + hw, HOPPER_BACK - RAIL_W, HOPPER_BACK, HEIGHT_CAP - RAIL_W, HEIGHT_CAP);
        blocks = append(blocks, finishBlock(context, id, "hopperFixed", "HOPPER FIXED", color(0.55, 0.75, 1.0, 0.35), 3));

        movingHopper(context, id + "hopperMoving", 0 * inch);
        blocks = append(blocks, finishBlock(context, id, "hopperMoving", "HOPPER MOVING", color(0.3, 0.5, 1.0, 0.35), 1.5));

        // ---- Roller floor ----
        const fr = FLOOR_ROLLER_D / 2;
        var floorCentres = [];
        for (var i = 0; i < size(FLOOR_ROLLER_Y); i += 1)
        {
            const p = vector(FLOOR_ROLLER_Y[i], floorCentreZ(FLOOR_ROLLER_Y[i]));
            floorCentres = append(floorCentres, p);
            const isLast = i == size(FLOOR_ROLLER_Y) - 1;
            cylX(context, id + "floor" + ("roller" ~ i), p, fr, isLast ? -hi + MOTOR_LEN : -hi, hi);
            cylX(context, id + "floor" + ("shaft" ~ i), p, 0.25 * inch, hi, BELT_LAYER[0]);
        }
        cylX(context, id + "floor" + "motor", floorCentres[size(floorCentres) - 1], MOTOR_R, -hi, -hi + MOTOR_LEN);
        const ramp0 = vector(FLOOR_RAMP_Y[0], floorCentreZ(FLOOR_RAMP_Y[0]) + fr);
        const ramp1 = vector(FLOOR_RAMP_Y[1], floorCentreZ(FLOOR_RAMP_Y[1]) + fr);
        const down = vector(0 * inch, FLOOR_RAMP_T);
        prismX(context, id + "floor" + "ramp", [ramp0, ramp1, ramp1 - down, ramp0 - down], -hi, hi);
        cuboid(context, id + "floor" + "rampTie", hi - 0.5 * inch, hi, FLOOR_RAMP_Y[1], FLOOR_ROLLER_Y[0], floorCentreZ(FLOOR_ROLLER_Y[0]) - 0.25 * inch,
            floorCentreZ(FLOOR_RAMP_Y[1]) + fr - FLOOR_RAMP_T);
        capsuleChain(context, id + "floor" + "belt", floorCentres, 0.6 * inch, BELT_LAYER[0], BELT_LAYER[1]);
        blocks = append(blocks, finishBlock(context, id, "floor", "ROLLER FLOOR", color(0.95, 0.85, 0.2), 8));

        // ---- Shooter: side plates, drum motors and belts, jackshafts ----
        const sp = SHOOTER_PLATE_X;
        const plate = SHOOTER_PLATE_OUTLINE;
        prismX(context, id + "shooter" + "plateR", plate, sp, sp + PLATE_T);
        prismX(context, id + "shooter" + "plateL", plate, -sp - PLATE_T, -sp);
        for (var i = 0; i < size(DRUM_MOTORS); i += 1)
        {
            cylX(context, id + "shooter" + ("motorR" ~ i), DRUM_MOTORS[i], MOTOR_R, sp - MOTOR_LEN, sp);
            cylX(context, id + "shooter" + ("motorL" ~ i), DRUM_MOTORS[i], MOTOR_R, -sp, -sp + MOTOR_LEN);
        }
        capsuleChain(context, id + "shooter" + "beltR", [DRUM_MOTORS[0], DRUM_AXIS, DRUM_MOTORS[1]], 0.75 * inch, BELT_LAYER[0], BELT_LAYER[1]);
        capsuleChain(context, id + "shooter" + "beltL", [DRUM_MOTORS[0], DRUM_AXIS, FLYWHEEL_AXIS, DRUM_MOTORS[1]], 0.75 * inch, -BELT_LAYER[1], -BELT_LAYER[0]);
        cylX(context, id + "shooter" + "flyShaft", FLYWHEEL_AXIS, 0.25 * inch, -BELT_LAYER[1], BELT_LAYER[1]);
        cylX(context, id + "shooter" + "hoodShaft", HOOD_JACKSHAFT, 0.25 * inch, sp, HOOD_PLATE_LAYER[1]);
        cylX(context, id + "shooter" + "hoodMotor", HOOD_JACKSHAFT, 1.0 * inch, sp - HOOD_DRIVE_LEN, sp);   // X44 + MAXPlanetary, right plate
        blocks = append(blocks, finishBlock(context, id, "shooter", "SHOOTER", color(0.55, 0.25, 0.75), 16));

        cylX(context, id + "drum" + "drum", DRUM_AXIS, DRUM_D / 2, -DRUM_HALF_LEN, DRUM_HALF_LEN);
        cylX(context, id + "drum" + "shaft", DRUM_AXIS, 0.25 * inch, -BELT_LAYER[1] - 0.05 * inch, BELT_LAYER[1] + 0.05 * inch);
        blocks = append(blocks, finishBlock(context, id, "drum", "DRUM", color(0.85, 0.2, 0.6), 4.5));

        cylX(context, id + "flywheel" + "wheel", FLYWHEEL_AXIS, FLYWHEEL_D / 2, -0.75 * inch, 0.75 * inch);
        blocks = append(blocks, finishBlock(context, id, "flywheel", "FLYWHEEL", color(0.8, 0.65, 0.3), 3));

        const fdr = FEEDER_D / 2;
        cylX(context, id + "feeder" + "roller0", FEEDER_ROLLERS[0], fdr, -sp, sp - MOTOR_LEN);
        cylX(context, id + "feeder" + "motor0", FEEDER_ROLLERS[0], MOTOR_R, sp - MOTOR_LEN, sp);
        cylX(context, id + "feeder" + "roller1", FEEDER_ROLLERS[1], fdr, -sp + MOTOR_LEN, sp);
        cylX(context, id + "feeder" + "motor1", FEEDER_ROLLERS[1], MOTOR_R, -sp, -sp + MOTOR_LEN);
        capsuleChain(context, id + "feeder" + "tie", FEEDER_ROLLERS, 0.3 * inch, -sp, -sp + 0.5 * inch);
        blocks = append(blocks, finishBlock(context, id, "feeder", "FEEDER", color(0.85, 0.6, 0.1), 4));

        hoodBlock(context, id + "hood", HOOD_EXIT_MIN);
        blocks = append(blocks, finishBlock(context, id, "hood", "HOOD MOVING", color(0.1, 0.7, 0.7), 4.5));

        cuboid(context, id + "climber" + "space", -MODULE_INNER + 0.25 * inch, -2.65 * inch, 11.9 * inch, fh - 0.2 * inch, ft, 15.5 * inch);
        blocks = append(blocks, finishBlock(context, id, "climber", "CLIMBER RESERVE", color(1, 1, 1, 0.25), 0));

        // ---- Ghosts: the other end of every motion ----
        if (definition.ghosts)
        {
            intakeBlock(context, id + "intakeGhost", 0 * degree, false);
            blocks = append(blocks, ghost(finishBlock(context, id, "intakeGhost", "INTAKE (deployed ghost)", color(1.0, 0.55, 0.0, 0.25), 0), "intake"));
            movingHopper(context, id + "hopperGhost", -HOPPER_MOVING_LEN);
            blocks = append(blocks, ghost(finishBlock(context, id, "hopperGhost", "HOPPER MOVING (deployed ghost)", color(0.3, 0.5, 1.0, 0.2), 0), "hopperMoving"));
            hoodBlock(context, id + "hoodGhost", HOOD_EXIT_MAX);
            blocks = append(blocks, ghost(finishBlock(context, id, "hoodGhost", "HOOD MOVING (steepest ghost)", color(0.1, 0.7, 0.7, 0.25), 0), "hood"));
        }

        // ---- Field reference: the TRENCH arm's underside ----
        if (definition.field)
        {
            cuboid(context, id + "trench" + "underside", -18 * inch, 18 * inch, -18 * inch, 18 * inch, TRENCH_CLEARANCE, TRENCH_CLEARANCE + 0.25 * inch);
            finishBlock(context, id, "trench", "FIELD TRENCH UNDERSIDE (reference)", color(0.5, 0.5, 0.5, 0.15), 0);
        }

        // ---- Fit checks ----
        var failures = [];
        var notes = [];

        if (4 * FRAME_SIZE > PERIMETER_MAX)
            failures = append(failures, "perimeter " ~ fmt(4 * FRAME_SIZE) ~ " in > 110 in");
        if (BUMPER_BOTTOM > BUMPER_ZONE_LOW || BUMPER_TOP < BUMPER_ZONE_HIGH)
            failures = append(failures, "bumper does not fill the 2.5-5.75 in zone");
        if (BUMPER_TOP - BUMPER_BOTTOM < BUMPER_PAD_MIN_H || BUMPER_PADDING < 2.25 * inch)
            failures = append(failures, "bumper padding under the R402 minimum");
        if (BUMPER_DEPTH > BUMPER_MAX_DEPTH || BUMPER_BACKING_T > BUMPER_HARD_MAX)
            failures = append(failures, "bumper too deep (R403/R404)");

        for (var b in blocks)
        {
            if (b.mass < 0)
                continue;
            const bb = evBox3d(context, { "topology" : b.query, "tight" : true });
            if (bb.maxCorner[2] > HEIGHT_CAP + 1e-4 * inch)
                failures = append(failures, b.name ~ " reaches " ~ fmt(bb.maxCorner[2]) ~ " in, over the " ~ fmt(HEIGHT_CAP) ~ " in cap");
            if (b.name == "BUMPERS")
                continue;
            const tol = 1e-4 * inch;
            const sideOut = bb.minCorner[0] < -fh - tol || bb.maxCorner[0] > fh + tol || bb.maxCorner[1] > fh + tol;
            if (!b.ghost && (sideOut || bb.minCorner[1] < -fh - tol))
                failures = append(failures, b.name ~ " sticks out of the frame perimeter in the start configuration");
            if (b.ghost && sideOut)
                failures = append(failures, b.name ~ " extends over a side other than the front (R106)");
            if (b.ghost && bb.minCorner[1] < -fh - EXTENSION_MAX - tol)
                failures = append(failures, b.name ~ " extends " ~ fmt(-fh - bb.minCorner[1]) ~ " in past the frame (R105: 12 in)");
        }

        // Intake swing: extension, height and bumper clearance at six angles from deployed to stowed.
        const stow = intakeStowAngle();
        const bumperRect = [-fh - BUMPER_DEPTH, -fh, BUMPER_BOTTOM, BUMPER_TOP];
        var minClear = 1000 * inch;
        var maxReach = 0 * inch;
        for (var k = 0; k <= 5; k += 1)
        {
            const p = intakePoints(stow * k / 5);
            const chain = [p.pivot, p.r2, p.r15, p.r1];
            for (var j = 0; j < size(chain); j += 1)
            {
                maxReach = max(maxReach, -fh - (chain[j][0] - INTAKE_PLATE_R));
                if (chain[j][1] + INTAKE_PLATE_R > HEIGHT_CAP)
                    failures = append(failures, "intake swing reaches " ~ fmt(chain[j][1] + INTAKE_PLATE_R) ~ " in at step " ~ k);
                if (j > 0)
                    minClear = min(minClear, segmentRectDistance(chain[j - 1], chain[j], bumperRect) - INTAKE_PLATE_R);
            }
        }
        if (maxReach > EXTENSION_MAX)
            failures = append(failures, "intake swing reaches " ~ fmt(maxReach) ~ " in past the frame (R105)");
        if (minClear < 0.25 * inch)
            failures = append(failures, "intake arm comes within " ~ fmt(minClear) ~ " in of the bumper during its swing");
        notes = append(notes, "intake swing: reach " ~ fmt(maxReach) ~ " in past the frame, bumper clearance " ~ fmt(minClear) ~ " in");

        // FUEL path gates.
        const lanes = floor(2 * HOPPER_INNER_HALF / FUEL_D);
        if (lanes < 4)
            failures = append(failures, "hopper fits only " ~ lanes ~ " FUEL across");
        const floorEnd = floorCentres[size(floorCentres) - 1] + vector(0 * inch, fr + FUEL_D / 2);
        const entry = polar(DRUM_AXIS, BALL_PATH_R, BALL_ENTRY_ANGLE);
        for (var theta in [HOOD_EXIT_MIN, HOOD_EXIT_MAX])
        {
            const lowEdge = polar(DRUM_AXIS, HOOD_INNER_R, theta + HOOD_SPAN);
            const t = (lowEdge[0] - floorEnd[0]) / (entry[0] - floorEnd[0]);
            const ballZ = floorEnd[1] + (entry[1] - floorEnd[1]) * max(0, min(1, t));
            const gap = lowEdge[1] - (ballZ + FUEL_D / 2);
            if (gap < 0.25 * inch)
                failures = append(failures, "hood's lower edge is only " ~ fmt(gap) ~ " in over the incoming FUEL at " ~ fmt(theta) ~ " deg");
            // The shot must clear the hood jackshaft motor and the climber reserve.
            const shot = shotExit(theta);
            const clearMotor = rayPointDistance(shot.point, shot.dir, HOOD_JACKSHAFT) - FUEL_D / 2 - 1.0 * inch;
            if (clearMotor < 0.25 * inch)
                failures = append(failures, "shot at " ~ fmt(theta) ~ " deg passes " ~ fmt(clearMotor) ~ " in from the hood motor");
            notes = append(notes, "hood " ~ fmt(theta) ~ " deg: lower edge clears FUEL by " ~ fmt(gap) ~ " in, shot clears hood motor by " ~ fmt(clearMotor) ~ " in");
        }
        const entryClear = norm(entry - FEEDER_ROLLERS[1]) - FUEL_D / 2 - fdr;
        notes = append(notes, "FUEL at the drum entry is pinched " ~ fmt(-entryClear) ~ " in by the second feeder roller, " ~ fmt(COMPRESSION) ~ " in by the drum and hood");

        // Clashes between blocks that exist together. Pairs that share a shaft or a bearing are allowed.
        const allowed = ["SHOOTER|DRUM", "SHOOTER|FEEDER", "SHOOTER|ROLLER FLOOR", "SHOOTER|FLYWHEEL", "SHOOTER|HOOD MOVING",
                "SHOOTER|HOOD MOVING (steepest ghost)", "HOPPER FIXED|ROLLER FLOOR", "DRUM|HOOD MOVING", "DRUM|HOOD MOVING (steepest ghost)"];
        for (var i = 0; i < size(blocks); i += 1)
        {
            for (var j = i + 1; j < size(blocks); j += 1)
            {
                const a = blocks[i];
                const b = blocks[j];
                if (a.mass < 0 || b.mass < 0 || (a.ghost && b.ghost == false && b.key == a.of) || (b.ghost && a.ghost == false && a.key == b.of))
                    continue;
                // The moving walls and the intake deploy together, so a deployed ghost never meets the other's stowed block.
                if (b.ghost && ((b.of == "intake" && a.key == "hopperMoving") || (b.of == "hopperMoving" && a.key == "intake")))
                    continue;
                if (isIn(a.name ~ "|" ~ b.name, allowed) || isIn(b.name ~ "|" ~ a.name, allowed))
                    continue;
                for (var hit in evCollision(context, { "tools" : a.query, "targets" : b.query }))
                {
                    if (!match(toString(hit["type"]), "ABUT.*").hasMatch)
                    {
                        failures = append(failures, "clash: " ~ a.name ~ " and " ~ b.name);
                        break;
                    }
                }
            }
        }

        // BUMP: a level robot straddling the peaked crest needs (W/2) tan 15 deg; low robots scrape across at speed (user, 2026-12-14).
        const wheelbase = FRAME_SIZE - 2 * MODULE_INSET;
        const need = wheelbase / 2 * tan(BUMP_ANGLE);
        const belly = FRAME_BOTTOM - BELLYPAN_T - SKID_T;
        notes = append(notes, "BUMP: belly " ~ fmt(belly) ~ " in vs " ~ fmt(need) ~ " in to straddle level, so it scrapes across on the HDPE skids");

        // Capacity (rough): hopper volume above the floor, at 55% packing.
        const fuelVol = 4 / 3 * PI * (FUEL_D / 2) ^ 3;
        const meanFloor = (floorCentreZ(HOPPER_FRONT) + floorCentreZ(HOPPER_BACK)) / 2 + fr;
        const stowedVol = 2 * hi * (HOPPER_BACK - HOPPER_FRONT) * (HEIGHT_CAP - meanFloor) + 2 * hi * 3 * inch * 6 * inch;
        const extraVol = 2 * hi * HOPPER_MOVING_LEN * (HEIGHT_CAP - HOPPER_MOVING_BOTTOM + 1 * inch);
        notes = append(notes, "capacity (rough): " ~ roundToPrecision(0.55 * stowedVol / fuelVol, 0) ~ " FUEL stowed, " ~
                    roundToPrecision(0.55 * (stowedVol + extraVol) / fuelVol, 0) ~ " deployed");

        var robotMass = 0;
        for (var b in blocks)
        {
            if (b.counts)
                robotMass += b.mass;
        }
        notes = append(notes, "block mass " ~ robotMass ~ " lb without battery and bumpers (target " ~ ROBOT_MASS_TARGET ~ ", limit 115)");

        if (size(failures) > 0)
        {
            var msg = size(failures) ~ " fit check(s) failed: ";
            for (var f in failures)
                msg ~= f ~ "; ";
            throw regenError(msg);
        }
        var info = "All fit checks pass. ";
        for (var n in notes)
            info ~= n ~ ". ";
        reportFeatureInfo(context, id, info);
    });

/** The intake block: SRPP arm plates, three rollers and the front roller's motor; with `pivotParts`, also the pivot roller and pivot drive. */
function intakeBlock(context is Context, id is Id, turn is ValueWithUnits, pivotParts is boolean)
{
    const p = intakePoints(turn);
    const px = INTAKE_PLATE_X;
    const r = INTAKE_ROLLER_D / 2;
    capsuleChain(context, id + "plateR", [p.pivot, p.r2, p.r15, p.r1], INTAKE_PLATE_R, px, px + PLATE_T);
    capsuleChain(context, id + "plateL", [p.pivot, p.r2, p.r15, p.r1], INTAKE_PLATE_R, -px - PLATE_T, -px);
    cylX(context, id + "r2", p.r2, r, -px, px);
    cylX(context, id + "r15", p.r15, r, -px, px);
    cylX(context, id + "r1", p.r1, r, -px, px - MOTOR_LEN);
    cylX(context, id + "r1Motor", p.r1, MOTOR_R, px - MOTOR_LEN, px);
    if (pivotParts)
    {
        // X60 with a cycloidal reducer coaxial with the pivot at the left (6800 drives its pivots this way).
        cylX(context, id + "pivotRoller", p.pivot, r, -px + 5.5 * inch, px);
        cylX(context, id + "pivotDrive", p.pivot, MOTOR_R, -px, -px + 5.5 * inch);
    }
}

/** The sliding hopper walls, moved `dy` from their retracted place (negative = forward). */
function movingHopper(context is Context, id is Id, dy is ValueWithUnits)
{
    const x0 = HOPPER_INNER_HALF + HOPPER_WALL_T;
    const y0 = HOPPER_FRONT + dy;
    const y1 = HOPPER_FRONT + HOPPER_MOVING_WALL_LEN + dy;
    cuboid(context, id + "wallR", x0, x0 + HOPPER_WALL_T, y0, y1, HOPPER_MOVING_BOTTOM, HEIGHT_CAP);
    cuboid(context, id + "wallL", -x0 - HOPPER_WALL_T, -x0, y0, y1, HOPPER_MOVING_BOTTOM, HEIGHT_CAP);
    cuboid(context, id + "tie", -x0 - HOPPER_WALL_T, x0 + HOPPER_WALL_T, y0 - 0.5 * inch, y0, HEIGHT_CAP - 0.5 * inch, HEIGHT_CAP);
}

/** The moving hood at exit edge angle theta: polycarbonate hood sheet, two hood rollers, outboard plates with the arc racks. */
function hoodBlock(context is Context, id is Id, theta is ValueWithUnits)
{
    const c = DRUM_AXIS;
    const rr = HOOD_ROLLER_D / 2;
    const reach = HOOD_PLATE_LAYER[0];
    sector(context, id + "sheet", c, HOOD_INNER_R, HOOD_INNER_R + 0.125 * inch, theta + 18 * degree, theta + HOOD_SPAN, -reach, reach);
    for (var k = 0; k < 2; k += 1)
    {
        const at = polar(c, HOOD_INNER_R + rr, theta + (4 + 8 * k) * degree);
        cylX(context, id + ("roller" ~ k), at, rr, -SHOOTER_PLATE_X, SHOOTER_PLATE_X);
        cylX(context, id + ("rollerShaft" ~ k), at, 0.25 * inch, -reach, reach);
    }
    for (var s in [-1, 1])
    {
        const x0 = s > 0 ? HOOD_PLATE_LAYER[0] : -HOOD_PLATE_LAYER[1];
        const x1 = s > 0 ? HOOD_PLATE_LAYER[1] : -HOOD_PLATE_LAYER[0];
        sector(context, id + ("plateFront" ~ (s + 1)), c, 0.75 * inch, HOOD_PLATE_R, theta - 5 * degree, theta + HOOD_SPAN + 5 * degree, x0, x1);
        sector(context, id + ("plateRack" ~ (s + 1)), c, 0.75 * inch, HOOD_RACK_R + 0.5 * inch, theta - 125 * degree, theta - 4 * degree, x0, x1);
    }
}

/** A box between the given limits (all lengths). */
export function cuboid(context is Context, id is Id, x0, x1, y0, y1, z0, z1)
{
    fCuboid(context, id, { "corner1" : vector(x0, y0, z0), "corner2" : vector(x1, y1, z1) });
}

/** A cylinder along X through side-view point p, from x0 to x1. */
export function cylX(context is Context, id is Id, p is Vector, r is ValueWithUnits, x0 is ValueWithUnits, x1 is ValueWithUnits)
{
    fCylinder(context, id, { "bottomCenter" : vector(x0, p[0], p[1]), "topCenter" : vector(x1, p[0], p[1]), "radius" : r });
}

/** A side-view polygon (y, z points) extruded along X from x0 to x1. */
export function prismX(context is Context, id is Id, pts is array, x0 is ValueWithUnits, x1 is ValueWithUnits)
{
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(x0, 0 * inch, 0 * inch), vector(1, 0, 0), vector(0, 1, 0)) });
    skPolyline(sketch, "outline", { "points" : concatenateArrays([pts, [pts[0]]]) });
    skSolve(sketch);
    opExtrude(context, id + "extrude", { "entities" : qSketchRegion(sketchId), "direction" : vector(1, 0, 0),
                "endBound" : BoundingType.BLIND, "endDepth" : x1 - x0 });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(sketchId, EntityType.BODY) });
}

/** Circles of radius r at each side-view point, joined by straight bands: a plate around rollers, or a belt path. */
export function capsuleChain(context is Context, id is Id, pts is array, r is ValueWithUnits, x0 is ValueWithUnits, x1 is ValueWithUnits)
{
    for (var i = 0; i < size(pts); i += 1)
    {
        cylX(context, id + ("c" ~ i), pts[i], r, x0, x1);
        if (i > 0)
        {
            const d = pts[i] - pts[i - 1];
            const n = vector(-d[1], d[0]) / norm(d) * r;
            prismX(context, id + ("band" ~ i), [pts[i - 1] + n, pts[i] + n, pts[i] - n, pts[i - 1] - n], x0, x1);
        }
    }
}

/** An annular sector about side-view point c, between angles a and b (theta convention above); rIn may be 0. */
export function sector(context is Context, id is Id, c is Vector, rIn is ValueWithUnits, rOut is ValueWithUnits, a is ValueWithUnits, b is ValueWithUnits,
    x0 is ValueWithUnits, x1 is ValueWithUnits)
{
    const n = 16;
    var pts = [];
    for (var i = 0; i <= n; i += 1)
        pts = append(pts, polar(c, rOut, a + (b - a) * i / n));
    if (rIn > 0 * inch)
    {
        for (var i = n; i >= 0; i -= 1)
            pts = append(pts, polar(c, rIn, a + (b - a) * i / n));
    }
    else
    {
        pts = append(pts, c);
    }
    prismX(context, id, pts, x0, x1);
}

// ---- Shared detail helpers (used by every subsystem file through Layout::) ----

/** A tube along X through side-view point p, outer radius ro and inner radius ri. */
export function tubeX(context is Context, id is Id, p is Vector, ro is ValueWithUnits, ri is ValueWithUnits, x0 is ValueWithUnits, x1 is ValueWithUnits)
{
    cylX(context, id, p, ro, x0, x1);
    cylX(context, id + "core", p, ri, x0 - 0.1 * inch, x1 + 0.1 * inch);
    // The core's id is a child of id, so qCreatedBy(id) holds it too: take it out of the targets.
    opBoolean(context, id + "hollow", { "tools" : qCreatedBy(id + "core", EntityType.BODY),
                "targets" : qSubtraction(qCreatedBy(id, EntityType.BODY), qCreatedBy(id + "core", EntityType.BODY)),
                "operationType" : BooleanOperationType.SUBTRACTION });
}

/** A round hole of radius r along X through side-view point p, cut from `targets`. */
export function cutX(context is Context, id is Id, p is Vector, r is ValueWithUnits, targets is Query)
{
    cylX(context, id + "tool", p, r, -20 * inch, 20 * inch);
    opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "tool", EntityType.BODY), "targets" : targets,
                "operationType" : BooleanOperationType.SUBTRACTION });
}

/** A sketch point at side-view point p on the plane x = x0, the plane's normal along s * X (s = 1 or -1); deleted with its sketch body. */
export function sketchPointX(context is Context, id is Id, x0 is ValueWithUnits, p is Vector, s is number) returns Query
{
    const sk = newSketchOnPlane(context, id, { "sketchPlane" : plane(vector(x0, 0 * inch, 0 * inch), vector(s, 0, 0), vector(0, s, 0)) });
    skPoint(sk, "p", { "position" : toSketchX(p, s) });
    skSolve(sk);
    return sketchEntityQuery(id, EntityType.VERTEX, "p");
}

/** Side-view point (y, z) in a sketch whose normal is s * X and x axis s * Y (its y axis is then +Z). */
export function toSketchX(p is Vector, s is number) returns Vector
{
    return vector(s * p[0], p[1]);
}

/** Places one FRCDesignLib Part Studio instance by its bounding box, for parts whose native orientation is unverified. Instantiates
 *  it, takes its thinnest box axis as its own axis (the shaft axis of a pulley, bearing, collar, spacer or gear; the thickness of a
 *  flat board or battery), and moves it so that axis lies along `frame`'s Z (reversed with `flip`) and its box centre lands on
 *  frame's origin, or with `sit` the centre of its bottom face. Returns the box extents along (frame X, frame Y, frame Z). */
export function placeCots(context is Context, id is Id, build is function, configuration is map, name is string, frame is CoordSystem,
    sit is boolean, flip is boolean) returns Vector
{
    var stage = "instantiate";
    try
    {
        const inst = newInstantiator(id + "inst");
        addInstance(inst, build, { "configuration" : configuration });   // "name" must be identifier-safe; the library names suffice
        instantiate(context, inst);
        stage = "measure";
        const all = qCreatedBy(id + "inst", EntityType.BODY);
        const solids = qBodyType(all, BodyType.SOLID);
        if (size(evaluateQuery(context, solids)) == 0)
            throw regenError("no solid bodies (" ~ size(evaluateQuery(context, all)) ~ " bodies in all)");
        const bb = evBox3d(context, { "topology" : solids, "tight" : true });
        const ext = bb.maxCorner - bb.minCorner;
        var axis = 0;
        for (var i in [1, 2])
        {
            if (ext[i] < ext[axis])
                axis = i;
        }
        const units = [X_DIRECTION, Y_DIRECTION, Z_DIRECTION];
        const zN = flip ? -units[axis] : units[axis];
        const xN = units[(axis + 1) % 3];
        var o = (bb.minCorner + bb.maxCorner) / 2;
        if (sit)
            o = o - zN * (ext[axis] / 2);
        stage = "move";
        opTransform(context, id + "place", { "bodies" : all, "transform" : toWorld(frame) * fromWorld(coordSystem(o, xN, zN)) });
        return vector(ext[(axis + 1) % 3], ext[(axis + 2) % 3], ext[axis]);
    }
    catch (e)
    {
        throw regenError("placeCots " ~ name ~ " failed at " ~ stage ~ ": " ~ toString(e));
    }
}

/** A 1/2 in hex shaft along X through side-view point p, from x0 to x1: a placeholder until the Robot Shaft premade is wired up
 *  (REFERENCES.md lists it). `round` gives a 1/2 in round dead shaft instead. */
export function shaftX(context is Context, id is Id, p is Vector, x0 is ValueWithUnits, x1 is ValueWithUnits, round is boolean)
{
    if (round)
    {
        cylX(context, id, p, 0.25 * inch, x0, x1);
    }
    else
    {
        var pts = [];
        for (var i = 0; i < 6; i += 1)
            pts = append(pts, polar(p, 0.25 * inch / cos(30 * degree), (30 + 60 * i) * degree));
        prismX(context, id, pts, x0, x1);
    }
    nameAndMaterial(context, qCreatedBy(id, EntityType.BODY), (round ? "1/2 in round dead shaft" : "1/2 in hex shaft") ~ " (placeholder: Robot Shaft)",
        round ? "Steel 4140" : "Aluminum 7075-T6", round ? 7.85 : 2.81, color(0.45, 0.45, 0.5));
}

/** Name, material (density in g/cm^3) and colour for every part in `parts`. */
export function nameAndMaterial(context is Context, parts is Query, name is string, materialName is string, density is number, look is Color)
{
    setProperty(context, { "entities" : parts, "propertyType" : PropertyType.NAME, "value" : name });
    setProperty(context, { "entities" : parts, "propertyType" : PropertyType.MATERIAL, "value" : material(materialName, density * gram / centimeter ^ 3) });
    setProperty(context, { "entities" : parts, "propertyType" : PropertyType.APPEARANCE, "value" : look });
}

/** Unites every body made under id + key into one part and gives it a name, colour and an estimate material for `massLb`. */
function finishBlock(context is Context, id is Id, key is string, name is string, look is Color, massLb is number) returns map
{
    const q = qCreatedBy(id + key, EntityType.BODY);
    if (size(evaluateQuery(context, q)) > 1)
        opBoolean(context, id + key + "unite", { "tools" : q, "operationType" : BooleanOperationType.UNION });
    setProperty(context, { "entities" : q, "propertyType" : PropertyType.NAME, "value" : name });
    setProperty(context, { "entities" : q, "propertyType" : PropertyType.APPEARANCE, "value" : look });
    const volume = evVolume(context, { "entities" : q });
    const density = massLb > 0 ? massLb * 0.45359237 * kilogram / volume : 0.0012 * gram / centimeter ^ 3;
    setProperty(context, { "entities" : q, "propertyType" : PropertyType.MATERIAL,
                "value" : material(massLb > 0 ? "Block estimate: " ~ name : "Reference (no mass)", density) });
    const isRobot = !match(name, ".*\\((deployed|steepest) ghost\\)|.*\\(reference\\)").hasMatch;
    return { "name" : name, "key" : key, "query" : q, "ghost" : false, "of" : "", "mass" : isRobot ? massLb : -1,
            "counts" : isRobot && name != "BATTERY" && name != "BUMPERS" };
}

/** Marks a block as the other end of `of`'s motion: checked for envelope and clashes, never counted. */
function ghost(block is map, of is string) returns map
{
    var b = block;
    b.ghost = true;
    b.of = of;
    b.mass = 0;
    b.counts = false;
    return b;
}

/** Shortest distance from segment a-b to the axis-aligned side-view rectangle [y0, y1, z0, z1]; 0 if they touch. */
function segmentRectDistance(a is Vector, b is Vector, rect is array) returns ValueWithUnits
{
    const n = 40;
    var best = 1000 * inch;
    for (var i = 0; i <= n; i += 1)
    {
        const p = a + (b - a) * i / n;
        const dy = max(rect[0] - p[0], max(0 * inch, p[0] - rect[1]));
        const dz = max(rect[2] - p[1], max(0 * inch, p[1] - rect[3]));
        best = min(best, sqrt(dy * dy + dz * dz));
    }
    return best;
}

/** Distance from point q to the ray from p along unit vector u. */
function rayPointDistance(p is Vector, u is Vector, q is Vector) returns ValueWithUnits
{
    const d = q - p;
    const t = d[0] * u[0] + d[1] * u[1];
    if (t < 0 * inch)
        return norm(d);
    return abs(d[0] * u[1] - d[1] * u[0]);
}

/** Inches (or degrees) to two decimals, for messages. */
function fmt(v) returns string
{
    if (v is ValueWithUnits && isAngle(v))
        return toString(roundToPrecision(v / degree, 1));
    return toString(roundToPrecision(v / inch, 2));
}
