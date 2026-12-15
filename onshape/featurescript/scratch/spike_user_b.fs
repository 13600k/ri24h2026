FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
import(path : "adf0dae0490fa67c9b1f941e", version : "c66c21952e9229e8895612b2");

// Same-document import spike (2026-12-14): a cube whose size comes from spike_const_a.fs.
annotation { "Feature Type Name" : "Spike cube" }
export const spikeCube = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        fCuboid(context, id + "cube", { "corner1" : vector(0, 0, 0) * inch, "corner2" : vector(1, 1, 1) * SPIKE_SIZE });
        setProperty(context, { "entities" : qCreatedBy(id + "cube", EntityType.BODY), "propertyType" : PropertyType.MATERIAL,
                    "value" : material("Aluminum 6061-T6", 2.70 * gram / centimeter ^ 3) });
        reportFeatureInfo(context, id, "SPIKE_SIZE = " ~ toString(SPIKE_SIZE));
    });
