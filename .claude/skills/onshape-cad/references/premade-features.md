# Premade (public) custom features

FRCDesignApp's library switcher → **FeatureScripts** lists the curated FRC features, built from `github.com/robot-education/robot-code` → `featurescripts/released/<name>/<name>.fs`:

- Robot lighten, Quick rib
- Robot frame, Robot spacer, Robot shaft, Robot nut strip, Robot bearing hat, Robot gear
- Robot print adapter, Robot spline profile
- Robot belt, Robot pulley, Robot belt tuner
- Multi extrude, Multi revolve, Primitive
- Assembly mirror
- Robot dogbone fillet, Robot grid

Each entry's "…" menu has "Get FeatureScript", "Open example", "View code" (GitHub) and "Report an issue". Look in `onshape/catalog/features.json` first, and catalog each new feature you use.

## Route 1: import and call from our FeatureScript (verified with Primitive)

1. **Get it into a Part Studio once.** FRCDesignApp → FeatureScripts → **Add** puts the feature in the toolbar. You can also use the Part Studio's custom-features toolbar icon and search Public.
2. **Find its Feature Studio.** Add an instance, then right-click it in the feature list → "Open linked document". That gives `/documents/<did>/v/<vid>/e/<eid>`. Then delete the UI instance.
3. **Import it** with our Feature Studio's Import dialog (see push-loop.md), which writes the line with the right microversion:
   `Primitive::import(path : "<did>/<vid>/<eid>", version : "<microversion>");`
4. **Get every parameter.** A direct call does **not** fill in annotation defaults, so the call must pass every parameter the precondition reads, hidden ones included. Two ways:
   - **Free:** read the source. Use "View code", or the Feature Studio in the browser. Follow the predicates it calls, such as `extrudeEndPredicate` and `booleanStepTypePredicate`, into their modules. The `robot-code` repo has them under `featurescripts/core/`.
   - **1 call (easier):** leave the UI-added instance in place and call `getPartStudioFeatures` ([api-recipes](api-recipes.md)). Each `parameters[]` entry gives `parameterId`, its type (`BTMParameterEnum-145` plus `enumName`, `BTMParameterQuantity-147` plus `expression`, `BTMParameterBoolean-144`, `BTMParameterQueryList-148`) and the current value. The feature's `namespace` encodes the import: `d<did>::v<vid>::e<eid>::m<microversion>`.
5. **Call it:** `Ns::<symbol>(context, id + "name", definition);`
   - Enums defined in the module need its namespace: `Primitive::PrimitiveShape.CYLINDER`, `Primitive::StartOffsetType.BLIND`. Std enums don't: `BoundingType.BLIND`, `NewBodyOperationType.NEW`.
   - Query parameters take queries made in code, or `qNothing()`. To place something at a point, make a sketch point first and pass `qCreatedBy(id + "sk", EntityType.VERTEX)`. Delete the sketch afterwards with `opDeleteBodies`.
   - A failure in the called feature shows up as *our* feature failing, with a stack trace into the module.

Verified call (Primitive cylinder, 1 in diameter × 2 in, at a sketch point):

```
const sk = newSketchOnPlane(context, id + "primLoc", { "sketchPlane" : plane(vector(-3, 0, 0) * inch, vector(0, 0, 1)) });
skPoint(sk, "p", { "position" : vector(0, 0) * inch });
skSolve(sk);
Primitive::primitive(context, id + "prim", {
            "operationType" : NewBodyOperationType.NEW, "shape" : Primitive::PrimitiveShape.CYLINDER,
            "diameter" : 1 * inch, "width" : 2 * inch, "height" : 1 * inch, "size" : 1 * inch,
            "location" : qCreatedBy(id + "primLoc", EntityType.VERTEX), "index" : 4,
            "endBound" : BoundingType.BLIND, "oppositeDirection" : false, "depth" : 2 * inch,
            "endBoundEntityFace" : qNothing(), "endBoundEntityBody" : qNothing(), "endBoundEntityVertex" : qNothing(),
            "hasOffset" : false, "offsetDistance" : 1 * inch, "offsetOppositeDirection" : false,
            "startOffset" : false, "startOffsetBound" : Primitive::StartOffsetType.BLIND, "startOffsetDistance" : 1 * inch,
            "startOffsetOppositeDirection" : false, "startOffsetEntity" : qNothing(),
            "angle" : 0 * degree, "angleReference" : qNothing(), "symmetric" : false,
            "hasSecondDirection" : false, "secondDirectionBound" : BoundingType.BLIND, "secondDirectionOppositeDirection" : true,
            "secondDirectionDepth" : 1 * inch, "secondDirectionBoundEntityFace" : qNothing(),
            "secondDirectionBoundEntityBody" : qNothing(), "secondDirectionBoundEntityVertex" : qNothing(),
            "hasSecondDirectionOffset" : false, "secondDirectionOffsetDistance" : 1 * inch,
            "secondDirectionOffsetOppositeDirection" : false, "defaultScope" : false, "booleanScope" : qNothing()
        });
opDeleteBodies(context, id + "deleteLoc", { "entities" : qCreatedBy(id + "primLoc", EntityType.BODY) });
```

For `operationType` ADD or REMOVE, `"defaultScope" : true` means "merge with all": a REMOVE would also cut instanced COTS parts. Set `"defaultScope" : false` and pass the target bodies in `"booleanScope"`. For NEW, the scope is ignored.

## Route 2: Custom Features dialog in the UI (0 calls)

Use this for one-off, hand-placed use in a Part Studio that is *not* agent-owned.
1. Use FRCDesignApp → FeatureScripts → Add, or the custom-features toolbar icon → search → add.
2. Then: Search tools → feature name → fill in the dialog → OK.

It can't be repeated from the repo, so prefer Route 1 for robot geometry.
