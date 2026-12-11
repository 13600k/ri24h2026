FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");
Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
Primitive::import(path : "9cffa92db8b62219498f89af/9e8d47e3cbc6491d8e85582c/0b6d82737663bae0da0618d3", version : "d51b836621b88ea402bba068");

// Drivetrain frame for the ri24h2026 robot.
// Source of truth: onshape/featurescript/drivetrain.fs in the repo. Push with scripts/onshape_push.mjs; do not edit in Onshape.
// Robot coordinates: origin at the frame centre on the frame's bottom plane, +Z up, front of the robot = -Y.

const OUTER_SIZE_BOUNDS = { (meter) : [0.25, 0.6858, 1.5], (inch) : 27 } as LengthBoundSpec;
const TUBE_WIDTH_BOUNDS = { (meter) : [0.005, 0.0508, 0.2], (inch) : 2 } as LengthBoundSpec;
const TUBE_HEIGHT_BOUNDS = { (meter) : [0.005, 0.0254, 0.2], (inch) : 1 } as LengthBoundSpec;
const WALL_BOUNDS = { (meter) : [0.0005, 0.003175, 0.02], (inch) : 0.125 } as LengthBoundSpec;
const MODULE_INSET_BOUNDS = { (meter) : [0.0, 0.066675, 0.5], (inch) : 2.625 } as LengthBoundSpec;

/** Diameter of the wire pass-through cut in the front rail with the premade Primitive feature. */
const WIRE_HOLE_DIAMETER = 1 * inch;

annotation { "Feature Type Name" : "Drivetrain frame",
        "Feature Type Description" : "Square box-tube drivetrain frame with a mate connector and a Kraken X60 placeholder at each swerve module point." }
export const drivetrainFrame = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Outer size" }
        isLength(definition.outerSize, OUTER_SIZE_BOUNDS);

        annotation { "Name" : "Tube width (in plane)" }
        isLength(definition.tubeWidth, TUBE_WIDTH_BOUNDS);

        annotation { "Name" : "Tube height" }
        isLength(definition.tubeHeight, TUBE_HEIGHT_BOUNDS);

        annotation { "Name" : "Wall thickness" }
        isLength(definition.wall, WALL_BOUNDS);

        annotation { "Name" : "Module inset", "Description" : "Distance from each outer edge to a swerve module's centre. Placeholder until the team picks a module." }
        isLength(definition.moduleInset, MODULE_INSET_BOUNDS);
    }
    {
        const half = definition.outerSize / 2;
        const w = definition.tubeWidth;
        const h = definition.tubeHeight;
        if (2 * definition.wall >= min(w, h))
        {
            throw regenError("Wall is too thick for the tube.", ["wall"]);
        }
        if (2 * w >= definition.outerSize)
        {
            throw regenError("Tube is too wide for the frame.", ["tubeWidth"]);
        }
        if (definition.moduleInset >= half)
        {
            throw regenError("Module inset must be less than half the outer size.", ["moduleInset"]);
        }

        // Front and back rails run the full width along X; the side rails fit between them along Y.
        const rails = [
                { "name" : "Front rail", "lo" : vector(-half, -half), "hi" : vector(half, -half + w), "axis" : 0 },
                { "name" : "Back rail", "lo" : vector(-half, half - w), "hi" : vector(half, half), "axis" : 0 },
                { "name" : "Left rail", "lo" : vector(-half, -half + w), "hi" : vector(-half + w, half - w), "axis" : 1 },
                { "name" : "Right rail", "lo" : vector(half - w, -half + w), "hi" : vector(half, half - w), "axis" : 1 }
            ];
        for (var i = 0; i < size(rails); i += 1)
        {
            boxTube(context, id + ("rail" ~ i), rails[i], h, definition.wall);
        }
        const frontRail = qCreatedBy(id + "rail0" + "outer", EntityType.BODY);
        const backRail = qCreatedBy(id + "rail1" + "outer", EntityType.BODY);

        wireHole(context, id + "wire", vector(0 * inch, -half + w / 2, h), h, frontRail);

        // Swerve module points on the frame's bottom plane, each with a mate connector and a Kraken X60 placeholder.
        const p = half - definition.moduleInset;
        const corners = [vector(p, p), vector(-p, p), vector(-p, -p), vector(p, -p)];
        const motors = newInstantiator(id + "motors");
        for (var i = 0; i < size(corners); i += 1)
        {
            const at = vector(corners[i][0], corners[i][1], 0 * meter);
            opMateConnector(context, id + ("module" ~ i), {
                        "coordSystem" : coordSystem(at, vector(1, 0, 0), vector(0, 0, 1)),
                        "owner" : corners[i][1] > 0 * meter ? backRail : frontRail
                    });
            // Sits on top of the frame, shaft pointing down through the module point (the Kraken's shaft is its +Z).
            addInstance(motors, Kraken::build, {
                        "transform" : toWorld(coordSystem(vector(at[0], at[1], h), vector(1, 0, 0), vector(0, 0, -1)))
                    });
        }
        instantiate(context, motors);
    });

/** A hollow rectangular tube from rail.lo to rail.hi (in XY), from z = 0 to `height`, open at both ends of `rail.axis`. */
function boxTube(context is Context, id is Id, rail is map, height is ValueWithUnits, wall is ValueWithUnits)
{
    const lo = vector(rail.lo[0], rail.lo[1], 0 * meter);
    const hi = vector(rail.hi[0], rail.hi[1], height);
    fCuboid(context, id + "outer", { "corner1" : lo, "corner2" : hi });

    // Shrink across the tube; overshoot along it so both ends come out open.
    var innerLo = lo + vector(wall, wall, wall);
    var innerHi = hi - vector(wall, wall, wall);
    innerLo[rail.axis] = lo[rail.axis] - wall;
    innerHi[rail.axis] = hi[rail.axis] + wall;
    fCuboid(context, id + "inner", { "corner1" : innerLo, "corner2" : innerHi });
    opBoolean(context, id + "hollow", {
                "tools" : qCreatedBy(id + "inner", EntityType.BODY),
                "targets" : qCreatedBy(id + "outer", EntityType.BODY),
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    setProperty(context, {
                "entities" : qCreatedBy(id + "outer", EntityType.BODY),
                "propertyType" : PropertyType.NAME,
                "value" : rail.name
            });
}

/**
 * A vertical wire pass-through, cut with the premade FRCDesignLib "Primitive" feature (see onshape/catalog/features.json).
 * `top` is the centre of the hole on the rail's top face; the cut is symmetric and deep enough to pass both walls.
 */
function wireHole(context is Context, id is Id, top is Vector, height is ValueWithUnits, target is Query)
{
    const sketch = newSketchOnPlane(context, id + "location", { "sketchPlane" : plane(top, vector(0, 0, 1)) });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    Primitive::primitive(context, id + "cut", {
                "operationType" : NewBodyOperationType.REMOVE,
                "shape" : Primitive::PrimitiveShape.CYLINDER,
                "diameter" : WIRE_HOLE_DIAMETER, "width" : 2 * inch, "height" : 1 * inch, "size" : 1 * inch,
                "location" : qCreatedBy(id + "location", EntityType.VERTEX),
                "index" : 4,
                "endBound" : BoundingType.BLIND, "oppositeDirection" : false, "depth" : 4 * height,
                "endBoundEntityFace" : qNothing(), "endBoundEntityBody" : qNothing(), "endBoundEntityVertex" : qNothing(),
                "hasOffset" : false, "offsetDistance" : 1 * inch, "offsetOppositeDirection" : false,
                "startOffset" : false, "startOffsetBound" : Primitive::StartOffsetType.BLIND, "startOffsetDistance" : 1 * inch,
                "startOffsetOppositeDirection" : false, "startOffsetEntity" : qNothing(),
                "angle" : 0 * degree, "angleReference" : qNothing(), "symmetric" : true,
                "hasSecondDirection" : false, "secondDirectionBound" : BoundingType.BLIND, "secondDirectionOppositeDirection" : true,
                "secondDirectionDepth" : 1 * inch, "secondDirectionBoundEntityFace" : qNothing(),
                "secondDirectionBoundEntityBody" : qNothing(), "secondDirectionBoundEntityVertex" : qNothing(),
                "hasSecondDirectionOffset" : false, "secondDirectionOffsetDistance" : 1 * inch,
                "secondDirectionOffsetOppositeDirection" : false,
                "defaultScope" : false, "booleanScope" : target
            });
    opDeleteBodies(context, id + "deleteLocation", { "entities" : qCreatedBy(id + "location", EntityType.BODY) });
}
