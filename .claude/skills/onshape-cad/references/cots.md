# COTS parts

**Import COTS, never model it** (user review of Test Robot, 2026-12-11). Wheels, hex shafts, bearings, pulleys, sprockets, gears, planetary gearboxes, motors, spacers, collars, electronics and fasteners all exist in FRCDesignLib. Human CAD inserts them; Test Robot modelled them as cylinders, and that was the review's first complaint.

FRCDesignLib is the library formerly called **MKCAD**; the user may still call it that. The "MKCad (Deprecated)" entry in the panel's switcher is the legacy copy. Search FRCDesignLib first.

Pick the first route that works for the part:

1. **The part has a Part Studio** (most FRCDesignLib parts are configurable Part Studios): import it in the subsystem's FeatureScript and place it with `addInstance` (route 1). This costs 0 calls, is version-pinned and is placed exactly.
2. **The part exists only as an Assembly** (some gearboxes, modules and multi-part COTS): insert it with the FRCDesignApp panel (route 2) into the **subsystem's Assembly**, next to the subsystem's Part Studio.
   - Fasten it to an `opMateConnector` that the subsystem's FeatureScript emits at that spot (route 3).
   - Repeated parts, such as wheels along a shaft, can use one fasten plus Assembly Replicate onto mate connectors. Replicate is not yet verified here.
   - **Shafts:** frcdesign's Stage 1 course makes them with the `Robot Shaft` FeatureScript, not by hand and not as a fixed-length insert. It isn't catalogued yet; wire it up as a premade feature ([premade features](premade-features.md)) the first time a design needs a shaft.
3. **No COTS model exists:** only then model a stand-in.
   - Name it "… (placeholder)".
   - List it in the robot's `REFERENCES.md` under "COTS still to import".
   - Give it a material.

**Don't index the library.** A robot uses too many COTS parts for that; you'd end up copying all of FRCDesignLib. Search the panel per design, for the parts that design needs. `onshape/catalog/cots.json` only caches parts already resolved for code import (route 1), with their `import`, `configuration` and orientation notes. Check it first, and add a part when you resolve one for code.

## Route 1: Part Studio in code (0 calls; verified with the Kraken X60)

1. **Find the part's Part Studio.**
   - Insert it once with the FRCDesignApp panel (route 2), into a scratch Assembly.
   - Right-click the instance → "Open linked document". The right-click needs real mouse coordinates, because an icon overlays the label.
   - FRCDesignLib library entries are often an *Assembly* wrapper. If so, open its instance's linked document again to reach the Part Studio.
   - The tab URL `/documents/<did>/v/<vid>/e/<eid>` gives the IDs.
2. **Get the import line.** In any Feature Studio: Search tools → "Import" → Other documents → paste the URL → pick the Part Studio. Onshape writes `import(path : "<did>/<vid>/<eid>", version : "<microversion>");`. Add a namespace: `Kraken::import(...)`.
3. **Instance it:**

```
const inst = newInstantiator(id + "motors");
for (var i = 0; i < size(points); i += 1)
{
    addInstance(inst, Kraken::build, {
                "transform" : transform(points[i]),          // or toWorld(coordSystem) for a full frame
                "configuration" : {}                           // {paramId : value} from cots.json; {} = default
            });                                                // no "name": see below
}
instantiate(context, inst);
```

- `transform(vector)` translates. For a rotation, use `toWorld(coordSystem(origin, xAxis, zAxis))`, or compose with `rotationAround(line(...), angle)`.
- Record each part's native orientation in its catalog `notes`, for example the shaft axis and where the face plane sits.
- Configuration values: enum parameters take the enum value name as a string, booleans `true`/`false`, quantities a value with units. Read the parameter IDs free in the browser, from the Part Studio's Configuration panel or the FRCDesignApp insert dialog. Or use `getConfiguration`, which costs 1 call ([api-recipes](api-recipes.md)).
- **Leave out `"name"`.** A name with a space ("Main breaker", "Floor Kraken X60") makes `instantiate` fail with a bare "Execution error" (verified 2026-12-15; single words like "Battery" pass). The library part names are used anyway.
- **Configuration value ids are not the labels.** Probe them in code: `instantiate` each candidate inside `try { } catch { }` and report which pass with `throw regenError(...)`. One push tests twenty ids. Example: the WCP HTD pulley's "20t x 9mm" is `_20t_x_9mm` but "24t x 9mm" is `_24t_x` (cots.json).
- To place by size rather than by a measured native frame, `Layout::placeCots` in `onshape/featurescript/trench-drum-2026/layout.fs` measures the instance's box and turns its thinnest axis onto a target frame's Z.
- An instance becomes real parts in *our* Part Studio. It shows in the Parts list and in the BOM, with the source's part names.

## Route 2: FRCDesignApp panel (0 calls; verified)

1. Open an Assembly or a Part Studio. The right-hand panel holds the FRCDesignApp icon; open it if it's closed. Its content is an iframe from `app.frcdesign.org`.
2. The header button `FRCDesignLib` is a library switcher. Its entries are:
   - FRCDesignLib
   - **MKCad (Deprecated)**: the legacy copy from before the library was renamed FRCDesignLib, still insertable
   - ConfigLib (FTC)
   - FeatureScripts
   - Version Manager
   - Auto Assembly
3. Search ("Search FRCDesignLib…", then Enter) → click the result row → fill in the config dialog (the Kraken's has Back Cap Type, Simplified Model and Vendor) → **Insert**.
4. In an Assembly, the instance appears as `<Part name> <1>`. Position it with a mate (route 3) or by hand.

Playwright notes:
- Use `page.locator('iframe').contentFrame()` for the panel.
- The panel only exists after the page shows "Search tools".
- If clicking the panel toggle fails, click `.split-toggle-button-is-extension` through `evaluate`.

## Route 3: fasten in an Assembly (API, about 3–5 calls; not yet run here)

Prefer **no mate at all**:
- Subsystems are Part Studios positioned in robot coordinates. Insert each whole Part Studio into the robot Assembly at the identity transform, and fix the first instance (right-click → Fix in the browser, free).
- COTS that move with a subsystem are instanced inside its Part Studio (route 1), so they need no mate.
- Assembly-only COTS (route 2) are the exception. Each needs a fasten in the subsystem's Assembly, so emit the mate connector for it in the subsystem's FeatureScript.

When a fasten is unavoidable:
- In the browser it costs 0 calls, but picking a mate connector in the 3D viewport is fragile.
- By API, use [api-recipes](api-recipes.md):
  1. `getAssemblyDefinition` (1) gives instance IDs.
  2. Create two assembly mate connectors (1 each).
  3. Create the `BTMMate-64` FASTENED mate (1).
- Emit an `opMateConnector` in the subsystem FeatureScript at every point something attaches. It costs nothing, and gives the browser a clean pick target.
