FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
Layout::import(path : "ca8bceee19e30266aea8d06d", version : "c2309b9859f6609a55b5663c");
Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
MotorMounting::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/f7d2fd67eee8b713d4a91fb3", version : "868a58171558c9291f1d3ef8");
PartLighten::import(path : "028ca8fb10baf53e1f6fce96/821c8b51ed0953526b51926e/a8b9e45297aac9f5688c871d", version : "e7d7225eb0f1ed415f858f26");
SpurGear::import(path : "5742c8cde4b06c68b362d748/1db29081376c095cf10e2a3d/01a666571e625f8b819fd75b", version : "51a90a6a7be5af507d9e2ebf");
BeltChain::import(path : "53c0b14cad92676c14e04e97/d57e760b97ca87ae9c9ce864/59c07f39dcb84652c3dbbf0f", version : "e2bb9074be8398af15f2f083");
KrakenX44::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/a34a21b2bfa0e199c0b98c91", version : "6adf3538bca1b04a38578014");
Bearing::import(path : "836cd26e60025118646fa104/012dfd9839386d9ff4af51d2/9fe8615fbcd734feb310f8f1", version : "0eacb182c42f76b9e916c0f1");
HTDPulley::import(path : "7348c911d6b36d3b222c1dfe/5db200ca6057ca8ec4e643fd/b568cf62768f549c2f067e7c", version : "6d6f16d6248e74f86263364a");
Pinion10DP::import(path : "8ca1bcd2ce433ef31ae559db/3b6bb2afc54c21e3691d79c4/07e6944fe89c0aca35b9df4e", version : "804eb49e5180768d66a168ac");

// Shooter for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Shooter".
// Source of truth: onshape/featurescript/trench-drum-2026/shooter.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
// Full-width drum shooter with an arc-rack hood, laid out by layout.fs (Layout::) and checked there (Block CAD).
// References: kb/curated/patterns/shooter.md; facts shooter-9470-drum-ratios (four X60s on the drum, brass flywheel on a
// jackshaft, 0.375 in compression), hood-arc-rack-about-drum (9470, 6800, 2910: the hood turns about the drum on arc racks
// cut into its side plates, driven by one X44), shooter-6800-four-fuel-wide, shooter-side-plates-rigid.
// - 1/4 in 6061 side plates, pocketed by the premade Part Lighten, hold every shaft in bearings; Motor Mounting cuts the X60 patterns.
// - Drum: 6061 tube in a silicone sleeve, on end hubs. Brass flywheel on its own jackshaft, in the left belt loop.
// - One HTD 5 mm serpentine belt per side (premade Belt & Chain Gen): drum, both drum motors and, on the left, the flywheel.
// - Hood: 1/4 in 6061 plates outboard of the side plates, turning on the drum shaft; a 75T 10 DP arc rack (premade Spur Gear)
//   behind the drum meets the WCP 10T 10 DP pinion (FRCDesignLib) on the hood jackshaft. Polycarbonate hood sheet and two hood rollers.
// - Feeder: two polycarbonate rollers, each direct-driven by an inline X60 on a bracket.
// Premade wrappers are generated at the end: node scripts/premade.mjs sync onshape/featurescript/trench-drum-2026/shooter.fs.

const HOOD_BOUNDS = { (degree) : [40, 40, 60] } as AngleBoundSpec;
const BORE_D = 1.125 * inch;          // FR8ZZ flanged bearing OD (pt-flanged-hex-bearing-size)
const DRUM_TUBE_OD = 3.875 * inch;    // tube under a 1/16 in silicone sleeve: 4 in over the sleeve
const DRUM_TUBE_ID = 3.625 * inch;
const PULLEY_24T_PD = 24 * 5 / PI * millimeter;
const PULLEY_15T_PD = 15 * 5 / PI * millimeter;
const MAXPLANETARY_LEN = 2.2 * inch;  // two stages, output face to motor face (provisional until the assembly insert)

annotation { "Feature Type Name" : "Trench Drum shooter",
        "Feature Type Description" : "Full-width drum shooter: side plates, drum, flywheel, feeder, belts and the arc-rack hood at a chosen exit angle." }
export const trenchDrumShooter = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Hood exit angle", "Description" : "Exit elevation of the shot: 40 (flattest, the start position) to 60 deg." }
        isAngle(definition.hoodAngle, HOOD_BOUNDS);
    }
    {
        var step = "start";
        try
        {
            const sp = Layout::SHOOTER_PLATE_X;
            const pt = Layout::PLATE_T;
            const drum = Layout::DRUM_AXIS;
            const motors = Layout::DRUM_MOTORS;
            const feeders = Layout::FEEDER_ROLLERS;
            const floorLast = vector(0 * inch, Layout::floorCentreZ(0 * inch));
            const fly = Layout::FLYWHEEL_AXIS;
            const hoodShaft = Layout::HOOD_JACKSHAFT;

            step = "Side plates ----";
            // ---- Side plates ----
            const outline = Layout::SHOOTER_PLATE_OUTLINE;
            var plates = [];
            for (var s in [-1, 1])
            {
                const pid = id + ("plate" ~ (s + 1));
                Layout::prismX(context, pid, outline, s > 0 ? sp : -sp - pt, s > 0 ? sp + pt : -sp);
                plates = append(plates, qCreatedBy(pid, EntityType.BODY));
            }
            const bothPlates = qUnion(plates);
            step = "Bearing bores for every shaft that cross";
            // Bearing bores where a shaft crosses a plate: [axis, sides (-1 left, +1 right) that carry a bearing]. The feeder and floor X60s
            // sit inline at one end of their rollers (feeder 0: right; feeder 1 and the last floor roller: left), so that end has none.
            const supports = [[drum, [-1, 1]], [fly, [-1, 1]], [feeders[0], [-1]], [feeders[1], [1]], [floorLast, [1]]];
            var b = 0;
            for (var sup in supports)
            {
                for (var s in sup[1])
                {
                    Layout::cutX(context, id + ("bore" ~ b), sup[0], BORE_D / 2, plates[s > 0 ? 1 : 0]);
                    b += 1;
                }
            }
            step = "X60 bolt patterns and bosses";
            // X60 bolt patterns and bosses (Motor Mounting, CIM-like 2 in pattern).
            for (var s in [-1, 1])
            {
                for (var i = 0; i < size(motors); i += 1)
                {
                    const mp = Layout::sketchPointX(context, id + ("motorPoint" ~ (s + 1) ~ i), s * (sp + pt), motors[i], s);
                    motorMounting(context, id + ("motorHoles" ~ (s + 1) ~ i), { "origin" : mp, "merge" : plates[s > 0 ? 1 : 0],
                                "numHoles" : MotorMounting::NumHoles.FOUR });
                    opDeleteBodies(context, id + ("motorPointDelete" ~ (s + 1) ~ i), { "entities" : qCreatedBy(id + ("motorPoint" ~ (s + 1) ~ i), EntityType.BODY) });
                }
            }
            // The hood MAXPlanetary's face pattern on the right plate (boss for its output, four #10 holes on a 2 in circle), before the pockets
            // so they leave material round it.
            motorMounting(context, id + "hoodGearboxHoles", { "origin" : Layout::sketchPointX(context, id + "hoodGearboxCentre", sp + pt, hoodShaft, 1),
                        "merge" : plates[1], "pattern" : MotorMounting::MountingPattern.MAXPLANETARY, "numHoles" : MotorMounting::NumHoles.FOUR });
            opDeleteBodies(context, id + "hoodGearboxCentreDelete", { "entities" : qCreatedBy(id + "hoodGearboxCentre", EntityType.BODY) });
            step = "Pockets";
            // Pockets: ribs run between the shafts, as 6800's and 9470's plates do.
            const hubs = [drum, motors[0], motors[1], fly, hoodShaft, feeders[0], feeders[1], floorLast];
            const ribPairs = [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [2, 4], [0, 6], [3, 6], [5, 6], [5, 7]];
            for (var s in [-1, 1])
            {
                const ribId = id + ("ribs" ~ (s + 1));
                const x = s * (sp + pt);
                const sk = newSketchOnPlane(context, ribId, { "sketchPlane" : plane(vector(x, 0 * inch, 0 * inch), vector(s, 0, 0), vector(0, s, 0)) });
                for (var k = 0; k < size(ribPairs); k += 1)
                {
                    skLineSegment(sk, "r" ~ k, { "start" : Layout::toSketchX(hubs[ribPairs[k][0]], s), "end" : Layout::toSketchX(hubs[ribPairs[k][1]], s) });
                }
                skSolve(sk);
                partLighten(context, id + ("pockets" ~ (s + 1)), {
                            "face" : qClosestTo(qOwnedByBody(plates[s > 0 ? 1 : 0], EntityType.FACE), vector(x, 6 * inch, 10 * inch)),
                            "locations" : qCreatedBy(ribId, EntityType.EDGE),
                            "endBound" : PartLighten::LightenBoundingType.THROUGH
                        });
                opDeleteBodies(context, id + ("ribsDelete" ~ (s + 1)), { "entities" : qCreatedBy(ribId, EntityType.BODY) });
            }
            step = "Angle brackets bolt each plate to the to";
            // Angle brackets bolt each plate to the top of its side rail, at the stations layout.fs keeps clear of the bumper brackets and the
            // bearing flanges.
            var brackets = [];
            for (var s in [-1, 1])
            {
                for (var k = 0; k < size(Layout::SHOOTER_BRACKET_Y); k += 1)
                {
                    const yr = Layout::SHOOTER_BRACKET_Y[k];
                    const bid = id + ("bracket" ~ (s + 1) ~ k);
                    const xo = s * (sp + pt);
                    Layout::cuboid(context, bid, xo, xo + s * 0.125 * inch, yr[0], yr[1], Layout::FRAME_TOP, Layout::FRAME_TOP + 0.75 * inch);
                    Layout::cuboid(context, bid + "flat", xo, s * (Layout::FRAME_HALF - 0.1 * inch), yr[0], yr[1], Layout::FRAME_TOP,
                        Layout::FRAME_TOP + 0.125 * inch);
                    opBoolean(context, bid + "unite", { "tools" : qCreatedBy(bid, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
                    brackets = append(brackets, qCreatedBy(bid, EntityType.BODY));
                }
            }
            Layout::nameAndMaterial(context, qUnion(brackets), "Shooter plate bracket 1/8 angle", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));
            Layout::nameAndMaterial(context, plates[1], "Shooter side plate R", "Aluminum 6061-T6", 2.70, color(0.55, 0.25, 0.75));
            Layout::nameAndMaterial(context, plates[0], "Shooter side plate L", "Aluminum 6061-T6", 2.70, color(0.55, 0.25, 0.75));

            step = "Drum";
            // ---- Drum: tube, silicone sleeve, end hubs ----
            const dl = Layout::DRUM_HALF_LEN;
            Layout::tubeX(context, id + "drumTube", drum, DRUM_TUBE_OD / 2, DRUM_TUBE_ID / 2, -dl, dl);
            Layout::nameAndMaterial(context, qCreatedBy(id + "drumTube", EntityType.BODY), "Drum tube 3.875 OD x 1/8 wall", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));
            Layout::tubeX(context, id + "drumSleeve", drum, Layout::DRUM_D / 2, DRUM_TUBE_OD / 2, -dl, dl);
            Layout::nameAndMaterial(context, qCreatedBy(id + "drumSleeve", EntityType.BODY), "Drum silicone sleeve 1/16", "Silicone rubber", 1.10, color(0.85, 0.2, 0.6));
            for (var s in [-1, 1])
            {
                Layout::tubeX(context, id + ("drumHub" ~ (s + 1)), drum, DRUM_TUBE_ID / 2, 0.29 * inch, s > 0 ? dl - 0.5 * inch : -dl, s > 0 ? dl : -dl + 0.5 * inch);
            }
            Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "drumHub0", EntityType.BODY), qCreatedBy(id + "drumHub2", EntityType.BODY)]),
                "Drum end hub", "Aluminum 6061-T6", 2.70, color(0.6, 0.6, 0.62));

            step = "Brass flywheel on its jackshaft";
            // ---- Brass flywheel on its jackshaft (9470: 4 in brass, belted up from the drum) ----
            const fw = 0.375 * inch;
            Layout::tubeX(context, id + "flywheel", fly, Layout::FLYWHEEL_D / 2, 0.29 * inch, -fw, fw);
            Layout::nameAndMaterial(context, qCreatedBy(id + "flywheel", EntityType.BODY), "Flywheel 4 in brass", "Brass C360", 8.50, color(0.8, 0.65, 0.3));

            step = "Feeder rollers, each driven by an inline";
            // ---- Feeder rollers, each driven by an inline X60 ----
            const fl = Layout::MOTOR_LEN;
            Layout::tubeX(context, id + "feeder0", feeders[0], Layout::FEEDER_D / 2, Layout::FEEDER_D / 2 - 0.125 * inch, -sp + 0.25 * inch, sp - fl - 0.25 * inch);
            Layout::tubeX(context, id + "feeder1", feeders[1], Layout::FEEDER_D / 2, Layout::FEEDER_D / 2 - 0.125 * inch, -sp + fl + 0.25 * inch, sp - 0.25 * inch);
            motorPlate(context, id + "feederPlate0", feeders[0], sp - fl, sp);
            motorPlate(context, id + "feederPlate1", feeders[1], -sp + fl, -sp);
            Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "feeder0", EntityType.BODY), qCreatedBy(id + "feeder1", EntityType.BODY)]),
                "Feeder roller 2 in polycarbonate tube", "Polycarbonate", 1.20, color(0.85, 0.85, 0.9, 0.6));

            step = "Hood at the chosen exit angle ----";
            // ---- Hood at the chosen exit angle ----
            hood(context, id + "hood", definition.hoodAngle);

            step = "Belts";
            // ---- Belts: one serpentine HTD 5 mm loop per side, in the outboard belt layer ----
            const beltX = (Layout::BELT_LAYER[0] + Layout::BELT_LAYER[1]) / 2;
            for (var s in [-1, 1])
            {
                const loop = s > 0 ? [[drum, PULLEY_24T_PD], [motors[1], PULLEY_24T_PD], [motors[0], PULLEY_24T_PD]] :
                    [[drum, PULLEY_24T_PD], [fly, PULLEY_15T_PD], [motors[0], PULLEY_24T_PD], [motors[1], PULLEY_24T_PD]];
                const loopId = id + ("beltCircles" ~ (s + 1));
                const sk = newSketchOnPlane(context, loopId, { "sketchPlane" : plane(vector(s * beltX, 0 * inch, 0 * inch), vector(s, 0, 0), vector(0, s, 0)) });
                var guides = [];
                for (var k = 0; k < size(loop); k += 1)
                {
                    skCircle(sk, "c" ~ k, { "center" : Layout::toSketchX(loop[k][0], s), "radius" : loop[k][1] / 2 });
                }
                skSolve(sk);
                for (var k = 0; k < size(loop); k += 1)
                {
                    guides = append(guides, { "c" : sketchEntityQuery(loopId, EntityType.EDGE, "c" ~ k), "i" : true, "t" : true });
                }
                beltChainGen(context, id + ("belt" ~ (s + 1)), { "guides" : guides });
                opDeleteBodies(context, id + ("beltCirclesDelete" ~ (s + 1)), { "entities" : qCreatedBy(loopId, EntityType.BODY) });
            }

            step = "Drum motors";
            // ---- Drum motors: Kraken X60 (FRCDesignLib) on the plates' inner faces, shafts out through the plates ----
            const inst = newInstantiator(id + "krakens");
            for (var s in [-1, 1])
            {
                for (var i = 0; i < size(motors); i += 1)
                {
                    addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(s * sp, motors[i][0], motors[i][1]), Y_DIRECTION, vector(s, 0, 0))) });
                }
            }
            step = "Feeder X60s";
            // Feeder X60s: inline at the roller ends, shafts pointing into the rollers.
            addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(sp - fl, feeders[0][0], feeders[0][1]), Y_DIRECTION, -X_DIRECTION)) });
            addInstance(inst, Kraken::build, { "transform" : toWorld(coordSystem(vector(-sp + fl, feeders[1][0], feeders[1][1]), Y_DIRECTION, X_DIRECTION)) });
            instantiate(context, inst);

            step = "Bearings";
            // ---- COTS from FRCDesignLib, placed by bounding box (orientations checked on the screenshots) ----
            // Bearings: the flange end outboard, the bearing's inner end flush with the plate's inner face.
            var n = 0;
            for (var sup in supports)
            {
                for (var s in sup[1])
                {
                    Layout::placeCots(context, id + ("bearing" ~ n), Bearing::build, {}, "FR8ZZ flanged bearing",
                        coordSystem(vector(s * sp, sup[0][0], sup[0][1]), Y_DIRECTION, vector(s, 0, 0)), true, false);
                    n += 1;
                }
            }
            // The hood plates pivot on the drum shaft: a bearing in each plate's hub, inner end on the plate's inner face.
            for (var s in [-1, 1])
            {
                Layout::placeCots(context, id + ("hoodBearing" ~ (s + 1)), Bearing::build, {}, "FR8ZZ flanged bearing (hood pivot)",
                    coordSystem(vector(s * Layout::HOOD_PLATE_LAYER[0], drum[0], drum[1]), Y_DIRECTION, vector(s, 0, 0)), true, false);
            }
            step = "Shafts";
            // Placeholder 1/2 in hex shafts (Robot Shaft not wired): the drum's runs out through the hood plates' bearings; the feeders' stop
            // short of their motor plates. The hood pinion rides the MAXPlanetary's own output shaft (assembly insert).
            const out = sp + pt + 0.2 * inch;
            const drumReach = Layout::HOOD_PLATE_LAYER[1] + 0.1 * inch;
            Layout::shaftX(context, id + "drumShaft", drum, -drumReach, drumReach, false);
            Layout::shaftX(context, id + "flyShaft", fly, -beltX - 0.3 * inch, out, false);
            Layout::shaftX(context, id + "feederShaft0", feeders[0], -out, sp - fl - 0.5 * inch, false);
            Layout::shaftX(context, id + "feederShaft1", feeders[1], -sp + fl + 0.5 * inch, out, false);
            step = "Pulleys in the belt layer";
            // Pulleys in the belt layer: 24T on the drum and on each motor, 15T on the flywheel jackshaft (left loop).
            const pulley24 = { "List_b49DPDa7oomn2X" : "_24t_x" };
            for (var s in [-1, 1])
            {
                Layout::placeCots(context, id + ("drumPulley" ~ (s + 1)), HTDPulley::build, pulley24, "Drum pulley HTD 24T",
                    coordSystem(vector(s * beltX, drum[0], drum[1]), Y_DIRECTION, vector(s, 0, 0)), false, false);
                for (var i = 0; i < size(motors); i += 1)
                {
                    Layout::placeCots(context, id + ("motorPulley" ~ (s + 1) ~ i), HTDPulley::build, pulley24,
                        "Drum motor pulley HTD 24T (placeholder: Kraken spline bore)", coordSystem(vector(s * beltX, motors[i][0], motors[i][1]), Y_DIRECTION,
                            vector(s, 0, 0)), false, false);
                }
            }
            Layout::placeCots(context, id + "flyPulley", HTDPulley::build, {}, "Flywheel pulley HTD 15T",
                coordSystem(vector(-beltX, fly[0], fly[1]), Y_DIRECTION, -X_DIRECTION), false, false);
            step = "Hood drive";
            // Hood drive: Kraken X44 on a MAXPlanetary (assembly-only, Shooter assembly) whose face sits on the right plate's inner face; the
            // WCP 10T 10 DP pinion on its output meets the rack on the right hood plate.
            const hoodLayer = Layout::HOOD_PLATE_LAYER;
            Layout::placeCots(context, id + "pinion", Pinion10DP::build, {}, "Hood pinion 10T 10DP",
                coordSystem(vector((hoodLayer[0] + hoodLayer[1]) / 2, hoodShaft[0], hoodShaft[1]), Y_DIRECTION, X_DIRECTION), false, false);
            const x44 = newInstantiator(id + "x44");
            addInstance(x44, KrakenX44::build, { "transform" : toWorld(coordSystem(vector(sp - MAXPLANETARY_LEN, hoodShaft[0], hoodShaft[1]), Y_DIRECTION,
                                    X_DIRECTION)) });
            instantiate(context, x44);
            opMateConnector(context, id + "hoodGearboxMate", { "coordSystem" : coordSystem(vector(sp, hoodShaft[0], hoodShaft[1]), Y_DIRECTION, -X_DIRECTION),
                        "owner" : plates[1] });

            step = "Mate connector at the drum axis on the r";
            // Mate connector at the drum axis on the right plate, for the robot assembly.
            opMateConnector(context, id + "drumMate", { "coordSystem" : coordSystem(vector(sp + pt, drum[0], drum[1]), Y_DIRECTION, X_DIRECTION),
                        "owner" : plates[1] });
        }
        catch (e)
        {
            throw regenError("failed at step '" ~ step ~ "': " ~ toString(e));
        }
    });

/** An inline motor's face plate at x = xFace (1/8 in, on the roller side) with the X60 bolt pattern, held off the side plate at x = xSide by
 *  two 1/2 in standoffs behind the axis (clear of the motor can, and on the side plate's solid area). Same part as the indexer's. */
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

/** The hood at exit angle theta: outboard plates with arc racks, polycarbonate sheet, two hood rollers and the sheet standoffs. */
function hood(context is Context, id is Id, theta is ValueWithUnits)
{
    const c = Layout::DRUM_AXIS;
    const layer = Layout::HOOD_PLATE_LAYER;
    const rIn = Layout::HOOD_INNER_R;
    const inside = Layout::SHOOTER_PLATE_X - 0.05 * inch;
    const rackPitch = Layout::HOOD_RACK_R;
    var parts = [];
    for (var s in [-1, 1])
    {
        const pid = id + ("plate" ~ (s + 1));
        const x0 = s > 0 ? layer[0] : -layer[1];
        const x1 = s > 0 ? layer[1] : -layer[0];
        Layout::sector(context, pid + "front", c, 0 * inch, Layout::HOOD_PLATE_R, theta - 5 * degree, theta + Layout::HOOD_SPAN + 5 * degree, x0, x1);
        Layout::sector(context, pid + "arm", c, 0 * inch, rackPitch - 0.125 * inch, theta - 120 * degree, theta - 4 * degree, x0, x1);
        Layout::cylX(context, pid + "hub", c, 1.0 * inch, x0, x1);      // full ring of plate round the pivot bearing
        // Arc rack (right plate only, where the pinion is): a 75T 10 DP gear about the drum axis (3.75 in pitch radius), kept only where
        // the pinion meets it over the travel.
        if (s > 0)
        {
            const gp = Layout::sketchPointX(context, pid + "gearCentre", s > 0 ? x0 : x1, c, s);
            spurGear(context, pid + "gear", { "center" : gp, "numTeeth" : 75, "GearInputType" : SpurGear::GearInputType.DIAMETRAL_PITCH,
                        "diametralPitch" : 10, "gearDepth" : layer[1] - layer[0] });
            opDeleteBodies(context, pid + "gearCentreDelete", { "entities" : qCreatedBy(pid + "gearCentre", EntityType.BODY) });
            Layout::sector(context, pid + "rackKeep", c, rackPitch - 0.3 * inch, rackPitch + 0.3 * inch, theta - 115 * degree, theta - 75 * degree,
                x0 - 0.01 * inch, x1 + 0.01 * inch);
            opBoolean(context, pid + "rackCut", { "tools" : qUnion([qBodyType(qCreatedBy(pid + "gear", EntityType.BODY), BodyType.SOLID),
                                    qCreatedBy(pid + "rackKeep", EntityType.BODY)]), "operationType" : BooleanOperationType.INTERSECTION });
        }
        opBoolean(context, pid + "unite", { "tools" : qBodyType(qCreatedBy(pid, EntityType.BODY), BodyType.SOLID),
                    "operationType" : BooleanOperationType.UNION });
        Layout::cutX(context, id + ("bore" ~ (s + 1)), c, BORE_D / 2, qBodyType(qCreatedBy(pid, EntityType.BODY), BodyType.SOLID));
        parts = append(parts, qBodyType(qCreatedBy(pid, EntityType.BODY), BodyType.SOLID));
    }
    Layout::nameAndMaterial(context, qUnion(parts), "Hood plate", "Aluminum 6061-T6", 2.70, color(0.1, 0.7, 0.7));

    // Polycarbonate hood sheet, bent to the hood radius.
    Layout::sector(context, id + "sheet", c, rIn, rIn + 0.125 * inch, theta + 18 * degree, theta + Layout::HOOD_SPAN, -inside, inside);
    Layout::nameAndMaterial(context, qCreatedBy(id + "sheet", EntityType.BODY), "Hood sheet 1/8 polycarbonate", "Polycarbonate", 1.20, color(0.6, 0.9, 0.95, 0.5));
    // Hood rollers at the exit edge: 1.25 in polycarbonate tube on axles that reach the hood plates.
    const rr = Layout::HOOD_ROLLER_D / 2;
    for (var k = 0; k < 2; k += 1)
    {
        const at = Layout::polar(c, rIn + rr, theta + (4 + 8 * k) * degree);
        Layout::tubeX(context, id + ("roller" ~ k), at, rr, rr - 0.0625 * inch, -inside, inside);
        Layout::cylX(context, id + ("axle" ~ k), at, 0.1875 * inch, -layer[1], layer[1]);
    }
    Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "roller0", EntityType.BODY), qCreatedBy(id + "roller1", EntityType.BODY)]),
        "Hood roller 1.25 polycarbonate tube", "Polycarbonate", 1.20, color(0.85, 0.85, 0.9, 0.6));
    Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "axle0", EntityType.BODY), qCreatedBy(id + "axle1", EntityType.BODY)]),
        "Hood roller axle 3/8 steel", "Steel 1018", 7.85, color(0.4, 0.4, 0.42));
    // Standoffs behind the sheet tie the plates together.
    for (var k = 0; k < 2; k += 1)
    {
        const at = Layout::polar(c, rIn + 0.125 * inch + 0.3 * inch, theta + (22 + 16 * k) * degree);
        Layout::cylX(context, id + ("standoff" ~ k), at, 0.25 * inch, -layer[0], layer[0]);
    }
    Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "standoff0", EntityType.BODY), qCreatedBy(id + "standoff1", EntityType.BODY)]),
        "Hood standoff 1/2 round", "Aluminum 6061-T6", 2.70, color(0.6, 0.6, 0.62));
}

// BEGIN premade spur-gear (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Spur gear (Spur Gear - Custom feature / 1.173 / Spur gear Feature Studio): Creates a spur or helical gear with optional center hole and keyway.
 * Calls SpurGear::SpurGear with every parameter at its default; `overrides` replaces any of them by name.
 */
function spurGear(context is Context, id is Id, overrides is map)
{
    var definition = {
            "center" : qNothing(),
            "gearDepth" : 5 * millimeter,
            "flipGear" : false,
            "symmetric" : false,
            "numTeeth" : 25,
            "GearInputType" : SpurGear::GearInputType.MODULE,
            "module" : 1 * millimeter,
            "diametralPitch" : 25.400000000000002,
            "circularPitch" : 3.141592653589793 * millimeter,
            "pitchCircleDiameter" : 25 * millimeter,
            "pressureAngle" : 20 * degree,
            "rootFillet" : SpurGear::RootFilletType.THIRD,
            "backlash" : 0 * millimeter,
            "dedendumFactor" : SpurGear::DedendumFactor.D250,
            "offsetClearance" : 0 * millimeter,
            "offsetDiameter" : 0 * millimeter,
            "offsetAngle" : 0 * degree,
            "helical" : false,
            "helixAngle" : 15 * degree,
            "handedness" : SpurGear::HelixDirection.CW,
            "double" : false,
            "chamfer" : false,
            "chamferType" : SpurGear::GearChamferType.OFFSET_ANGLE,
            "width" : 0.5 * millimeter,
            "width1" : 0.5 * millimeter,
            "oppositeDirection" : false,
            "width2" : 0.5 * millimeter,
            "angle" : 60 * degree,
            "centerHole" : false,
            "centerHoleDia" : 10 * millimeter,
            "key" : false,
            "keyWidth" : 3 * millimeter,
            "keyHeight" : 3 * millimeter
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("spurGear: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    SpurGear::SpurGear(context, id, definition);
}
// END premade spur-gear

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

// BEGIN premade part-lighten (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Part Lighten (2471 FeatureScripts / V54 / Lightening Gen): Lightens part given selections of lines to create ribs along, automatically checks most cases to solve and adjust for a machineable part.
 * Calls PartLighten::lighteningGen with every parameter at its default; `overrides` replaces any of them by name.
 */
function partLighten(context is Context, id is Id, overrides is map)
{
    var definition = {
            "lighten" : PartLighten::lightenType.MANUAL,
            "face" : qNothing(),
            "exclude" : false,
            "excludeRegions" : qNothing(),
            "locations" : qNothing(),
            "thickness" : 0.25 * inch,
            "ribThickness" : 0.25 * inch,
            "overide" : false,
            "radius" : 0.15 * inch,
            "diameter" : 0.125 * inch,
            "multiple" : false,
            "entities" : qNothing(),
            "endBound" : PartLighten::LightenBoundingType.BLIND,
            "depth" : NONNEGATIVE_LENGTH_BOUNDS[meter][1] * meter,
            "endBoundEntityFace" : qNothing(),
            "endBoundEntityVertex" : qNothing()
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("partLighten: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    PartLighten::lighteningGen(context, id, definition);
}
// END premade part-lighten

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
