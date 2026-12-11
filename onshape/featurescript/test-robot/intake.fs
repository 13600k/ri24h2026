FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");
Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
TubeConverter::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/7f62400703032fab9a7a3320", version : "fd1a825a7ff078f0d72ff512");
BeltPulley::import(path : "028ca8fb10baf53e1f6fce96/821c8b51ed0953526b51926e/2a05bf271725b7afd76cabe0", version : "b50ff3455a441cd3a10d647a");
BeltChain::import(path : "53c0b14cad92676c14e04e97/d57e760b97ca87ae9c9ce864/59c07f39dcb84652c3dbbf0f", version : "e2bb9074be8398af15f2f083");

// Over-bumper slapdown ground intake for the Test Robot document (registry robots.test-robot): a test design, not a real robot.
// Modelled from the FRC reference KB brief (uv run scripts/kb.py brief intake-ground); see REFERENCES.md beside this file.
// Source of truth: onshape/featurescript/test-robot/intake.fs in the repo. Push with scripts/onshape_push.mjs; do not edit in Onshape.
// Premade features (onshape/catalog/features.json) are called through the generated wrappers at the end of this file;
// after changing an import, run node scripts/premade.mjs sync onshape/featurescript/test-robot/intake.fs.
// Robot coordinates (same as drivetrain.fs): origin at the frame centre on the frame's bottom plane, +Z up, front = -Y.
// All layout numbers below are inches. Points in the side view are [y, z].

const FRAME_SIZE_BOUNDS = { (meter) : [0.25, 0.6858, 1.5], (inch) : 27 } as LengthBoundSpec;
const FLOOR_CLEARANCE_BOUNDS = { (meter) : [0.0, 0.0254, 0.1], (inch) : 1 } as LengthBoundSpec;
const STOW_ANGLE_BOUNDS = { (degree) : [30, 126, 180] } as AngleBoundSpec;

const RAIL_HEIGHT = 1;            // 2x1 frame rail, lying flat (drivetrain.fs)
const BUMPER_DEPTH = 3.5;         // 1/4 gap + 3/4 plywood + 2.5 noodle (assumed; KB fact bumper-clearance-and-gap gives the gap)
const BUMPER_FLOOR_GAP = 0.75;    // KB fact bumper-clearance-and-gap
const BUMPER_HEIGHT = 5;          // two 2.5 in noodles (assumed)
const PLATE = 0.25;               // 1/4 in plates: polycarbonate arms (KB: outside the frame), aluminium pivot plates
const PIVOT_PLATE_X = 11.5;       // inner face of the fixed pivot plates, over the side rails
const ARM_PLATE_X = 12.25;        // inner face of the arm plates; the gap between holds the motor belt and pivot chain
const SHAFT_HALF = 13.35;         // shafts end inside the 13.5 in frame perimeter
const WHEEL_D = 2.25;             // compliant wheels (4946-2026: 2.25 in, 10 across)
const WHEEL_W = 1;
const BEARING_OD = 1.125;         // flanged 1/2 in rounded-hex bearing (KB pattern: every shaft in both plates)
const STOW_HEADROOM = 0.25;       // minimum clearance the fit check accepts

export enum IntakePosition
{
    annotation { "Name" : "Deployed" }
    DEPLOYED,
    annotation { "Name" : "Stowed" }
    STOWED
}

annotation { "Feature Type Name" : "Ground intake",
        "Feature Type Description" : "Over-bumper slapdown intake: polycarbonate arms on a pivot over the front rail, two compliant-wheel rollers and a driven pivot roller, belt-driven by a Kraken X60, pivoted by a Kraken X60 and planetary through #25 chain." }
export const groundIntake = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Position" }
        definition.position is IntakePosition;

        annotation { "Name" : "Frame outer size" }
        isLength(definition.frameSize, FRAME_SIZE_BOUNDS);

        annotation { "Name" : "Frame bottom above floor", "Description" : "Assumed 1 in for the swerve modules; set it from the module's datasheet." }
        isLength(definition.floorClearance, FLOOR_CLEARANCE_BOUNDS);

        annotation { "Name" : "Stow rotation" }
        isAngle(definition.stowAngle, STOW_ANGLE_BOUNDS);
    }
    {
        const half = definition.frameSize / inch / 2;
        const floorZ = -definition.floorClearance / inch;
        const bumper = { "y0" : -half - BUMPER_DEPTH, "y1" : -half, "z0" : floorZ + BUMPER_FLOOR_GAP, "z1" : floorZ + BUMPER_FLOOR_GAP + BUMPER_HEIGHT };

        // Side-view layout, deployed. P: pivot axis (also the driven first roller), R2: top roller over the bumper corner,
        // R1: front roller ahead of the bumper. Solved so the arm clears the bumper deployed and stows inside the perimeter.
        const P = [-half + 1.5, 9];
        const R2d = [-half - 3, 8.5];
        const R1d = [-half - 7, floorZ + 3.5];
        const M = rotateYZ([P[0] + 4, P[1]], P, 20 * degree); // both motors: above and behind the pivot, clear of the arm's swing

        const fit = fitCheck(P, R2d, R1d, bumper, -half, definition.stowAngle);
        if (fit.deployed < STOW_HEADROOM)
        {
            throw regenError("Deployed arm is only " ~ roundToPrecision(fit.deployed, 2) ~ " in from the bumper.", ["frameSize"]);
        }
        if (fit.stowedFront < -half)
        {
            throw regenError("Stowed arm sticks " ~ roundToPrecision(-half - fit.stowedFront, 2) ~ " in past the frame perimeter.", ["stowAngle"]);
        }
        reportFeatureInfo(context, id, "Deployed: " ~ roundToPrecision(fit.deployed, 2) ~ " in over the bumper. Stowed: inside the frame perimeter, top " ~
                    roundToPrecision(fit.stowedTop - floorZ, 1) ~ " in above the floor.");

        const a = definition.position == IntakePosition.STOWED ? -definition.stowAngle : 0 * degree;
        const R2 = rotateYZ(R2d, P, a);
        const R1 = rotateYZ(R1d, P, a);

        // Fixed pivot plates (aluminium) stand on the side rails and carry the pivot bearings and both motors.
        const pivotOutline = [[-half, RAIL_HEIGHT], [-half + 4, RAIL_HEIGHT], [M[0] + 1.45, 8], [M[0] + 1.45, M[1] + 1.55],
                [P[0] + 1.5, M[1] + 1.55], [-half, P[1] + 1.5]];
        for (var s in [-1, 1])
        {
            const side = s < 0 ? "L" : "R";
            const x0 = s < 0 ? -PIVOT_PLATE_X - PLATE : PIVOT_PLATE_X;
            polygonPlate(context, id + ("pivotPlate" ~ side), x0, pivotOutline, "Intake pivot plate " ~ side, false);
            bore(context, id + ("pivotBore" ~ side), x0, P, qCreatedBy(id + ("pivotPlate" ~ side), EntityType.BODY));

            // Arm plates (polycarbonate): pivot hub, top roller and front roller joined by bars.
            const ax0 = s < 0 ? -ARM_PLATE_X - PLATE : ARM_PLATE_X;
            armPlate(context, id + ("arm" ~ side), ax0, P, R2, R1, "Intake arm plate " ~ side);
            for (var j = 0; j < 3; j += 1)
            {
                bore(context, id + ("armBore" ~ side ~ j), ax0, [P, R2, R1][j], qCreatedBy(id + ("arm" ~ side), EntityType.BODY));
            }
        }

        // Shafts: 1/2 in hex through both arm plates; R0 rides the pivot axis so the roller belts never change length.
        hexShaft(context, id + "shaftR0", P, "Intake pivot roller shaft");
        hexShaft(context, id + "shaftR2", R2, "Intake top roller shaft");
        hexShaft(context, id + "shaftR1", R1, "Intake front roller shaft");

        // Pivot roller: a 2 in polycarbonate tube between the pivot plates.
        tubeRoller(context, id + "rollerR0", P, PIVOT_PLATE_X - 0.25, 1, 1 / 16);

        // Compliant wheels: 10 across the front roller (as 4946-2026), 8 on the top roller.
        wheels(context, id + "wheelsR1", R1, 10, ARM_PLATE_X - 1);
        wheels(context, id + "wheelsR2", R2, 8, ARM_PLATE_X - 1);

        // Cross tube ties the arm plates so both arms move together (KB checklist: a stiff connection between the arms).
        crossTube(context, id + "crossTube", R2, R1);

        // Roller drive: Kraken X60 on the right pivot plate, 12T:24T HTD 5 mm into R0, then 24T:24T up the arm.
        belt(context, id + "beltMotor", PIVOT_PLATE_X + PLATE + 0.07, M, P, 12, 24);
        belt(context, id + "beltR0R2", ARM_PLATE_X + PLATE + 0.05, P, R2, 24, 24);
        belt(context, id + "beltR2R1", ARM_PLATE_X + PLATE + 0.45, R2, R1, 24, 24);

        // Pivot drive: Kraken X60 + planetary on the left pivot plate, #25 chain 12T:48T to a sprocket on the left arm plate.
        pivotChain(context, id + "pivotChain", -(PIVOT_PLATE_X + ARM_PLATE_X + PLATE) / 2, M, P);
        fCylinder(context, id + "planetary", {
                    "bottomCenter" : world(-PIVOT_PLATE_X, M),
                    "topCenter" : world(-PIVOT_PLATE_X + 2.25, M),
                    "radius" : 1.125 * inch
                });
        nameBodies(context, qCreatedBy(id + "planetary", EntityType.BODY), "Intake pivot planetary (placeholder)");
        const motors = newInstantiator(id + "motors");
        addInstance(motors, Kraken::build, { "transform" : toWorld(coordSystem(world(PIVOT_PLATE_X, M), Y_DIRECTION, X_DIRECTION)) });
        addInstance(motors, Kraken::build, { "transform" : toWorld(coordSystem(world(-PIVOT_PLATE_X + 2.25, M), Y_DIRECTION, -X_DIRECTION)) });
        instantiate(context, motors);

        // Mate connectors on the pivot axis, for a revolute mate if the intake is ever inserted as a moving part.
        opMateConnector(context, id + "pivotFixed", {
                    "coordSystem" : coordSystem(world(PIVOT_PLATE_X + PLATE, P), Y_DIRECTION, X_DIRECTION),
                    "owner" : qCreatedBy(id + "pivotPlateR", EntityType.BODY)
                });
        opMateConnector(context, id + "pivotArm", {
                    "coordSystem" : coordSystem(world(ARM_PLATE_X, P), Y_DIRECTION, X_DIRECTION),
                    "owner" : qCreatedBy(id + "armR", EntityType.BODY)
                });
    });

/** A side-view point [y, z] at x, as a world position (inches). */
function world(x is number, p is array) returns Vector
{
    return vector(x, p[0], p[1]) * inch;
}

/** Rotates the side-view point p about c by angle a (positive turns +Y toward +Z). */
function rotateYZ(p is array, c is array, a is ValueWithUnits) returns array
{
    const dy = p[0] - c[0];
    const dz = p[1] - c[1];
    return [c[0] + dy * cos(a) - dz * sin(a), c[1] + dy * sin(a) + dz * cos(a)];
}

/** Distance from point p to the axis-aligned rectangle r (0 inside). */
function pointRectDistance(p is array, r is map) returns number
{
    const dy = max([r.y0 - p[0], 0, p[0] - r.y1]);
    const dz = max([r.z0 - p[1], 0, p[1] - r.z1]);
    return sqrt(dy * dy + dz * dz);
}

/** Sampled distance from segment ab to rectangle r. */
function segmentRectDistance(a is array, b is array, r is map) returns number
{
    var best = inf;
    for (var i = 0; i <= 100; i += 1)
    {
        const t = i / 100;
        best = min(best, pointRectDistance([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], r));
    }
    return best;
}

/**
 * Fit check on the side view: the deployed arm's clearance to the bumper (plate bars and wheels), and where the stowed
 * arm's wheels end up (front-most y and top z). The KB fit checklist asks for both.
 */
function fitCheck(P is array, R2 is array, R1 is array, bumper is map, front is number, stowAngle is ValueWithUnits) returns map
{
    const r = WHEEL_D / 2;
    const deployed = min([segmentRectDistance(P, R2, bumper) - 1, segmentRectDistance(R2, R1, bumper) - r,
                pointRectDistance(P, bumper) - 1.5]);
    const s2 = rotateYZ(R2, P, -stowAngle);
    const s1 = rotateYZ(R1, P, -stowAngle);
    return { "deployed" : deployed, "stowedFront" : min(s1[0], s2[0]) - r, "stowedTop" : max(s1[1], s2[1]) + r };
}

function nameBodies(context is Context, bodies is Query, name is string)
{
    setProperty(context, { "entities" : bodies, "propertyType" : PropertyType.NAME, "value" : name });
}

/** Unions everything created under id into one body, when there is more than one. */
function unionCreated(context is Context, id is Id, unionId is Id)
{
    const bodies = qCreatedBy(id, EntityType.BODY);
    if (size(evaluateQuery(context, bodies)) > 1)
    {
        opBoolean(context, unionId, { "tools" : bodies, "operationType" : BooleanOperationType.UNION });
    }
}

/** Sketch plane at x, normal +X: sketch u is world Y, sketch v is world Z. */
function sidePlane(x is number) returns Plane
{
    return plane(vector(x, 0, 0) * inch, X_DIRECTION, Y_DIRECTION);
}

/** A closed polygon (side view) extruded PLATE thick in +X from x0. */
function polygonPlate(context is Context, id is Id, x0 is number, outline is array, name is string, clear is boolean)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sidePlane(x0) });
    for (var i = 0; i < size(outline); i += 1)
    {
        const a = outline[i];
        const b = outline[(i + 1) % size(outline)];
        skLineSegment(sketch, "edge" ~ i, { "start" : vector(a[0], a[1]) * inch, "end" : vector(b[0], b[1]) * inch });
    }
    skSolve(sketch);
    opExtrude(context, id + "body", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : X_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : PLATE * inch
            });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    unionCreated(context, id + "body", id + "union");
    nameBodies(context, qCreatedBy(id, EntityType.BODY), name);
    if (clear)
    {
        setProperty(context, { "entities" : qCreatedBy(id, EntityType.BODY), "propertyType" : PropertyType.APPEARANCE,
                    "value" : color(0.75, 0.85, 0.95, 0.5) });
    }
}

/** A bar of half-width w from a to b (side view), as a 4-point outline. */
function barOutline(a is array, b is array, w is number) returns array
{
    const dy = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = sqrt(dy * dy + dz * dz);
    const n = [-dz / l * w, dy / l * w];
    return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
}

/** Polycarbonate arm plate: discs at P (1.5), R2 (1.0) and R1 (0.85) joined by bars, unioned into one part. */
function armPlate(context is Context, id is Id, x0 is number, P is array, R2 is array, R1 is array, name is string)
{
    polygonPlate(context, id + "bar1", x0, barOutline(P, R2, 1), name, false);
    polygonPlate(context, id + "bar2", x0, barOutline(R2, R1, 0.85), name, false);
    const hubs = [[P, 1.5], [R2, 1], [R1, 0.85]];
    for (var i = 0; i < 3; i += 1)
    {
        fCylinder(context, id + ("hub" ~ i), {
                    "bottomCenter" : world(x0, hubs[i][0]),
                    "topCenter" : world(x0 + PLATE, hubs[i][0]),
                    "radius" : hubs[i][1] * inch
                });
    }
    opBoolean(context, id + "union", { "tools" : qCreatedBy(id, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
    nameBodies(context, qCreatedBy(id, EntityType.BODY), name);
    setProperty(context, { "entities" : qCreatedBy(id, EntityType.BODY), "propertyType" : PropertyType.APPEARANCE,
                "value" : color(0.75, 0.85, 0.95, 0.5) });
}

/** Bearing bore through a plate at c, with the flanged bearing that fills it (bearing captured by the plate). */
function bore(context is Context, id is Id, x0 is number, c is array, plate is Query)
{
    fCylinder(context, id + "cut", {
                "bottomCenter" : world(x0 - 0.1, c),
                "topCenter" : world(x0 + PLATE + 0.1, c),
                "radius" : BEARING_OD / 2 * inch
            });
    opBoolean(context, id + "subtract", { "tools" : qCreatedBy(id + "cut", EntityType.BODY), "targets" : plate,
                "operationType" : BooleanOperationType.SUBTRACTION });
    fCylinder(context, id + "bearing", {
                "bottomCenter" : world(x0, c),
                "topCenter" : world(x0 + PLATE, c),
                "radius" : BEARING_OD / 2 * inch
            });
    fCylinder(context, id + "bore", {
                "bottomCenter" : world(x0 - 0.1, c),
                "topCenter" : world(x0 + PLATE + 0.1, c),
                "radius" : 0.3 * inch
            });
    opBoolean(context, id + "ring", { "tools" : qCreatedBy(id + "bore", EntityType.BODY), "targets" : qCreatedBy(id + "bearing", EntityType.BODY),
                "operationType" : BooleanOperationType.SUBTRACTION });
    nameBodies(context, qCreatedBy(id + "bearing", EntityType.BODY), "1/2 in hex flanged bearing (1.125 in OD)");
}

/** 1/2 in hex shaft along X through the side-view point c, ending inside the frame perimeter. */
function hexShaft(context is Context, id is Id, c is array, name is string)
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sidePlane(-SHAFT_HALF) });
    const r = 0.25 / cos(30 * degree);
    for (var i = 0; i < 6; i += 1)
    {
        const a0 = (60 * i + 30) * degree;
        const a1 = (60 * (i + 1) + 30) * degree;
        skLineSegment(sketch, "edge" ~ i, {
                    "start" : vector(c[0] + r * cos(a0), c[1] + r * sin(a0)) * inch,
                    "end" : vector(c[0] + r * cos(a1), c[1] + r * sin(a1)) * inch
                });
    }
    skSolve(sketch);
    opExtrude(context, id + "body", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : X_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * SHAFT_HALF * inch
            });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    nameBodies(context, qCreatedBy(id + "body", EntityType.BODY), name);
}

/** Thin-wall tube roller of outer radius r and wall t between -halfLength and +halfLength. */
function tubeRoller(context is Context, id is Id, c is array, halfLength is number, r is number, t is number)
{
    fCylinder(context, id + "outer", { "bottomCenter" : world(-halfLength, c), "topCenter" : world(halfLength, c), "radius" : r * inch });
    fCylinder(context, id + "inner", { "bottomCenter" : world(-halfLength - 0.1, c), "topCenter" : world(halfLength + 0.1, c), "radius" : (r - t) * inch });
    opBoolean(context, id + "hollow", { "tools" : qCreatedBy(id + "inner", EntityType.BODY), "targets" : qCreatedBy(id + "outer", EntityType.BODY),
                "operationType" : BooleanOperationType.SUBTRACTION });
    nameBodies(context, qCreatedBy(id + "outer", EntityType.BODY), "Intake pivot roller (2 in polycarbonate tube)");
}

/** n compliant wheels evenly spread on the shaft at c, centres within +-span. */
function wheels(context is Context, id is Id, c is array, n is number, span is number)
{
    const first = -span + WHEEL_W / 2;
    const step = (2 * span - WHEEL_W) / (n - 1);
    for (var i = 0; i < n; i += 1)
    {
        const x = first + i * step;
        fCylinder(context, id + ("wheel" ~ i), {
                    "bottomCenter" : world(x - WHEEL_W / 2, c),
                    "topCenter" : world(x + WHEEL_W / 2, c),
                    "radius" : WHEEL_D / 2 * inch
                });
    }
    nameBodies(context, qCreatedBy(id, EntityType.BODY), "2.25 in compliant wheel (placeholder)");
}

/** 2x1 box tube between the arm plates at the middle of R2-R1, 2 in along the arm, drilled by the premade Tube Converter. */
function crossTube(context is Context, id is Id, R2 is array, R1 is array)
{
    const dy = R1[0] - R2[0];
    const dz = R1[1] - R2[1];
    const l = sqrt(dy * dy + dz * dz);
    const u = [dy / l, dz / l];
    const n = [-u[1], u[0]];
    const m = [(R2[0] + R1[0]) / 2, (R2[1] + R1[1]) / 2];
    const corner = function(su, sn) { return [m[0] + u[0] * su + n[0] * sn, m[1] + u[1] * su + n[1] * sn]; };
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sidePlane(-ARM_PLATE_X) });
    const pts = [corner(-1, -0.5), corner(1, -0.5), corner(1, 0.5), corner(-1, 0.5)];
    for (var i = 0; i < 4; i += 1)
    {
        skLineSegment(sketch, "edge" ~ i, { "start" : vector(pts[i][0], pts[i][1]) * inch, "end" : vector(pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]) * inch });
    }
    skSolve(sketch);
    opExtrude(context, id + "blank", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : X_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 2 * ARM_PLATE_X * inch
            });
    opDeleteBodies(context, id + "deleteSketch", { "entities" : qCreatedBy(id + "sketch", EntityType.BODY) });
    tubeConverter(context, id + "tube", {
                "body" : qCreatedBy(id + "blank", EntityType.BODY),
                "wall" : 0.0625 * inch,
                "is_custom_name" : true,
                "custom_name" : "Intake cross tube (2x1x1/16)"
            });
}

/** HTD 5 mm belt and pulleys from a to b in the side plane at x, with the premade Belt & Pulley Gen. */
function belt(context is Context, id is Id, x is number, a is array, b is array, teethA is number, teethB is number)
{
    const sketch = newSketchOnPlane(context, id + "centres", { "sketchPlane" : sidePlane(x) });
    skCircle(sketch, "a", { "center" : vector(a[0], a[1]) * inch, "radius" : 0.25 * inch });
    skCircle(sketch, "b", { "center" : vector(b[0], b[1]) * inch, "radius" : 0.25 * inch });
    skSolve(sketch);
    beltPulleyGen(context, id + "gen", {
                "points" : qUnion([sketchEntityQuery(id + "centres", EntityType.EDGE, "a"), sketchEntityQuery(id + "centres", EntityType.EDGE, "b")]),
                "ptooth1" : teethA,
                "ptooth2" : teethB,
                "boreDiam" : 0.5 * inch,
                "boreDiam2" : 0.5 * inch
            });
    opDeleteBodies(context, id + "deleteCentres", { "entities" : qCreatedBy(id + "centres", EntityType.BODY) });
}

/** #25 chain from a 12T sprocket at the pivot motor (m) to a 48T sprocket on the arm at the pivot (p), with the premade Belt & Chain Gen. */
function pivotChain(context is Context, id is Id, x is number, m is array, p is array)
{
    const small = 0.25 / sin(180 / 12 * degree) / 2;
    const big = 0.25 / sin(180 / 48 * degree) / 2;
    const sketch = newSketchOnPlane(context, id + "pitch", { "sketchPlane" : sidePlane(x) });
    skCircle(sketch, "small", { "center" : vector(m[0], m[1]) * inch, "radius" : small * inch });
    skCircle(sketch, "big", { "center" : vector(p[0], p[1]) * inch, "radius" : big * inch });
    skSolve(sketch);
    beltChainGen(context, id + "chain", {
                "gen" : BeltChain::genType.CHAIN,
                "guides" : [{ "c" : sketchEntityQuery(id + "pitch", EntityType.EDGE, "small"), "i" : true, "t" : false },
                        { "c" : sketchEntityQuery(id + "pitch", EntityType.EDGE, "big"), "i" : true, "t" : false }]
            });
    for (var s in [["small", m, small, "12T #25 sprocket (placeholder)"], ["big", p, big, "48T #25 sprocket (placeholder)"]])
    {
        fCylinder(context, id + s[0], {
                    "bottomCenter" : world(x - 0.06, s[1]),
                    "topCenter" : world(x + 0.06, s[1]),
                    "radius" : (s[2] + 0.1) * inch
                });
        nameBodies(context, qCreatedBy(id + s[0], EntityType.BODY), s[3]);
    }
    opDeleteBodies(context, id + "deletePitch", { "entities" : qCreatedBy(id + "pitch", EntityType.BODY) });
}

// BEGIN premade tube-converter (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Tube Converter (Julia's Featurescripts / V182 / Tube Converter): Convert a solid prism-ish to an optionally hole-patterned tube.
 * Calls TubeConverter::myFeature with every parameter at its default; `overrides` replaces any of them by name.
 */
function tubeConverter(context is Context, id is Id, overrides is map)
{
    var definition = {
            "body" : qNothing(),
            "wall" : 0.125 * inch,
            "do_holes" : true,
            "directionHint" : qNothing(),
            "excRegions" : qNothing(),
            "TwoInStyle" : TubeConverter::TwoInStyle.CITRUS,
            "OneInStyle" : TubeConverter::OneInStyle.ONEROW,
            "mike" : false,
            "holeSpacing" : 0.5 * inch,
            "rowDist" : 1 * inch,
            "myHoleSize" : 0.196 * inch,
            "holeMargin" : 0 * inch,
            "patternBase" : TubeConverter::PatternBase.CENTERED,
            "fixedFace" : qNothing(),
            "patternOfs" : 0 * inch,
            "marginOffset" : 0 * inch,
            "maxStyle" : TubeConverter::MAXStyle.NORMAL,
            "is_custom_name" : false,
            "custom_name" : "",
            "is_metric_name" : false
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("tubeConverter: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    TubeConverter::myFeature(context, id, definition);
}
// END premade tube-converter

// BEGIN premade belt-pulley-gen (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Belt & Pulley Gen (2471 FeatureScripts / V54 / Belt & Pulley Gen): Generates pulleys and/or belts, checks center distance and notifies the user of a corrected distance if needed.
 * Calls BeltPulley::beltPulleyGen with every parameter at its default; `overrides` replaces any of them by name.
 */
function beltPulleyGen(context is Context, id is Id, overrides is map)
{
    var definition = {
            "gen" : BeltPulley::GenType.BELT_PULLEY,
            "pitch" : BeltPulley::Pitch.HTD5,
            "width" : 9,
            "ptooth1" : 12,
            "ptooth2" : 12,
            "ptooth" : 12,
            "bore" : BeltPulley::Bore.CIRCULAR,
            "boreDiam" : 0.38 * inch,
            "flanged" : false,
            "flangeWidth" : 0.0625 * inch,
            "flangeHeight" : 0.04 * inch,
            "bore2" : BeltPulley::Bore.CIRCULAR,
            "boreDiam2" : 0.38 * inch,
            "flanged2" : false,
            "flangeWidth2" : 0.0625 * inch,
            "flangeHeight2" : 0.04 * inch,
            "expansion" : 0.005 * inch,
            "points" : qNothing(),
            "direction" : false,
            "offset" : 0 * inch,
            "noRound" : true
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("beltPulleyGen: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    BeltPulley::beltPulleyGen(context, id, definition);
}
// END premade belt-pulley-gen

// BEGIN premade belt-chain-gen (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Belt & Chain Gen (Belt & Chain Gen / V26 / BeltChainGen): Creates a belt or chain. Developed by Jonathan Mi & Andrew Card and derived from Joshua Wang's Configurable Parts Featurescripts (https://www.frcdesign.org/resources/featurescripts/).
 * Calls BeltChain::BeltChainGen with every parameter at its default; `overrides` replaces any of them by name.
 */
function beltChainGen(context is Context, id is Id, overrides is map)
{
    var definition = {
            "gen" : BeltChain::genType.BELT,
            "pitch" : BeltChain::beltType.HTD5,
            "d" : false,
            "width" : 9 * millimeter,
            "chainPitch" : BeltChain::chainType.A25,
            "teeth" : false,
            "startingOffset" : false,
            "offsetBound" : BeltChain::OffsetType.ENTITY,
            "refPlane" : qNothing(),
            "offsetDistance" : 0 * inch,
            "flipOffset" : false,
            "guides" : [],
            "m" : false,
            "disableBeltValidation" : false
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("beltChainGen: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    BeltChain::BeltChainGen(context, id, definition);
}
// END premade belt-chain-gen
