FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
Layout::import(path : "ca8bceee19e30266aea8d06d", version : "c2309b9859f6609a55b5663c");
Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
TubeConverter::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/7f62400703032fab9a7a3320", version : "fd1a825a7ff078f0d72ff512");
BeltChain::import(path : "53c0b14cad92676c14e04e97/d57e760b97ca87ae9c9ce864/59c07f39dcb84652c3dbbf0f", version : "e2bb9074be8398af15f2f083");
MotorMounting::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/f7d2fd67eee8b713d4a91fb3", version : "868a58171558c9291f1d3ef8");
Bearing::import(path : "836cd26e60025118646fa104/012dfd9839386d9ff4af51d2/9fe8615fbcd734feb310f8f1", version : "0eacb182c42f76b9e916c0f1");
HTDPulley::import(path : "7348c911d6b36d3b222c1dfe/5db200ca6057ca8ec4e643fd/b568cf62768f549c2f067e7c", version : "6d6f16d6248e74f86263364a");

// Indexer for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Indexer": the roller floor and the hopper.
// Source of truth: onshape/featurescript/trench-drum-2026/indexer.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
// Laid out by layout.fs (Layout::) and checked there (Block CAD). References: kb/curated/patterns/indexer.md; facts
// roller-floor-live-wheels-plus-rollers (9470, 6800: a floor of rollers sloping to the shooter), shooter-6800-four-fuel-wide.
// - 3/16 in 6061 floor and pivot side plates carry the intake pivot over the front modules, the first two floor rollers and the ramp;
//   a front leg behind each front module and a back leg end in bent flanges bolted to the side rails. The last roller turns in the
//   shooter side plates.
// - Three 2 in polycarbonate-tube rollers on 1/2 in hex, 62.5 mm apart: 20T HTD 5 mm pulleys and stock 45T belts, outboard right.
//   In front of them a polycarbonate ramp crosses the front modules from the intake's pivot roller.
//   One Kraken X60 drives the last roller, inline at its left end on a motor plate stood off the left shooter plate.
// - 1/8 in polycarbonate hopper walls: fixed walls on the floor plates; moving walls outboard slide 6.5 in forward with the intake
//   (9470, 316), slotted over guide bolts in the fixed walls and tied across the front by a 1/2 in aluminium tube; a 1x1 tube ties
//   the fixed walls at the back.
// Premade wrappers are generated at the end: node scripts/premade.mjs sync onshape/featurescript/trench-drum-2026/indexer.fs.

const PLATE_T = 0.1875 * inch;              // floor and pivot side plates, 6061
const WALL_T = 0.125 * inch;                // polycarbonate hopper walls (Layout::HOPPER_WALL_T)
const WALL_JOIN = 1.75 * inch;              // the polycarbonate wall meets the floor plate this far above the roller line
const PULLEY_PD = 20 * 5 / PI * millimeter; // 20T HTD 5 mm
const PULLEY_20T = { "List_b49DPDa7oomn2X" : "_20t_x_9mm" };   // "20t x 9mm" (probed in FeatureScript, 2026-12-15)
const BELT_LAYERS = [12.6 * inch, 13.1 * inch];            // two 9 mm belt layers outboard of the right plate's bearing flanges
const BEARING_BORE = 1.125 * inch;          // FR8ZZ flanged bearing OD
const SLOT_Z = [13.5 * inch, 19.5 * inch];  // moving-wall guide slots

annotation { "Feature Type Name" : "Trench Drum indexer",
        "Feature Type Description" : "Roller floor (side plates, ramp, rollers, belts, motor) and polycarbonate hopper walls, fixed and sliding." }
export const trenchDrumIndexer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Hopper deployed", "Description" : "Moving walls slid forward, as when the intake is down." }
        definition.deployed is boolean;
    }
    {
        var step = "start";
        try
        {
            const hi = Layout::HOPPER_INNER_HALF;
            const ft = Layout::FRAME_TOP;
            const fr = Layout::FLOOR_ROLLER_D / 2;
            const ry = Layout::FLOOR_ROLLER_Y;
            const f = function(y) { return Layout::floorCentreZ(y); };
            var centres = [];
            for (var y in ry)
                centres = append(centres, vector(y, f(y)));
            const pivot = Layout::INTAKE_PIVOT;
            const yFront = -Layout::FRAME_HALF + 0.125 * inch;
            const yBack = Layout::HOPPER_BACK;
            const moduleBack = -Layout::MODULE_INNER + 0.25 * inch;   // 0.25 in behind the front module's footprint
            const overModule = Layout::MODULE_TOP + 0.25 * inch;
            const flangeZ = ft + PLATE_T;
            const frontLeg = Layout::FLOOR_PLATE_LEGS[0];
            const backLeg = Layout::FLOOR_PLATE_LEGS[1];

            step = "Floor and pivot side plates";
            // ---- Floor and pivot side plates: carry the intake pivot over the front module, the floor rollers and the ramp; a front leg behind
            //      the module and a back leg come down to bent flanges on the side rails ----
            const outline = [vector(yFront, overModule), vector(moduleBack, overModule), vector(moduleBack, flangeZ), vector(frontLeg[1], flangeZ),
                    vector(frontLeg[1], f(frontLeg[1]) - 1.5 * inch), vector(backLeg[0], f(backLeg[0]) - 1.5 * inch), vector(backLeg[0], flangeZ),
                    vector(yBack, flangeZ), vector(yBack, f(yBack) + WALL_JOIN), vector(yFront, f(yFront) + WALL_JOIN)];
            var plates = [];
            for (var s in [-1, 1])
            {
                const pid = id + ("floorPlate" ~ (s + 1));
                Layout::prismX(context, pid, outline, s > 0 ? hi : -hi - PLATE_T, s > 0 ? hi + PLATE_T : -hi);
                for (var leg in [frontLeg, backLeg])
                    Layout::cuboid(context, pid + ("flange" ~ (leg == frontLeg ? "F" : "B")), s * hi, s * (Layout::FRAME_HALF - 0.25 * inch), leg[0], leg[1],
                        ft, flangeZ);
                opBoolean(context, pid + "unite", { "tools" : qCreatedBy(pid, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
                plates = append(plates, qCreatedBy(pid, EntityType.BODY));
            }
            step = "Pivot holes";
            // Pivot holes: the right plate clamps the intake's dead pivot shaft (1/2 in); the left carries the pivot MAXPlanetary by its face
            // pattern (Motor Mounting MAXPLANETARY: 1.125 in boss, four #10 holes on a 2 in circle), cut from the outer face.
            Layout::cutX(context, id + "pivotHoleR", pivot, 0.25 * inch, plates[1]);
            motorMounting(context, id + "pivotGearboxHoles", { "origin" : Layout::sketchPointX(context, id + "pivotGearboxCentre", -hi - PLATE_T, pivot, -1),
                        "merge" : plates[0], "pattern" : MotorMounting::MountingPattern.MAXPLANETARY, "numHoles" : MotorMounting::NumHoles.FOUR });
            opDeleteBodies(context, id + "pivotGearboxCentreDelete", { "entities" : qCreatedBy(id + "pivotGearboxCentre", EntityType.BODY) });
            const bothPlates = qUnion(plates);
            for (var i = 0; i < size(centres) - 1; i += 1)   // the last roller turns in the shooter side plates
                Layout::cutX(context, id + ("bore" ~ i), centres[i], BEARING_BORE / 2, bothPlates);
            Layout::nameAndMaterial(context, bothPlates, "Floor and pivot side plate 3/16", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));

            step = "Ramp over the front modules";
            // ---- Ramp over the front modules: from the intake's pivot roller down to the first floor roller ----
            const r0 = vector(Layout::FLOOR_RAMP_Y[0], f(Layout::FLOOR_RAMP_Y[0]) + fr);
            const r1 = vector(Layout::FLOOR_RAMP_Y[1], f(Layout::FLOOR_RAMP_Y[1]) + fr);
            const down = vector(0 * inch, Layout::FLOOR_RAMP_T);
            Layout::prismX(context, id + "ramp", [r0, r1, r1 - down, r0 - down], -hi, hi);
            Layout::nameAndMaterial(context, qCreatedBy(id + "ramp", EntityType.BODY), "Floor ramp 1/8 polycarbonate", "Polycarbonate", 1.20,
                color(0.85, 0.85, 0.9, 0.6));

            step = "Rollers";
            // ---- Rollers: 2 in OD x 1/16 wall polycarbonate tube; the last one leaves room for its inline motor ----
            const fl = Layout::MOTOR_LEN;
            var rollers = [];
            for (var i = 0; i < size(centres); i += 1)
            {
                const isLast = i == size(centres) - 1;
                const rid = id + ("roller" ~ i);
                Layout::tubeX(context, rid, centres[i], fr, fr - 0.0625 * inch, isLast ? -hi + fl + 0.25 * inch : -hi + 0.05 * inch, hi - 0.05 * inch);
                rollers = append(rollers, qCreatedBy(rid, EntityType.BODY));
            }
            Layout::nameAndMaterial(context, qUnion(rollers), "Floor roller 2 in polycarbonate tube", "Polycarbonate", 1.20, color(0.85, 0.85, 0.9, 0.6));

            step = "Floor motor";
            // ---- Floor motor: Kraken X60 inline at the last roller's left end, on a plate stood off the left shooter plate ----
            const lastRoller = centres[size(centres) - 1];
            const sp = Layout::SHOOTER_PLATE_X;
            const inst = newInstantiator(id + "kraken");
            addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(-hi + fl, lastRoller[0], lastRoller[1]), Y_DIRECTION, X_DIRECTION)) });
            instantiate(context, inst);
            step = "Floor motor plate";
            motorPlate(context, id + "motorPlate", lastRoller, -hi + fl, -sp);

            step = "Belts";
            // ---- Belts: 45T HTD 5 mm between neighbouring rollers, alternating two layers outboard of the right plate ----
            for (var i = 0; i < size(centres) - 1; i += 1)
            {
                const x = BELT_LAYERS[i % 2];
                const sk = id + ("beltCircles" ~ i);
                const sketch = newSketchOnPlane(context, sk, { "sketchPlane" : plane(vector(x, 0 * inch, 0 * inch), X_DIRECTION, Y_DIRECTION) });
                skCircle(sketch, "a", { "center" : Layout::toSketchX(centres[i], 1), "radius" : PULLEY_PD / 2 });
                skCircle(sketch, "b", { "center" : Layout::toSketchX(centres[i + 1], 1), "radius" : PULLEY_PD / 2 });
                skSolve(sketch);
                beltChainGen(context, id + ("belt" ~ i), { "guides" : [
                                    { "c" : sketchEntityQuery(sk, EntityType.EDGE, "a"), "i" : true, "t" : true },
                                    { "c" : sketchEntityQuery(sk, EntityType.EDGE, "b"), "i" : true, "t" : true }
                                ] });
                opDeleteBodies(context, id + ("beltCirclesDelete" ~ i), { "entities" : qCreatedBy(sk, EntityType.BODY) });
                for (var j in [i, i + 1])
                {
                    Layout::placeCots(context, id + ("pulley" ~ i ~ "_" ~ j), HTDPulley::build, PULLEY_20T, "Floor pulley HTD 20T",
                        coordSystem(vector(x, centres[j][0], centres[j][1]), Y_DIRECTION, X_DIRECTION), false, false);
                }
            }
            step = "Bearings in the side plates";
            // Bearings in the side plates (flange outboard) and the placeholder hex shafts out to the pulleys.
            for (var i = 0; i < size(centres) - 1; i += 1)
            {
                for (var s in [-1, 1])
                {
                    Layout::placeCots(context, id + ("bearing" ~ i ~ "_" ~ (s + 1)), Bearing::build, {}, "FR8ZZ flanged bearing",
                        coordSystem(vector(s * hi, centres[i][0], centres[i][1]), Y_DIRECTION, vector(s, 0, 0)), true, false);
                }
            }
            for (var i = 0; i < size(centres); i += 1)   // roller 0's outermost pulley is on layer 0; the others reach layer 1
            {
                const isLast = i == size(centres) - 1;
                Layout::shaftX(context, id + ("shaft" ~ i), centres[i], isLast ? -hi + fl : -hi - PLATE_T - 0.2 * inch,
                    (i == 0 ? BELT_LAYERS[0] : BELT_LAYERS[1]) + 0.3 * inch, false);
            }

            step = "Hopper walls ----";
            // ---- Hopper walls ----
            const top = Layout::HEIGHT_CAP - 0.125 * inch;
            const hf = Layout::HOPPER_FRONT;
            var fixed = [];
            for (var s in [-1, 1])
            {
                const wid = id + ("wall" ~ (s + 1));
                Layout::prismX(context, wid, [vector(hf, f(hf) + WALL_JOIN), vector(yBack, f(yBack) + WALL_JOIN), vector(yBack, top), vector(hf, top)],
                    s > 0 ? hi : -hi - WALL_T, s > 0 ? hi + WALL_T : -hi);
                fixed = append(fixed, qCreatedBy(wid, EntityType.BODY));
            }
            step = "Guide bolt holes near the front of each ";
            // Guide bolt holes near the front of each fixed wall: a shoulder bolt in each rides a slot in the moving wall (fasteners are left
            // to the builder). The moving walls hang from the bolts at the back and from the intake at the front.
            const guideY = hf + 0.5 * inch;
            for (var k = 0; k < size(SLOT_Z); k += 1)
                Layout::cutX(context, id + ("guideHole" ~ k), vector(guideY, SLOT_Z[k]), 0.13 * inch, qUnion(fixed));
            Layout::nameAndMaterial(context, qUnion(fixed), "Hopper wall (fixed) 1/8 polycarbonate", "Polycarbonate", 1.20, color(0.55, 0.75, 1.0, 0.35));
            step = "Splice strips join each wall to its floo";
            // Splice strips join each wall to its floor plate along the seam, inside (the plate is thicker than the wall).
            for (var s in [-1, 1])
            {
                const a = vector(hf, f(hf) + WALL_JOIN);
                const b = vector(yBack, f(yBack) + WALL_JOIN);
                const h = vector(0 * inch, 0.5 * inch);
                Layout::prismX(context, id + ("splice" ~ (s + 1)), [a - h, b - h, b + h, a + h], s > 0 ? hi - 0.0625 * inch : -hi, s > 0 ? hi : -hi + 0.0625 * inch);
            }
            Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "splice0", EntityType.BODY), qCreatedBy(id + "splice2", EntityType.BODY)]),
                "Hopper splice strip 1/16", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));

            step = "Back tie";
            // Back tie: 1x1x1/16 tube across the top of the fixed walls.
            Layout::cuboid(context, id + "backTie", -hi, hi, yBack - 1 * inch, yBack, top - 1 * inch, top);
            tubeConverter(context, id + "backTieTube", { "body" : qCreatedBy(id + "backTie", EntityType.BODY), "wall" : 0.0625 * inch,
                        "is_custom_name" : true, "custom_name" : "Hopper back tie 1x1x1/16" });
            Layout::nameAndMaterial(context, qCreatedBy(id + "backTie", EntityType.BODY), "Hopper back tie 1x1x1/16", "Aluminum 6061-T6", 2.70,
                color(0.75, 0.75, 0.78));

            step = "Moving walls, outboard of the fixed wall";
            // Moving walls, outboard of the fixed walls, and their front tie.
            const dy = definition.deployed ? -Layout::HOPPER_MOVING_LEN : 0 * inch;
            const y0 = hf + dy;
            const y1 = hf + Layout::HOPPER_MOVING_WALL_LEN + dy;
            const xm = hi + WALL_T;
            var moving = [];
            for (var s in [-1, 1])
            {
                const mid = id + ("movingWall" ~ (s + 1));
                Layout::cuboid(context, mid, s * xm, s * (xm + WALL_T), y0, y1, Layout::HOPPER_MOVING_BOTTOM, top);
                moving = append(moving, qCreatedBy(mid, EntityType.BODY));
            }
            step = "Slots";
            // Slots: the guide bolt sits at the slot's front end when retracted and at its back end when deployed.
            for (var k = 0; k < size(SLOT_Z); k += 1)
            {
                const sid = id + ("slot" ~ k);
                Layout::cuboid(context, sid, -xm - 1 * inch, xm + 1 * inch, guideY + dy - 0.13 * inch, guideY + dy + Layout::HOPPER_MOVING_LEN + 0.13 * inch,
                    SLOT_Z[k] - 0.13 * inch, SLOT_Z[k] + 0.13 * inch);
                opBoolean(context, sid + "cut", { "tools" : qCreatedBy(sid, EntityType.BODY), "targets" : qUnion(moving),
                            "operationType" : BooleanOperationType.SUBTRACTION });
            }
            Layout::nameAndMaterial(context, qUnion(moving), "Hopper wall (moving) 1/8 polycarbonate", "Polycarbonate", 1.20, color(0.3, 0.5, 1.0, 0.35));
            Layout::cuboid(context, id + "frontTie", -xm - WALL_T, xm + WALL_T, y0 - 0.5 * inch, y0, top - 0.5 * inch, top);
            Layout::cuboid(context, id + "frontTieCore", -xm - WALL_T - 0.1 * inch, xm + WALL_T + 0.1 * inch, y0 - 0.4375 * inch, y0 - 0.0625 * inch,
                top - 0.4375 * inch, top - 0.0625 * inch);
            opBoolean(context, id + "frontTieHollow", { "tools" : qCreatedBy(id + "frontTieCore", EntityType.BODY),
                        "targets" : qCreatedBy(id + "frontTie", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
            Layout::nameAndMaterial(context, qCreatedBy(id + "frontTie", EntityType.BODY), "Hopper front tie 1/2 x 1/2 x 1/16", "Aluminum 6061-T6", 2.70,
                color(0.75, 0.75, 0.78));

            opMateConnector(context, id + "origin", { "coordSystem" : coordSystem(vector(0, 0, 0) * inch, X_DIRECTION, Z_DIRECTION), "owner" : plates[1] });
        }
        catch (e)
        {
            throw regenError("failed at step '" ~ step ~ "': " ~ toString(e));
        }
    });

/** An inline motor's face plate at x = xFace (1/8 in, on the roller side) with the X60 bolt pattern, held off the side plate at x = xSide by
 *  two 1/2 in standoffs behind the axis (clear of the motor can, and on the side plate's solid area). */
function motorPlate(context is Context, id is Id, axis is Vector, xFace is ValueWithUnits, xSide is ValueWithUnits)
{
    const s = xFace > xSide ? 1 : -1;                   // the roller lies on this side of the face
    const half = 1.5 * inch;
    Layout::prismX(context, id + "plate", [axis + vector(-half, -half), axis + vector(half, -half), axis + vector(half, half), axis + vector(-half, half)],
        s > 0 ? xFace : xFace - 0.125 * inch, s > 0 ? xFace + 0.125 * inch : xFace);
    const plate = qCreatedBy(id + "plate", EntityType.BODY);
    motorMounting(context, id + "holes", { "origin" : Layout::sketchPointX(context, id + "centre", xFace, axis, -s), "merge" : plate,
                "numHoles" : MotorMounting::NumHoles.FOUR });
    opDeleteBodies(context, id + "centreDelete", { "entities" : qCreatedBy(id + "centre", EntityType.BODY) });
    for (var k in [-1, 1])
    {
        const at = axis + vector(1.1 * inch, k * 1.1 * inch);
        Layout::cylX(context, id + ("standoff" ~ (k + 1)), at, 0.25 * inch, min(xSide, xFace), max(xSide, xFace));
    }
    Layout::nameAndMaterial(context, plate, "Inline motor plate 1/8", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));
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
