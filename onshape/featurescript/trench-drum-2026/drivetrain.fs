FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
Layout::import(path : "ca8bceee19e30266aea8d06d", version : "e8fa386f062726f88b26d3ac");
TubeConverter::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/7f62400703032fab9a7a3320", version : "fd1a825a7ff078f0d72ff512");
Isogrid::import(path : "95c00401c440b44ad8799ef5/8c57684b10a0dd810f1a0877/0d7c22c952c5c2ee2cfb1e43", version : "af876715f824ca3c49680165");
Primitive::import(path : "9cffa92db8b62219498f89af/9e8d47e3cbc6491d8e85582c/0b6d82737663bae0da0618d3", version : "d51b836621b88ea402bba068");
Battery::import(path : "913294293c53429a987b0e72/1935affef663e243a4b4ba57/d4fb95979d4ad65e959318a5", version : "4cab69ed3f599524b9776991");
PDH::import(path : "40c7074f3a9150f7c3476a13/f3bf32edd8ceb438992a2696/9b5953b29867a65e13ea2b18", version : "5e5c167e36199b8b6044e912");
MainBreaker::import(path : "913294293c53429a987b0e72/1935affef663e243a4b4ba57/36a27db0718a30acff00a6b0", version : "585444ff8b937e0e2a813979");
RoboRIO::import(path : "913294293c53429a987b0e72/1935affef663e243a4b4ba57/9ab551bdb91ea59eeb4479be", version : "4dce2a34f59df1f802733e7c");
CANivore::import(path : "913294293c53429a987b0e72/1935affef663e243a4b4ba57/08a4635ea91cab75a731c3b8", version : "a6d0a9ff12b72515032c240f");
VH109::import(path : "913294293c53429a987b0e72/1935affef663e243a4b4ba57/5afcc0ad45a27fa157b0e1c7", version : "263b340b72a8a38659fb96d8");
Pigeon2::import(path : "990a1de0f0e5dded8f3cec1b/b569e2bd005e19abd4ac33e7/c66c89d2f1fea1f4b1621f12", version : "706ef605d1dc6425182c543d");

// Drivetrain for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Drivetrain".
// Source of truth: onshape/featurescript/trench-drum-2026/drivetrain.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
// Every number comes from layout.fs (Layout::). References: kb/curated/patterns/swerve.md; facts cad-drive-rail-on-edge,
// swerve-frame-tube-eighth-wall, swerve-pocketed-bellypan, swerve-rail-wire-holes, rebuilt-2026-bump-scrape.
// - 2x1x1/8 6061 rails stand on edge (2 in tall, 1 in face up), drilled by the premade Tube Converter.
// - The 0.090 in 6061 bellypan bolts under the rails, notched for the modules, pocketed by the premade Isogrid.
// - Two HDPE wear strips under the pan take the scrape over the BUMP's crest, so nothing else touches it.
// - Grommeted wire holes through the side rails beside the electronics, cut with the premade Primitive.
// - Electronics from FRCDesignLib (cots.json), flat on the bellypan: battery and main breaker in front, the PDH under the floor,
//   roboRIO 2, VH-109, CANivore and Pigeon 2 under the feeder. The breaker, roboRIO, radio and Pigeon are assembly inserts on named
//   "Mount:" mate connectors (their Part Studios do not instantiate in code). The SDS MK5n modules are assembly-only (route 2): this studio emits
//   a mate connector at each frame corner (tube centrelines, tube top: the module's own origin) for the Drivetrain assembly.
// Premade wrappers are generated at the end: node scripts/premade.mjs sync onshape/featurescript/trench-drum-2026/drivetrain.fs.

annotation { "Feature Type Name" : "Trench Drum drivetrain",
        "Feature Type Description" : "Swerve frame: on-edge 2x1 rails, pocketed bellypan with HDPE skids, wire holes, and the drivetrain's COTS." }
export const trenchDrumDrivetrain = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        var step = "start";
        try
        {
            const fh = Layout::FRAME_HALF;
            const w = Layout::RAIL_W;
            const fb = Layout::FRAME_BOTTOM;
            const ft = Layout::FRAME_TOP;

            step = "Rails";
            // Rails: front and back run the full width; the sides fit between them.
            const rails = [
                    ["front", "Front rail", -fh, fh, -fh, -fh + w],
                    ["back", "Back rail", -fh, fh, fh - w, fh],
                    ["left", "Left rail", -fh, -fh + w, -fh + w, fh - w],
                    ["right", "Right rail", fh - w, fh, -fh + w, fh - w]
                ];
            var railParts = [];
            for (var r in rails)
            {
                const blank = id + ("rail" ~ r[0]);
                fCuboid(context, blank, { "corner1" : vector(r[2], r[4], fb), "corner2" : vector(r[3], r[5], ft) });
                tubeConverter(context, id + ("tube" ~ r[0]), {
                            "body" : qCreatedBy(blank, EntityType.BODY),
                            "wall" : Layout::RAIL_WALL,
                            "is_custom_name" : true,
                            "custom_name" : r[1] ~ " 2x1x1/8"
                        });
                railParts = append(railParts, qCreatedBy(blank, EntityType.BODY));
            }
            const allRails = qUnion(railParts);
            setMaterial(context, allRails, "Aluminum 6061-T6", 2.70);

            step = "Bellypan";
            // Bellypan: a cross that leaves the module corners open, bolted under the rails, pocketed.
            const mIn = Layout::MODULE_INNER;
            fCuboid(context, id + "panA", { "corner1" : vector(-mIn, -fh, fb - Layout::BELLYPAN_T), "corner2" : vector(mIn, fh, fb) });
            fCuboid(context, id + "panB", { "corner1" : vector(-fh, -mIn, fb - Layout::BELLYPAN_T), "corner2" : vector(fh, mIn, fb) });
            opBoolean(context, id + "panUnite", { "tools" : qUnion([qCreatedBy(id + "panA", EntityType.BODY), qCreatedBy(id + "panB", EntityType.BODY)]),
                        "operationType" : BooleanOperationType.UNION });
            const pan = qUnion([qCreatedBy(id + "panA", EntityType.BODY), qCreatedBy(id + "panB", EntityType.BODY)]);
            isogridPattern(context, id + "panPockets", {
                        "regions" : qClosestTo(qOwnedByBody(pan, EntityType.FACE), vector(0 * inch, 0 * inch, fb - Layout::BELLYPAN_T)),
                        "bodies" : pan,
                        "depth" : 2 * Layout::BELLYPAN_T,
                        "dimLen" : 2.5 * inch,
                        "rib" : 0.25 * inch
                    });
            Layout::nameAndMaterial(context, pan, "Bellypan 0.090", "Aluminum 6061-T6", 2.70, color(0.7, 0.7, 0.72));

            step = "HDPE skids under the pan";
            // HDPE skids under the pan's centre line: the BUMP's crest scrapes these (rebuilt-2026-bump-scrape).
            const skidTop = fb - Layout::BELLYPAN_T;
            for (var s in [-1, 1])
            {
                fCuboid(context, id + ("skid" ~ (s + 1)), {
                            "corner1" : vector(s * Layout::SKID_X - Layout::SKID_W / 2, -Layout::SKID_HALF_LEN, skidTop - Layout::SKID_T),
                            "corner2" : vector(s * Layout::SKID_X + Layout::SKID_W / 2, Layout::SKID_HALF_LEN, skidTop)
                        });
            }
            Layout::nameAndMaterial(context, qUnion([qCreatedBy(id + "skid0", EntityType.BODY), qCreatedBy(id + "skid2", EntityType.BODY)]),
                "BUMP skid (HDPE wear strip)", "HDPE", 0.95, color(0.95, 0.95, 0.95));

            step = "Wire holes through each side rail";
            // Wire holes through each side rail's tall faces beside the electronics, for grommets (swerve-rail-wire-holes).
            for (var s in [-1, 1])
            {
                const sketchId = id + ("wireSketch" ~ (s + 1));
                const sk = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(s * (fh - w / 2), -6.5 * inch, (fb + ft) / 2), vector(s, 0, 0)) });
                skPoint(sk, "p", { "position" : vector(0, 0) * inch });
                skSolve(sk);
                primitive(context, id + ("wireHole" ~ (s + 1)), {
                            "operationType" : NewBodyOperationType.REMOVE,
                            "shape" : Primitive::PrimitiveShape.CYLINDER,
                            "diameter" : 0.75 * inch,
                            "location" : qCreatedBy(sketchId, EntityType.VERTEX),
                            "depth" : 2 * w,
                            "symmetric" : true,
                            "booleanScope" : allRails
                        });
                opDeleteBodies(context, id + ("wireSketchDelete" ~ (s + 1)), { "entities" : qCreatedBy(sketchId, EntityType.BODY) });
            }

            step = "Electronics, each sitting on the pan";
            // Electronics, each sitting on the pan (thinnest box axis vertical); unverified orientations are checked on the screenshots.
            const panTop = Layout::FRAME_BOTTOM;
            const up = function(x, y) { return coordSystem(vector(x, y, panTop), X_DIRECTION, Z_DIRECTION); };
            const upTurned = function(x, y) { return coordSystem(vector(x, y, panTop), Y_DIRECTION, Z_DIRECTION); };   // long side across
            // Route 1 (code) where the library Part Studio instantiates; the breaker, roboRIO 2, VH-109 and Pigeon 2 Part Studios fail
            // to instantiate ("Execution error", any configuration; 2026-12-15), so they go into the Drivetrain assembly (route 2) on the
            // named mate connectors below.
            const parts = [
                    ["battery", Battery::build, {}, "Battery", 0, -7.85, true],
                    ["pdh", PDH::build, { "Simplified_Model" : true }, "PDH", 0, -2.2, true],
                    ["canivore", CANivore::build, {}, "CANivore", 5.6, 2.2, false]
                ];
            const route2 = [["Main breaker", 5.6, -9.0], ["roboRIO 2", -4.2, 4.2], ["VH-109 radio", 2.4, 4.8], ["Pigeon 2", 2.2, 1.6]];
            for (var k = 0; k < size(route2); k += 1)
            {
                const mid = id + ("mate" ~ k);
                opMateConnector(context, mid, { "coordSystem" : up(route2[k][1] * inch, route2[k][2] * inch), "owner" : pan });
                setProperty(context, { "entities" : qCreatedBy(mid, EntityType.BODY), "propertyType" : PropertyType.NAME,
                            "value" : "Mount: " ~ route2[k][0] });
            }
            var ext = {};
            var failed = [];
            for (var q in parts)
            {
                try
                {
                    ext[q[0]] = Layout::placeCots(context, id + q[0], q[1], q[2], q[3], q[6] ? upTurned(q[4] * inch, q[5] * inch) : up(q[4] * inch, q[5] * inch),
                        true, false);
                }
                catch (pe)
                {
                    failed = append(failed, toString(pe));
                }
            }
            if (size(failed) > 0)
            {
                var msg = "";
                for (var f in failed)
                    msg ~= f ~ " | ";
                throw regenError(msg);
            }
            var sizes = "";
            for (var e in ext)
                sizes ~= e.key ~ " " ~ roundTo(e.value[0] / inch) ~ "x" ~ roundTo(e.value[1] / inch) ~ "x" ~ roundTo(e.value[2] / inch) ~ " in; ";
            reportFeatureInfo(context, id, "COTS boxes (x, y, z after placing): " ~ sizes);

            step = "Mate connectors for the SDS MK5n modules";
            // Mate connectors for the SDS MK5n modules (route 2): at each frame corner's tube centrelines, on the tube top.
            const cm = fh - Layout::RAIL_W / 2;
            const corners = [["FL", -1, -1], ["FR", 1, -1], ["BL", -1, 1], ["BR", 1, 1]];
            for (var c in corners)
            {
                opMateConnector(context, id + ("module" ~ c[0]), {
                            "coordSystem" : coordSystem(vector(c[1] * cm, c[2] * cm, Layout::FRAME_TOP), vector(1, 0, 0), vector(0, 0, 1)),
                            "owner" : c[2] < 0 ? qCreatedBy(id + "railfront", EntityType.BODY) : qCreatedBy(id + "railback", EntityType.BODY)
                        });
            }
            opMateConnector(context, id + "origin", {
                        "coordSystem" : coordSystem(vector(0, 0, 0) * inch, vector(1, 0, 0), vector(0, 0, 1)),
                        "owner" : pan
                    });
        }
        catch (e)
        {
            throw regenError("failed at step '" ~ step ~ "': " ~ toString(e));
        }
    });

/** A length in inches to two decimals, for messages. */
function roundTo(v is number) returns number
{
    return round(v * 100) / 100;
}

/** Material (density in g/cm^3) for every part in `parts`. */
function setMaterial(context is Context, parts is Query, name is string, density is number)
{
    setProperty(context, { "entities" : parts, "propertyType" : PropertyType.MATERIAL, "value" : material(name, density * gram / centimeter ^ 3) });
}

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
