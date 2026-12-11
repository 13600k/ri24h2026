FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");
OriginCube::import(path : "321c197a842fc5f1a29e6621/2565d082d3d8c8e592d34548/c66db2b954da7f29d438195a", version : "47bccffc590fcc453c6e360f");
SpurGear::import(path : "5742c8cde4b06c68b362d748/1db29081376c095cf10e2a3d/01a666571e625f8b819fd75b", version : "51a90a6a7be5af507d9e2ebf");
Isogrid::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/0d7c22c952c5c2ee2cfb1e43", version : "af876715f824ca3c49680165");
MotorMounting::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/f7d2fd67eee8b713d4a91fb3", version : "868a58171558c9291f1d3ef8");
Printed3D::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/4490f033b69821f5722cc71d", version : "8397691e012d3d9397893482");
FilletAllEdges::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/be51a7d601bee5eb80c431ad", version : "5a5e2e69209d5792e6d77f2c");
TubeConverter::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/7f62400703032fab9a7a3320", version : "fd1a825a7ff078f0d72ff512");
ExtrudeIndividual::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/f59ee8c28530122eb7fa9f5c", version : "5acc029a93c1a4d17f95a726");
Wiring::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/24b4d8baa29638b125f769e4", version : "9bbb9f40e3ccab1a928ad2ec");
OxWire::import(path : "25f309aba22b9028cf698573/1eceb96c7aa4f156a66be90e/87b5715289c87f41d43222be", version : "53557624bb7076be7ff541af");
PartLighten::import(path : "028ca8fb10baf53e1f6fce96/821c8b51ed0953526b51926e/a8b9e45297aac9f5688c871d", version : "e7d7225eb0f1ed415f858f26");
BeltPulley::import(path : "028ca8fb10baf53e1f6fce96/821c8b51ed0953526b51926e/2a05bf271725b7afd76cabe0", version : "b50ff3455a441cd3a10d647a");
BeltChain::import(path : "53c0b14cad92676c14e04e97/d57e760b97ca87ae9c9ce864/59c07f39dcb84652c3dbbf0f", version : "e2bb9074be8398af15f2f083");
SurfaceText::import(path : "cfec40e2b66bb4ddb2f3414b/445b3f746606cda805096d93/7a70ac021729253c4df9d213", version : "15aad4166e8e6cc482b6f61c");
Primitive::import(path : "9cffa92db8b62219498f89af/9e8d47e3cbc6491d8e85582c/0b6d82737663bae0da0618d3", version : "d51b836621b88ea402bba068");

// Smoke test for every premade feature in onshape/catalog/features.json, called through its generated wrapper.
// Source of truth: onshape/featurescript/scratch/premade_smoke.fs. Pushed to the Scratch document (registry "scratch"),
// never to a robot. Each case builds its own fixture in its own cell of the XY plane, calls the wrapper with only
// the selections and the parameters it changes, then checks that the call changed something.
// The feature fails with one message that names every failing case, so one push shows them all.

const CASES = ["originCube", "spurGear", "tubeConverter", "motorMounting", "partLighten", "isogridPattern",
        "filletAllEdges", "printed3d", "extrudeIndividual", "surfaceText", "beltPulleyGen", "beltChainGen",
        "wiring", "electricalChannel", "electricalCable", "primitive"];

annotation { "Feature Type Name" : "Premade smoke", "Feature Type Description" : "Calls every catalogued premade feature once through its wrapper." }
export const premadeSmoke = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        var failures = "";
        for (var name in CASES)
        {
            try
            {
                const problem = runCase(context, id + name, name);
                if (problem != "")
                {
                    failures = failures ~ " | " ~ name ~ ": " ~ problem;
                }
            }
            catch (error)
            {
                failures = failures ~ " | " ~ name ~ ": threw " ~ toString(error);
            }
        }
        if (failures != "")
        {
            throw regenError("Premade smoke failed" ~ failures);
        }
    });

/** Run one case under `id`; return "" when it did what it should, else what was wrong. */
function runCase(context is Context, id is Id, name is string) returns string
{
    if (name == "originCube")
    {
        originCube(context, id + "f", {});
        return expectBodies(context, id + "f", 1);
    }
    if (name == "spurGear")
    {
        const point = sketchPoint(context, id + "at", vector(6, 0, 0) * inch);
        spurGear(context, id + "f", { "center" : point, "numTeeth" : 20 });
        return expectBodies(context, id + "f", 1);
    }
    if (name == "tubeConverter")
    {
        // A 12 in solid 2x1: the converter finds the tube axis from the longest edges, shells it and drills both faces.
        fCuboid(context, id + "blank", { "corner1" : vector(10, -1, 0) * inch, "corner2" : vector(22, 1, 1) * inch });
        const blank = qCreatedBy(id + "blank", EntityType.BODY);
        tubeConverter(context, id + "f", { "body" : blank });
        return expectFacesAbove(context, blank, 20);
    }
    if (name == "motorMounting")
    {
        const plate = makePlate(context, id + "plate", vector(0, 6) * inch, vector(6, 12) * inch);
        const point = sketchPoint(context, id + "at", vector(3, 9, 0.25) * inch);
        motorMounting(context, id + "f", { "origin" : point, "merge" : plate });
        return expectFacesAbove(context, plate, 6);
    }
    if (name == "partLighten")
    {
        const plate = makePlate(context, id + "plate", vector(8, 6) * inch, vector(16, 12) * inch);
        const ribs = newSketchOnPlane(context, id + "ribs", { "sketchPlane" : plane(vector(0, 0, 0.25) * inch, Z_DIRECTION, X_DIRECTION) });
        skLineSegment(ribs, "a", { "start" : vector(8, 6) * inch, "end" : vector(16, 12) * inch });
        skLineSegment(ribs, "b", { "start" : vector(8, 12) * inch, "end" : vector(16, 6) * inch });
        skSolve(ribs);
        partLighten(context, id + "f", {
                    "face" : topFace(context, plate, vector(12, 9, 0.25) * inch),
                    "locations" : qCreatedBy(id + "ribs", EntityType.EDGE),
                    "endBound" : PartLighten::LightenBoundingType.THROUGH
                });
        return expectFacesAbove(context, plate, 6);
    }
    if (name == "isogridPattern")
    {
        const plate = makePlate(context, id + "plate", vector(18, 6) * inch, vector(26, 12) * inch);
        isogridPattern(context, id + "f", { "regions" : topFace(context, plate, vector(22, 9, 0.25) * inch), "bodies" : plate });
        return expectFacesAbove(context, plate, 6);
    }
    if (name == "filletAllEdges" || name == "printed3d")
    {
        fCuboid(context, id + "block", { "corner1" : vector(0, 14, 0) * inch, "corner2" : vector(2, 16, 1) * inch });
        const block = qCreatedBy(id + "block", EntityType.BODY);
        if (name == "printed3d")
        {
            // Sets only the MATERIAL property, which getProperty cannot read back: running without an error is the check.
            printed3d(context, id + "f", { "parts" : block });
            return "";
        }
        filletAllEdges(context, id + "f", { "origin" : topFace(context, block, vector(1, 15, 1) * inch) });
        return expectFacesAbove(context, block, 6);
    }
    if (name == "extrudeIndividual")
    {
        const sk = newSketchOnPlane(context, id + "sk", { "sketchPlane" : plane(vector(0, 0, 0) * inch, Z_DIRECTION, X_DIRECTION) });
        skRectangle(sk, "a", { "firstCorner" : vector(4, 14) * inch, "secondCorner" : vector(5, 15) * inch });
        skRectangle(sk, "b", { "firstCorner" : vector(5, 14) * inch, "secondCorner" : vector(6, 15) * inch });
        skSolve(sk);
        extrudeIndividual(context, id + "f", { "sketchRegions" : qCreatedBy(id + "sk", EntityType.FACE), "depth" : 0.5 * inch });
        return expectBodies(context, id + "f", 2);
    }
    if (name == "surfaceText")
    {
        fCuboid(context, id + "block", { "corner1" : vector(8, 14, 0) * inch, "corner2" : vector(12, 15, 1) * inch });
        const block = qCreatedBy(id + "block", EntityType.BODY);
        surfaceText(context, id + "f", {
                    "baseLine" : qClosestTo(qCreatedBy(id + "block", EntityType.EDGE), vector(10, 14.1, 1) * inch),
                    "surface" : topFace(context, block, vector(10, 14.5, 1) * inch),
                    "textLiteral" : "469",
                    "thickness" : 0.05 * inch
                });
        // Raised text is added to the block, so the result is a new body: look it up by position instead.
        return expectFacesAbove(context, qContainsPoint(qBodyType(qEverything(EntityType.BODY), BodyType.SOLID), vector(10, 14.5, 0.5) * inch), 6);
    }
    if (name == "beltPulleyGen")
    {
        const sk = newSketchOnPlane(context, id + "sk", { "sketchPlane" : plane(vector(0, 0, 0) * inch, Z_DIRECTION, X_DIRECTION) });
        skCircle(sk, "a", { "center" : vector(15, 15) * inch, "radius" : 0.25 * inch });
        skCircle(sk, "b", { "center" : vector(15, 19) * inch, "radius" : 0.25 * inch });
        skSolve(sk);
        beltPulleyGen(context, id + "f", { "points" : qUnion([sketchEntityQuery(id + "sk", EntityType.EDGE, "a"),
                            sketchEntityQuery(id + "sk", EntityType.EDGE, "b")]) });
        return expectBodies(context, id + "f", 2);
    }
    if (name == "beltChainGen")
    {
        const sk = newSketchOnPlane(context, id + "sk", { "sketchPlane" : plane(vector(0, 0, 0) * inch, Z_DIRECTION, X_DIRECTION) });
        skCircle(sk, "a", { "center" : vector(20, 15) * inch, "radius" : 0.75 * inch });
        skCircle(sk, "b", { "center" : vector(20, 19) * inch, "radius" : 0.75 * inch });
        skSolve(sk);
        beltChainGen(context, id + "f", { "guides" : [
                            { "c" : sketchEntityQuery(id + "sk", EntityType.EDGE, "a"), "i" : true, "t" : true },
                            { "c" : sketchEntityQuery(id + "sk", EntityType.EDGE, "b"), "i" : true, "t" : true }
                        ] });
        return expectBodies(context, id + "f", 1);
    }
    if (name == "wiring")
    {
        const low = newSketchOnPlane(context, id + "low", { "sketchPlane" : plane(vector(0, 0, 0) * inch, Z_DIRECTION, X_DIRECTION) });
        skCircle(low, "c", { "center" : vector(24, 15) * inch, "radius" : 0.2 * inch });
        skSolve(low);
        const high = newSketchOnPlane(context, id + "high", { "sketchPlane" : plane(vector(0, 0, 2) * inch, Z_DIRECTION, X_DIRECTION) });
        skCircle(high, "c", { "center" : vector(28, 18) * inch, "radius" : 0.2 * inch });
        skSolve(high);
        const item = { "matchNormal" : true, "straightness" : 1 * inch, "flipNormal" : false };
        wiring(context, id + "f", { "wireElements" : [
                            mergeMaps(item, { "entity" : sketchEntityQuery(id + "low", EntityType.EDGE, "c") }),
                            mergeMaps(item, { "entity" : sketchEntityQuery(id + "high", EntityType.EDGE, "c") })
                        ] });
        return expectBodies(context, id + "f", 1);
    }
    if (name == "electricalChannel")
    {
        const sk = newSketchOnPlane(context, id + "sk", { "sketchPlane" : plane(vector(0, 0, 0) * inch, Z_DIRECTION, X_DIRECTION) });
        skLineSegment(sk, "l", { "start" : vector(0, 22) * inch, "end" : vector(6, 22) * inch });
        skSolve(sk);
        electricalChannel(context, id + "f", { "channels" : [{
                                "index" : 1, "name" : "", "channelLine" : sketchEntityQuery(id + "sk", EntityType.EDGE, "l"),
                                "channelPlane" : qCreatedBy(makeId("Top"), EntityType.FACE),
                                "height" : 0.25 * inch, "width" : 1 * inch, "holes" : false, "numberHoles" : 2,
                                "startOffset" : 1 * inch, "endOffset" : 1 * inch, "holeSize" : 0.1 * inch,
                                "textOffset" : 0 * inch, "textScale" : 0 * inch
                            }] });
        return expectBodies(context, id + "f", 1);
    }
    if (name == "electricalCable")
    {
        fCuboid(context, id + "a", { "corner1" : vector(8, 21, 0) * inch, "corner2" : vector(9, 22, 1) * inch });
        fCuboid(context, id + "b", { "corner1" : vector(13, 21, 0) * inch, "corner2" : vector(14, 22, 1) * inch });
        opMateConnector(context, id + "mcA", { "coordSystem" : coordSystem(vector(9, 21.5, 0.5) * inch, Y_DIRECTION, X_DIRECTION),
                    "owner" : qCreatedBy(id + "a", EntityType.BODY) });
        opMateConnector(context, id + "mcB", { "coordSystem" : coordSystem(vector(13, 21.5, 0.5) * inch, Y_DIRECTION, -X_DIRECTION),
                    "owner" : qCreatedBy(id + "b", EntityType.BODY) });
        electricalCable(context, id + "f", { "name" : "smoke", "wires" : [{
                                "index" : 1, "color" : OxWire::WireColor.RED,
                                "start" : qCreatedBy(id + "mcA", EntityType.BODY), "end" : qCreatedBy(id + "mcB", EntityType.BODY),
                                "flipStartEnd" : false, "startCPBias" : 1 * inch, "startEndCPBias" : 1 * inch, "wireEndCPBias" : 1 * inch
                            }] });
        return expectBodies(context, id + "f", 1);
    }
    if (name == "primitive")
    {
        const point = sketchPoint(context, id + "at", vector(30, 0, 0) * inch);
        primitive(context, id + "f", { "shape" : Primitive::PrimitiveShape.CYLINDER, "diameter" : 1 * inch, "depth" : 2 * inch, "location" : point });
        return expectBodies(context, id + "f", 1);
    }
    return "no such case";
}

/** A sketch point at `at` (on a horizontal sketch plane through it), as a vertex query. */
function sketchPoint(context is Context, id is Id, at is Vector) returns Query
{
    const sk = newSketchOnPlane(context, id, { "sketchPlane" : plane(vector(0, 0, at[2] / inch) * inch, Z_DIRECTION, X_DIRECTION) });
    skPoint(sk, "p", { "position" : vector(at[0], at[1]) });
    skSolve(sk);
    return sketchEntityQuery(id, EntityType.VERTEX, "p");
}

/** A 0.25 in plate on z = 0 between two XY corners. */
function makePlate(context is Context, id is Id, lo is Vector, hi is Vector) returns Query
{
    fCuboid(context, id, { "corner1" : vector(lo[0], lo[1], 0 * inch), "corner2" : vector(hi[0], hi[1], 0.25 * inch) });
    return qCreatedBy(id, EntityType.BODY);
}

/** The body's face nearest `point` (pass a point on the face you mean). */
function topFace(context is Context, body is Query, point is Vector) returns Query
{
    return qClosestTo(qOwnedByBody(body, EntityType.FACE), point);
}

function expectBodies(context is Context, id is Id, atLeast is number) returns string
{
    const n = size(evaluateQuery(context, qBodyType(qCreatedBy(id, EntityType.BODY), BodyType.SOLID)));
    return n >= atLeast ? "" : "made " ~ n ~ " solid bodies, expected at least " ~ atLeast;
}

function expectFacesAbove(context is Context, body is Query, count is number) returns string
{
    const n = size(evaluateQuery(context, qOwnedByBody(body, EntityType.FACE)));
    return n > count ? "" : "body has " ~ n ~ " faces, expected more than " ~ count;
}

// BEGIN premade origin-cube (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Origin Cube (Origin Cube / V16.4 / Origin Cube): Places an Origin Cube in a part studio, plus optional FRC design functions and constants (C-C calculators, bolt hole sizes, common FRC dimensions) for the Part Studio's variables.
 * Calls OriginCube::myFeature with every parameter at its default; `overrides` replaces any of them by name.
 */
function originCube(context is Context, id is Id, overrides is map)
{
    var definition = {
            "shape" : OriginCube::OriginType.Cube,
            "gLoc" : OriginCube::GroundLocation.Top,
            "MCEnabled" : true,
            "AllFunctions" : true,
            "BELT3" : false,
            "BELT5" : false,
            "BELTRT25" : false,
            "CHAIN25" : false,
            "CHAIN35" : false,
            "GEAR20" : false,
            "GEAR32" : false,
            "AllVariables" : true,
            "BoltVariables" : false,
            "HeatsetInserts" : false,
            "FRCRelated" : false,
            "advOptions" : false,
            "locationOverride" : false,
            "shapeSize" : 2 * inch
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("originCube: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    OriginCube::myFeature(context, id, definition);
}
// END premade origin-cube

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

// BEGIN premade isogrid (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Isogrid Pattern (Julia's Featurescripts / V182 / Isogrid): Cut an Isogrid pattern.
 * Calls Isogrid::myFeature with every parameter at its default; `overrides` replaces any of them by name.
 */
function isogridPattern(context is Context, id is Id, overrides is map)
{
    var definition = {
            "regions" : qNothing(),
            "bodies" : qNothing(),
            "edgeDir" : qNothing(),
            "depth" : 25 * millimeter,
            "doHoles" : true,
            "holeDia" : 0.196 * inch,
            "dimLen" : 25 * millimeter,
            "offsetUp" : false,
            "rib" : 0.125 * inch,
            "fillet" : 0.125 * inch,
            "angle" : 30 * degree
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("isogridPattern: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    Isogrid::myFeature(context, id, definition);
}
// END premade isogrid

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

// BEGIN premade 3d-printed (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * 3D Printed (Julia's Featurescripts / V182 / 3D Printed Mass): Approximate 3D printed object mass properties.
 * Calls Printed3D::myFeature with every parameter at its default; `overrides` replaces any of them by name.
 */
function printed3d(context is Context, id is Id, overrides is map)
{
    var definition = {
            "parts" : qNothing(),
            "material" : Printed3D::MATERIAL.PLA,
            "infill" : 67,
            "wallThickness" : 1.2 * millimeter,
            "walls" : 6
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("printed3d: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    Printed3D::myFeature(context, id, definition);
}
// END premade 3d-printed

// BEGIN premade fillet-all-edges (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Fillet All Edges (Julia's Featurescripts / V182 / FilletXpert): Fillet all edges on a face.
 * Calls FilletAllEdges::myFeature with every parameter at its default; `overrides` replaces any of them by name.
 */
function filletAllEdges(context is Context, id is Id, overrides is map)
{
    var definition = {
            "origin" : qNothing(),
            "radius" : 3 * millimeter,
            "exclusions" : qNothing()
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("filletAllEdges: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    FilletAllEdges::myFeature(context, id, definition);
}
// END premade fillet-all-edges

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

// BEGIN premade extrude-individual (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Extrude Individual (Julia's Featurescripts / V182 / Extrude Individual): Extrude adjacent regions without combining them into a single body.
 * Calls ExtrudeIndividual::extrudeIndividual with every parameter at its default; `overrides` replaces any of them by name.
 */
function extrudeIndividual(context is Context, id is Id, overrides is map)
{
    var definition = {
            "sketchRegions" : qNothing(),
            "endType" : ExtrudeIndividual::EndType.BLIND,
            "depth" : 25 * millimeter,
            "endQuery" : qNothing(),
            "flip" : false
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("extrudeIndividual: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    ExtrudeIndividual::extrudeIndividual(context, id, definition);
}
// END premade extrude-individual

// BEGIN premade wiring (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Wiring (Julia's Featurescripts / V182 / Wiring): Add a customizable swept profile between points.
 * Calls Wiring::wiring with every parameter at its default; `overrides` replaces any of them by name.
 */
function wiring(context is Context, id is Id, overrides is map)
{
    var definition = {
            "wireElements" : [],
            "wireCount" : Wiring::wireCountOptions.WIRES1,
            "customProfile" : qNothing(),
            "customGauge" : true,
            "diameter" : 0.125 * inch,
            "wireGauge" : 12,
            "clockingAngle" : ANGLE_360_ZERO_DEFAULT_BOUNDS[degree][1] * degree
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("wiring: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    Wiring::wiring(context, id, definition);
}
// END premade wiring

// BEGIN premade electrical-channel (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * ElectricalChannel (0xWire / V47 / 0xWire): Create a channel for electrical cables from a sketch line and plane the channel runs along. Works in tandem with the ElectricalCable feature script.
 * Calls OxWire::makeChannel with every parameter at its default; `overrides` replaces any of them by name.
 */
function electricalChannel(context is Context, id is Id, overrides is map)
{
    var definition = {
            "channels" : []
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("electricalChannel: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    OxWire::makeChannel(context, id, definition);
}
// END premade electrical-channel

// BEGIN premade electrical-cable (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Electrical Cable (0xWire / V47 / 0xWire): Create a cable made from one or more wires. Works in tandem with the ElectricalChannel feature script.
 * Calls OxWire::ElectricalWire with every parameter at its default; `overrides` replaces any of them by name.
 */
function electricalCable(context is Context, id is Id, overrides is map)
{
    var definition = {
            "name" : "",
            "wireType" : OxWire::WireType.POWER,
            "gauge" : OxWire::WireGauge.AWG1,
            "wireDiameter" : NONNEGATIVE_LENGTH_BOUNDS[meter][1] * meter,
            "device1" : OxWire::ConnectedDevice.MC,
            "device1name" : "",
            "device1Num" : 0,
            "pdhPort1" : OxWire::PDHPorts.BATTERY_IN,
            "connector1" : OxWire::Connector.ANDERSON,
            "connector1Name" : "Custom Connector",
            "connector1WeightOverride" : false,
            "connector1Weight" : 0,
            "wireLength1" : 0 * inch,
            "device2" : OxWire::ConnectedDevice.MC,
            "device2name" : "",
            "device2Num" : 0,
            "pdhPort2" : OxWire::PDHPorts.BATTERY_IN,
            "connector2" : OxWire::Connector.ANDERSON,
            "connector2Name" : "Custom Connector",
            "connector2WeightOverride" : false,
            "connector2Weight" : 0,
            "wireLength2" : 0 * inch,
            "fullWire" : true,
            "manufactured" : false,
            "adapter" : false,
            "overrideDensity" : false,
            "wireDensity" : 5,
            "overrideLength" : false,
            "forcedWireLength" : 0 * inch,
            "wires" : [],
            "arr" : [],
            "copyPart" : qNothing()
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("electricalCable: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    OxWire::ElectricalWire(context, id, definition);
}
// END premade electrical-cable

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

// BEGIN premade surface-text (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Surface Text (PP-SurfaceText-Beta / V2.2.0 / text.fs): Create raised or embossed text on any surface. Complete control of text spacing and alignment.
 * Calls SurfaceText::surfaceText with every parameter at its default; `overrides` replaces any of them by name.
 */
function surfaceText(context is Context, id is Id, overrides is map)
{
    var definition = {
            "baseLine" : qNothing(),
            "surface" : qNothing(),
            "alignment" : SurfaceText::Alignment.JUSTIFY,
            "height" : 0.125 * inch,
            "useExpression" : false,
            "textExpression" : "#TextVariable",
            "textLiteral" : "Change Me",
            "invertTextDirection" : false,
            "font" : SurfaceText::FontFace.OpenSans,
            "thickness" : 0.125 * inch,
            "invertExtrudeDirection" : false,
            "spacing" : 0.0,
            "kerning" : "",
            "vertialAlignment" : SurfaceText::VAlignment.BOTTOM_EXTENT,
            "baselineOffset" : 0.0 * inch,
            "letterType" : SurfaceText::LetterType.RAISED_ADD,
            "filletLetters" : false,
            "filletLength" : 0.0325 * inch,
            "text" : ""
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("surfaceText: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    SurfaceText::surfaceText(context, id, definition);
}
// END premade surface-text

// BEGIN premade primitive (generated by scripts/premade.mjs sync from onshape/catalog/features.json; do not edit)
/**
 * Primitive (robot-code (FRCDesignApp FeatureScripts) / primitive.fs): Sketch-free cylinder, rectangle or square extrude at a point.
 * Calls Primitive::primitive with every parameter at its default; `overrides` replaces any of them by name.
 */
function primitive(context is Context, id is Id, overrides is map)
{
    var definition = {
            "operationType" : NewBodyOperationType.NEW,
            "shape" : Primitive::PrimitiveShape.CYLINDER,
            "diameter" : 1 * inch,
            "width" : 2 * inch,
            "height" : 1 * inch,
            "size" : 1 * inch,
            "location" : qNothing(),
            "index" : 4,
            "endBound" : BoundingType.BLIND,
            "oppositeDirection" : false,
            "depth" : 2 * inch,
            "endBoundEntityFace" : qNothing(),
            "endBoundEntityBody" : qNothing(),
            "endBoundEntityVertex" : qNothing(),
            "hasOffset" : false,
            "offsetDistance" : 1 * inch,
            "offsetOppositeDirection" : false,
            "startOffset" : false,
            "startOffsetBound" : Primitive::StartOffsetType.BLIND,
            "startOffsetDistance" : 1 * inch,
            "startOffsetOppositeDirection" : false,
            "startOffsetEntity" : qNothing(),
            "angle" : 0 * degree,
            "angleReference" : qNothing(),
            "symmetric" : false,
            "hasSecondDirection" : false,
            "secondDirectionBound" : BoundingType.BLIND,
            "secondDirectionOppositeDirection" : true,
            "secondDirectionDepth" : 1 * inch,
            "secondDirectionBoundEntityFace" : qNothing(),
            "secondDirectionBoundEntityBody" : qNothing(),
            "secondDirectionBoundEntityVertex" : qNothing(),
            "hasSecondDirectionOffset" : false,
            "secondDirectionOffsetDistance" : 1 * inch,
            "secondDirectionOffsetOppositeDirection" : false,
            "defaultScope" : false,
            "booleanScope" : qNothing()
        };
    for (var entry in overrides)
    {
        if (definition[entry.key] == undefined)
        {
            throw regenError("primitive: unknown parameter " ~ entry.key);
        }
        definition[entry.key] = entry.value;
    }
    Primitive::primitive(context, id, definition);
}
// END premade primitive
