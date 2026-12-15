FeatureScript 3132;
import(path : "onshape/std/geometry.fs", version : "3132.0");
Layout::import(path : "ca8bceee19e30266aea8d06d", version : "c2309b9859f6609a55b5663c");

// Bumpers for Trench Drum 2026 (registry robots.trench-drum-2026), Part Studio "Bumpers".
// Source of truth: onshape/featurescript/trench-drum-2026/bumpers.fs. Push with scripts/onshape_push.mjs; never edit in Onshape.
// Numbers come from layout.fs (Layout::) and rules-check.md: padding and backing fill 2.0-6.5 in, covering the 2.5-5.75 in zone
// entirely (R405); 3/4 in birch plywood (hard parts 0.75 in out, R404 allows 1.25) and 2.5 in closed-cell PE foam (R402 >= 2.25),
// 3.25 in deep in all (R403 <= 4). Corners are filled with full-depth padding (R406). Built in a front half and a back half split at
// mid-side, as 9470 and 2910 do, each held by slotted aluminium brackets bolted to the frame rails inside the perimeter.
// References: kb/curated/patterns/bumper.md; facts bumper-backing-2026-variety (6800, 604: birch plywood), bumper-mount-stud-in-slot.

const BRACKET_T = 0.125 * inch;
const BRACKET_W = 2 * inch;
const BRACKET_TOP = 6.0 * inch;

annotation { "Feature Type Name" : "Trench Drum bumpers",
        "Feature Type Description" : "Two-piece plywood and PE foam bumpers in the REBUILT bumper zone, with slotted aluminium mounting brackets on the frame rails." }
export const trenchDrumBumpers = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
    }
    {
        var step = "start";
        try
        {
            const fh = Layout::FRAME_HALF;
            const bt = Layout::BUMPER_BACKING_T;
            const bo = fh + Layout::BUMPER_DEPTH;
            const z0 = Layout::BUMPER_BOTTOM;
            const z1 = Layout::BUMPER_TOP;

            for (var half in [-1, 1])   // -1 = front half, +1 = back half
            {
                const tag = half < 0 ? "Front" : "Back";
                const hid = id + (half < 0 ? "front" : "back");
                const yEdge = half * fh;
                step = "Backing";
                // Plywood backing: the end piece spans the corners; the side pieces run from the corner to mid-side.
                Layout::cuboid(context, hid + "endBacking", -fh - bt, fh + bt, yEdge, yEdge + half * bt, z0, z1);
                for (var s in [-1, 1])
                    Layout::cuboid(context, hid + ("sideBacking" ~ (s + 1)), s * fh, s * (fh + bt), 0 * inch, yEdge, z0, z1);
                step = "Foam";
                // Foam padding outside the backing, full depth around the corners.
                Layout::cuboid(context, hid + "endPad", -bo, bo, yEdge + half * bt, half * bo, z0, z1);
                for (var s in [-1, 1])
                    Layout::cuboid(context, hid + ("sidePad" ~ (s + 1)), s * (fh + bt), s * bo, 0 * inch, yEdge + half * bt, z0, z1);

                const backing = qUnion([qCreatedBy(hid + "endBacking", EntityType.BODY), qCreatedBy(hid + "sideBacking0", EntityType.BODY),
                            qCreatedBy(hid + "sideBacking2", EntityType.BODY)]);
                opBoolean(context, hid + "uniteBacking", { "tools" : backing, "operationType" : BooleanOperationType.UNION });
                const pad = qUnion([qCreatedBy(hid + "endPad", EntityType.BODY), qCreatedBy(hid + "sidePad0", EntityType.BODY),
                            qCreatedBy(hid + "sidePad2", EntityType.BODY)]);
                opBoolean(context, hid + "unitePad", { "tools" : pad, "operationType" : BooleanOperationType.UNION });
                Layout::nameAndMaterial(context, backing, tag ~ " bumper backing", "Birch plywood", 0.68, color(0.85, 0.72, 0.5));
                Layout::nameAndMaterial(context, pad, tag ~ " bumper padding", "PE foam (closed cell, 2.2 lb/ft3)", 0.035, color(0.8, 0.1, 0.1));

                step = "Brackets";
                // Brackets: an aluminium angle on top of a rail, its slotted leg against the rail's outer face, inside the perimeter, at the
                // stations layout.fs keeps clear of the modules, the floor plate flanges and the shooter brackets.
                const endX = Layout::BUMPER_END_BRACKET_X[half < 0 ? 0 : 1];
                const sideY = Layout::BUMPER_SIDE_BRACKET_Y[half < 0 ? 0 : 1];
                for (var s in [-1, 1])
                {
                    bracketOnEnd(context, hid + ("endBracket" ~ (s + 1)), s * endX, half);
                    bracketOnSide(context, hid + ("sideBracket" ~ (s + 1)), s, sideY);
                }
                Layout::nameAndMaterial(context, qCreatedBy(hid + "endBracket0", EntityType.BODY), tag ~ " bumper bracket", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));
                for (var b in ["endBracket2", "sideBracket0", "sideBracket2"])
                    Layout::nameAndMaterial(context, qCreatedBy(hid + b, EntityType.BODY), tag ~ " bumper bracket", "Aluminum 6061-T6", 2.70, color(0.75, 0.75, 0.78));

                step = "Mate connector";
                // A mate connector at each half's centre, for the robot assembly.
                opMateConnector(context, hid + "mate", {
                            "coordSystem" : coordSystem(vector(0 * inch, half * (bo - 0.01 * inch), (z0 + z1) / 2), vector(1, 0, 0), vector(0, 0, 1)),
                            "owner" : qCreatedBy(hid + "endPad", EntityType.BODY)
                        });
            }
        }
        catch (e)
        {
            throw regenError("failed at step '" ~ step ~ "': " ~ toString(e));
        }
    });

/** An angle bracket on an end rail (front or back) at x: a horizontal leg on the rail top and a slotted leg up its outer face. */
function bracketOnEnd(context is Context, id is Id, x is ValueWithUnits, half is number)
{
    const fh = Layout::FRAME_HALF;
    const top = Layout::FRAME_TOP;
    const w = BRACKET_W / 2;
    const yOut = half * fh;
    const yIn = half * (fh - Layout::RAIL_W);
    Layout::cuboid(context, id + "flat", x - w, x + w, yIn, yOut, top, top + BRACKET_T);
    Layout::cuboid(context, id + "leg", x - w, x + w, yOut - half * BRACKET_T, yOut, top, BRACKET_TOP);
    opBoolean(context, id + "unite", { "tools" : qCreatedBy(id, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
    slot(context, id + "slot", qUnion([qCreatedBy(id + "flat", EntityType.BODY), qCreatedBy(id + "leg", EntityType.BODY)]), vector(x, yOut - half * BRACKET_T / 2, (top + BRACKET_TOP) / 2 + 0.5 * inch),
        vector(0, 1, 0));
}

/** An angle bracket on a side rail (s = -1 left, +1 right) at y. */
function bracketOnSide(context is Context, id is Id, s is number, y is ValueWithUnits)
{
    const fh = Layout::FRAME_HALF;
    const top = Layout::FRAME_TOP;
    const w = BRACKET_W / 2;
    const xOut = s * fh;
    const xIn = s * (fh - Layout::RAIL_W);
    Layout::cuboid(context, id + "flat", xIn, xOut, y - w, y + w, top, top + BRACKET_T);
    Layout::cuboid(context, id + "leg", xOut - s * BRACKET_T, xOut, y - w, y + w, top, BRACKET_TOP);
    opBoolean(context, id + "unite", { "tools" : qCreatedBy(id, EntityType.BODY), "operationType" : BooleanOperationType.UNION });
    slot(context, id + "slot", qUnion([qCreatedBy(id + "flat", EntityType.BODY), qCreatedBy(id + "leg", EntityType.BODY)]), vector(xOut - s * BRACKET_T / 2, y, (top + BRACKET_TOP) / 2 + 0.5 * inch),
        vector(1, 0, 0));
}

/** A 1/4 in wide slot down from the top of the bracket's leg, centred on the side-view point c (z ignored), cut along `through`:
 *  the stud on the bumper backing drops into it. */
function slot(context is Context, id is Id, bracket is Query, c is Vector, through is Vector)
{
    const along = through[0] != 0 ? vector(0, 1, 0) : vector(1, 0, 0);
    const half = 0.125 * inch;
    const base = vector(c[0], c[1], 0 * inch);
    fCuboid(context, id + "tool", {
                "corner1" : base - along * half - through * inch + vector(0, 0, 1) * (BRACKET_TOP - 1.25 * inch),
                "corner2" : base + along * half + through * inch + vector(0, 0, 1) * (BRACKET_TOP + 0.5 * inch)
            });
    opBoolean(context, id + "cut", { "tools" : qCreatedBy(id + "tool", EntityType.BODY), "targets" : bracket,
                "operationType" : BooleanOperationType.SUBTRACTION });
}
