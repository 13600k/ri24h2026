FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
Layout::import(path : "ca8bceee19e30266aea8d06d", version : "c2309b9859f6609a55b5663c");
Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
MotorMounting::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/f7d2fd67eee8b713d4a91fb3", version : "868a58171558c9291f1d3ef8");
BeltChain::import(path : "53c0b14cad92676c14e04e97/d57e760b97ca87ae9c9ce864/59c07f39dcb84652c3dbbf0f", version : "e2bb9074be8398af15f2f083");
Bearing::import(path : "836cd26e60025118646fa104/012dfd9839386d9ff4af51d2/9fe8615fbcd734feb310f8f1", version : "0eacb182c42f76b9e916c0f1");
HTDPulley::import(path : "7348c911d6b36d3b222c1dfe/5db200ca6057ca8ec4e643fd/b568cf62768f549c2f067e7c", version : "6d6f16d6248e74f86263364a");

// Intake for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Intake": a full-width slapdown over the front bumper.
// Source of truth: onshape/featurescript/trench-drum-2026/intake.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
// Laid out by layout.fs (Layout::) and swing-checked there (Block CAD). References: kb/curated/patterns/intake.md; facts
// intake-arm-plate-material-trade (9470: 1/4 in SRPP arms), intake-pivot-drives (6800: coaxial reducer at the pivot).
// - Two 1/4 in SRPP arm plates pivot outboard of the floor and pivot side plates (indexer.fs): the left arm on the pivot gearbox's
//   output hex, the right arm on a bearing over the dead pivot shaft. A 1/2 in tube ties the arms inside the roller arc.
// - Three 2 in polycarbonate-tube rollers on the arms: R1 at FUEL centre height, R15 and R2 over the bumper. R1 is driven by an inline
//   Kraken X60 at its left end; stock 60T HTD 5 mm belts carry R1 to R15 (outboard right) and R15 to R2 (outboard left), one layer
//   a side so a stowed intake stays inside the 13.5 in frame half-width.
// - The pivot roller is an idler on the dead pivot shaft, carried by the right side plate and a hanger off a cross tube under the ramp.
// - Pivot drive: a Kraken X60 on a MAXPlanetary, its output face on the left side plate, coaxial with the pivot (the left 5 in of the
//   pivot is a dead FUEL lane, ruled in REFERENCES.md).
// - Acetal hard stops on the side plates' outer faces, in the arms' plane near the pivot, set the deployed and stowed angles.
// - The arms are not pocketed: they are 2.5 in bands of SRPP (0.78 g/cc), so Part Lighten would save under 0.1 lb.
// Premade wrappers are generated at the end: node scripts/premade.mjs sync onshape/featurescript/trench-drum-2026/intake.fs.

const ARM_T = 0.25 * inch;
const BEARING_BORE = 1.125 * inch;          // FR8ZZ flanged bearing OD
const PULLEY_PD = 20 * 5 / PI * millimeter; // 20T HTD 5 mm
const FLOOR_PLATE_T = 0.1875 * inch;        // the floor and pivot side plates (indexer.fs PLATE_T): the hard stops bolt to their outer faces
const STOP_R = 0.25 * inch;                  // 1/2 in acetal hard-stop buttons
const STOP_ALONG = 0.6 * inch;               // out from the pivot along the arm's edge (further out, the deployed stop leaves the frame)
const ARM_BELT_X = 12.85 * inch;            // one 9 mm belt layer outboard of each arm: R1-R15 on the right, R15-R2 on the left
const PULLEY_20T = { "List_b49DPDa7oomn2X" : "_20t_x_9mm" };   // "20t x 9mm" (probed in FeatureScript, 2026-12-15)
const GEARBOX_LEN = 2.25 * inch;            // MAXPlanetary, two stages, output face to motor face (provisional until the COTS import)
const HANGER_X = -6.375 * inch;             // pivot roller hanger, clear of the X60's back cap

annotation { "Feature Type Name" : "Trench Drum intake",
        "Feature Type Description" : "Slapdown intake: SRPP arms, three belted rollers, inline X60, idler pivot roller and the coaxial pivot drive." }
export const trenchDrumIntake = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Deployed", "Description" : "Arms down over the bumper; off is the stowed start configuration." }
        definition.deployed is boolean;
    }
    {
        var step = "start";
        try
        {
            const turn = definition.deployed ? 0 * degree : Layout::intakeStowAngle();
            const p = Layout::intakePoints(turn);
            const px = Layout::INTAKE_PLATE_X;
            const hi = Layout::HOPPER_INNER_HALF;
            const rr = Layout::INTAKE_ROLLER_D / 2;
            const fl = Layout::MOTOR_LEN;
            const chain = [p.pivot, p.r2, p.r15, p.r1];

            step = "Arm plates ----";
            // ---- Arm plates ----
            var arms = [];
            for (var s in [-1, 1])
            {
                const aid = id + ("arm" ~ (s + 1));
                Layout::capsuleChain(context, aid, chain, Layout::INTAKE_PLATE_R, s > 0 ? px : -px - ARM_T, s > 0 ? px + ARM_T : -px);
                opBoolean(context, aid + "unite", { "tools" : qCreatedBy(aid, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
                arms = append(arms, qCreatedBy(aid, EntityType.BODY));
            }
            const bothArms = qUnion(arms);
            for (var k in ["r2", "r15"])
                Layout::cutX(context, id + ("bore" ~ k), p[k], BEARING_BORE / 2, bothArms);
            Layout::cutX(context, id + "borer1", p.r1, BEARING_BORE / 2, arms[1]);            // R1's left end is its motor's
            Layout::cutX(context, id + "pivotBoreR", p.pivot, BEARING_BORE / 2, arms[1]);      // FR8 bearing on the dead pivot shaft
            hexCutX(context, id + "pivotHexL", p.pivot, 0.5 * inch, turn, arms[0]);             // gearbox output hex
            Layout::nameAndMaterial(context, bothArms, "Intake arm 1/4 SRPP", "Polypropylene, self-reinforced (SRPP)", 0.78, color(1.0, 0.55, 0.0));

            step = "Arm tie";
            // Arm tie: a 1/2 in round tube between the arms, on the inside of the roller arc between R15 and R2.
            const span = p.r2 - p.r15;
            const inward = vector(span[1], -span[0]) / norm(span);
            const tieAt = (p.r2 + p.r15) / 2 + inward * 0.9 * inch;   // inside the 1.25 in arm band
            Layout::tubeX(context, id + "armTie", tieAt, 0.25 * inch, 0.19 * inch, -px, px);
            Layout::nameAndMaterial(context, qCreatedBy(id + "armTie", EntityType.BODY), "Intake arm tie 1/2 OD tube", "Aluminum 6061-T6", 2.70,
                color(0.75, 0.75, 0.78));

            step = "Arm rollers";
            // ---- Arm rollers: 2 in OD x 1/16 wall polycarbonate tube ----
            const wall = 0.0625 * inch;
            Layout::tubeX(context, id + "rollerR2", p.r2, rr, rr - wall, -px + 0.05 * inch, px - 0.05 * inch);
            Layout::tubeX(context, id + "rollerR15", p.r15, rr, rr - wall, -px + 0.05 * inch, px - 0.05 * inch);
            Layout::tubeX(context, id + "rollerR1", p.r1, rr, rr - wall, -px + fl + 0.25 * inch, px - 0.05 * inch);
            Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "rollerR2", EntityType.BODY), qCreatedBy(id + "rollerR15", EntityType.BODY),
                        qCreatedBy(id + "rollerR1", EntityType.BODY)]), "Intake roller 2 in polycarbonate tube", "Polycarbonate", 1.20, color(0.85, 0.85, 0.9, 0.6));

            step = "R1 motor";
            // ---- R1 motor: Kraken X60 inline at R1's left end, on a plate stood off the left arm along the arm toward R15. Belt A takes
            //      R1's power out of its right end, through the right arm (the motor has no through shaft, so it cannot sit on that end) ----
            const along = (p.r15 - p.r1) / norm(p.r15 - p.r1);
            const inst = newInstantiator(id + "krakens");
            addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(-px + fl, p.r1[0], p.r1[1]), along3(along), X_DIRECTION)) });
            armMotorPlate(context, id + "r1Plate", p.r1, along, -px + fl, -px, -1);

            step = "Belts";
            // ---- Belts: R1 to R15 outboard right, R15 to R2 outboard left; 60T HTD 5 mm on 20T pulleys ----
            belt(context, id + "beltA", p.r1, p.r15, ARM_BELT_X);
            belt(context, id + "beltB", p.r15, p.r2, -ARM_BELT_X);
            const pulleys = [["r1", 1], ["r15", 1], ["r15", -1], ["r2", -1]];
            for (var k = 0; k < size(pulleys); k += 1)
            {
                const at = p[pulleys[k][0]];
                const s = pulleys[k][1];
                Layout::placeCots(context, id + ("pulley" ~ k), HTDPulley::build, PULLEY_20T, "Intake pulley HTD 20T",
                    coordSystem(vector(s * ARM_BELT_X, at[0], at[1]), Y_DIRECTION, vector(s, 0, 0)), false, false);
            }
            step = "Bearings in both arms at each roller";
            // Bearings in both arms at each roller (flange outboard), one at the right arm's pivot; placeholder hex shafts to the pulleys.
            var n = 0;
            for (var k in ["r1", "r15", "r2"])
            {
                for (var s in (k == "r1" ? [1] : [-1, 1]))
                {
                    Layout::placeCots(context, id + ("bearing" ~ n), Bearing::build, {}, "FR8ZZ flanged bearing",
                        coordSystem(vector(s * px, p[k][0], p[k][1]), Y_DIRECTION, vector(s, 0, 0)), true, false);
                    n += 1;
                }
            }
            Layout::placeCots(context, id + "pivotBearing", Bearing::build, {}, "FR8ZZ flanged bearing (round bore)",
                coordSystem(vector(px, p.pivot[0], p.pivot[1]), Y_DIRECTION, X_DIRECTION), true, false);
            const reach = ARM_BELT_X + 0.3 * inch;
            Layout::shaftX(context, id + "shaftR1", p.r1, -px + fl + 0.5 * inch, reach, false);
            Layout::shaftX(context, id + "shaftR15", p.r15, -reach, reach, false);
            Layout::shaftX(context, id + "shaftR2", p.r2, -reach, px + ARM_T + 0.2 * inch, false);

            step = "Fixed parts";
            // ---- Fixed parts: pivot roller on the dead pivot shaft, its hanger and cross tube, and the pivot drive ----
            const pivot = Layout::INTAKE_PIVOT;
            Layout::tubeX(context, id + "pivotRoller", pivot, rr, rr - wall, HANGER_X + 0.375 * inch, hi - 0.1 * inch);
            Layout::nameAndMaterial(context, qCreatedBy(id + "pivotRoller", EntityType.BODY), "Pivot idler roller 2 in polycarbonate tube", "Polycarbonate",
                1.20, color(0.85, 0.85, 0.9, 0.6));
            step = "Cross tube under the ramp, between the s";
            // Cross tube under the ramp, between the side plates, above the front modules.
            const ct = vector(-9.75 * inch, Layout::MODULE_TOP + 0.5 * inch);
            Layout::cuboid(context, id + "crossTube", -hi, hi, ct[0] - 0.5 * inch, ct[0] + 0.5 * inch, ct[1] - 0.25 * inch, ct[1] + 0.25 * inch);
            Layout::cuboid(context, id + "crossTubeCore", -hi - 0.1 * inch, hi + 0.1 * inch, ct[0] - 0.4375 * inch, ct[0] + 0.4375 * inch,
                ct[1] - 0.1875 * inch, ct[1] + 0.1875 * inch);
            opBoolean(context, id + "crossTubeHollow", { "tools" : qCreatedBy(id + "crossTubeCore", EntityType.BODY),
                        "targets" : qCreatedBy(id + "crossTube", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
            Layout::nameAndMaterial(context, qCreatedBy(id + "crossTube", EntityType.BODY), "Intake cross tube 1 x 1/2 x 1/16", "Aluminum 6061-T6", 2.70,
                color(0.75, 0.75, 0.78));
            step = "Hanger";
            // Hanger: 1/8 in plate from the cross tube's front face to the pivot axis, with a bent tab bolted to the tube; holds the dead
            // shaft's left end.
            const tubeFront = ct[0] - 0.5 * inch;
            Layout::capsuleChain(context, id + "hanger", [vector(tubeFront - 0.6 * inch, ct[1]), pivot], 0.6 * inch, HANGER_X - 0.125 * inch, HANGER_X);
            Layout::cuboid(context, id + "hanger" + "tab", HANGER_X - 1 * inch, HANGER_X, tubeFront - 0.125 * inch, tubeFront, ct[1] - 0.25 * inch,
                ct[1] + 0.25 * inch);
            opBoolean(context, id + "hangerUnite", { "tools" : qCreatedBy(id + "hanger", EntityType.BODY), "operationType" : BooleanOperationType.UNION });
            Layout::cutX(context, id + "hangerHole", pivot, 0.25 * inch, qCreatedBy(id + "hanger", EntityType.BODY));
            Layout::nameAndMaterial(context, qCreatedBy(id + "hanger", EntityType.BODY), "Pivot roller hanger 1/8", "Aluminum 6061-T6", 2.70,
                color(0.75, 0.75, 0.78));
            step = "Dead pivot shaft";
            // Dead pivot shaft: clamped in the right side plate, through the right arm's bearing, its left end in the hanger.
            Layout::shaftX(context, id + "pivotShaft", pivot, HANGER_X - 0.125 * inch, px + ARM_T + 0.3 * inch, true);
            step = "Hard stops";
            // Hard stops: 1/2 in acetal buttons bolted to each floor plate's outer face, standing in the arm's plane against the arm's edge
            // near the pivot: one where the arm rests deployed (turn 0), one where it rests stowed.
            var stops = [];
            for (var e in [[0 * degree, -3 * degree, "deploy"], [Layout::intakeStowAngle(), 3 * degree, "stow"]])
            {
                const at = armStopPoint(e[0], e[1]);
                for (var s in [-1, 1])
                {
                    const sid = id + ("stop" ~ e[2] ~ (s + 1));
                    Layout::cylX(context, sid, at, STOP_R, s > 0 ? hi + FLOOR_PLATE_T : -px - ARM_T, s > 0 ? px + ARM_T : -hi - FLOOR_PLATE_T);
                    stops = append(stops, qCreatedBy(sid, EntityType.BODY));
                }
            }
            Layout::nameAndMaterial(context, qUnion(stops), "Intake hard stop 1/2 acetal", "Acetal (Delrin)", 1.41, color(0.15, 0.15, 0.15));

            step = "Pivot drive";
            // Pivot drive: X60 face against the MAXPlanetary input (assembly-only: Intake assembly, on the mate connector below); the gearbox
            // output face sits on the left side plate's inner face and its hex output drives the left arm.
            opMateConnector(context, id + "pivotGearboxMate", { "coordSystem" : coordSystem(vector(-hi, pivot[0], pivot[1]), Y_DIRECTION, X_DIRECTION),
                        "owner" : qCreatedBy(id + "crossTube", EntityType.BODY) });
            addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(-hi + GEARBOX_LEN, pivot[0], pivot[1]), Y_DIRECTION, -X_DIRECTION)) });
            instantiate(context, inst);

            opMateConnector(context, id + "pivotMate", { "coordSystem" : coordSystem(vector(px + ARM_T, pivot[0], pivot[1]), Y_DIRECTION, X_DIRECTION),
                        "owner" : arms[1] });
        }
        catch (e)
        {
            throw regenError("failed at step '" ~ step ~ "': " ~ toString(e));
        }
    });

/** A unit side-view direction (y, z) as a 3D vector in the YZ plane. */
function along3(d is Vector) returns Vector
{
    return vector(0, d[0], d[1]);
}

/** A hexagonal hole (across flats `af`) along X through side-view point c, clocked with the arm at `turn`, cut from `targets`. */
function hexCutX(context is Context, id is Id, c is Vector, af is ValueWithUnits, turn is ValueWithUnits, targets is Query)
{
    const r = af / 2 / cos(30 * degree);
    var pts = [];
    for (var i = 0; i < 6; i += 1)
        pts = append(pts, Layout::polar(c, r, turn + i * 60 * degree));
    Layout::prismX(context, id + "tool", pts, -20 * inch, 20 * inch);
    opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "tool", EntityType.BODY), "targets" : targets,
                "operationType" : BooleanOperationType.SUBTRACTION });
}

/** An HTD 5 mm belt over two 20T pitch circles at side-view points a and b, centred on the plane x. */
function belt(context is Context, id is Id, a is Vector, b is Vector, x is ValueWithUnits)
{
    const sk = id + "circles";
    const sketch = newSketchOnPlane(context, sk, { "sketchPlane" : plane(vector(x, 0 * inch, 0 * inch), X_DIRECTION, Y_DIRECTION) });
    skCircle(sketch, "a", { "center" : Layout::toSketchX(a, 1), "radius" : PULLEY_PD / 2 });
    skCircle(sketch, "b", { "center" : Layout::toSketchX(b, 1), "radius" : PULLEY_PD / 2 });
    skSolve(sketch);
    beltChainGen(context, id + "belt", { "guides" : [
                        { "c" : sketchEntityQuery(sk, EntityType.EDGE, "a"), "i" : true, "t" : true },
                        { "c" : sketchEntityQuery(sk, EntityType.EDGE, "b"), "i" : true, "t" : true }
                    ] });
    opDeleteBodies(context, id + "circlesDelete", { "entities" : qCreatedBy(sk, EntityType.BODY) });
}

/** Where an arm hard stop sits: STOP_ALONG out from the pivot along the pivot-R2 edge of the arm at `turn`, tangent to the arm band on
 *  the side the arm would move to if it turned on by `beyond`, so the arm comes to rest against it. */
function armStopPoint(turn is ValueWithUnits, beyond is ValueWithUnits) returns Vector
{
    const p0 = Layout::intakePoints(turn);
    const p1 = Layout::intakePoints(turn + beyond);
    const d = (p0.r2 - p0.pivot) / norm(p0.r2 - p0.pivot);
    var n = vector(-d[1], d[0]);
    if (dot(n, p1.r2 - p0.r2) < 0 * inch)
        n = -n;
    return p0.pivot + d * STOP_ALONG + n * (Layout::INTAKE_PLATE_R + STOP_R);
}

/** R1's motor plate: a 1/8 in stadium from the motor axis toward R15 with the X60 bolt pattern, on the roller side of the motor face,
 *  held off the arm (side s: +1 right, -1 left) by two standoffs beside the arm's centre line (clear of the motor can, inside the arm). */
function armMotorPlate(context is Context, id is Id, axis is Vector, along is Vector, xFace is ValueWithUnits, xArm is ValueWithUnits, s is number)
{
    const across = vector(-along[1], along[0]);
    const tip = axis + along * 1.6 * inch;
    Layout::capsuleChain(context, id + "plate", [axis, tip], 1.5 * inch, s > 0 ? xFace - 0.125 * inch : xFace, s > 0 ? xFace : xFace + 0.125 * inch);
    opBoolean(context, id + "unite", { "tools" : qCreatedBy(id + "plate", EntityType.BODY), "operationType" : BooleanOperationType.UNION });
    const plate = qCreatedBy(id + "plate", EntityType.BODY);
    motorMounting(context, id + "holes", { "origin" : Layout::sketchPointX(context, id + "centre", xFace, axis, s), "merge" : plate,
                "numHoles" : MotorMounting::NumHoles.FOUR });
    opDeleteBodies(context, id + "centreDelete", { "entities" : qCreatedBy(id + "centre", EntityType.BODY) });
    for (var k in [-1, 1])
        Layout::cylX(context, id + ("standoff" ~ (k + 1)), tip + across * k * 0.9 * inch, 0.25 * inch, min(xFace, xArm), max(xFace, xArm));
    Layout::nameAndMaterial(context, plate, "Intake motor plate 1/8", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));
    Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "standoff0", EntityType.BODY), qCreatedBy(id + "standoff2", EntityType.BODY)]),
        "Motor plate standoff 1/2 round", "Aluminum 6061-T6", 2.70, color(0.6, 0.6, 0.62));
}

// BEGIN premade motor-mounting (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Motor Mounting (Julia's Featurescripts / V182 / Motor mounting): Create a motor mounting hole pattern.
 * Calls MotorMounting::motorMounting with every parameter at its default; `overrides` replaces any of them by name.
 */
function motorMounting(context is Context, id is Id, overrides is map)
{
    var definition = {
            "origin" : qNothing(),
            "pattern" : MotorMounting::MountingPattern.CIMLIKE,
            "overrideBoss" : false,
            "bossDia" : 1.125 * inch,
            "bossAdder" : 0 * inch,
            "numHoles" : MotorMounting::NumHoles.TWO,
            "ventHoles" : false,
            "clock" : 30 * degree,
            "angleRef" : qNothing(),
            "merge" : qNothing(),
            "flipExtrude" : false
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("motorMounting: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    MotorMounting::motorMounting(context, id, definition);
}
// END premade motor-mounting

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
