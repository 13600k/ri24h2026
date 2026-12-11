# COTS parts

**Prefer code.** Most FRCDesignLib parts are configurable Part Studios. Import one and instance it inside a subsystem's FeatureScript. That costs 0 calls, is version-pinned, and is placed exactly. Use the FRCDesignApp panel only for parts that exist only as Assemblies, or for a quick by-hand insert.

Look in `onshape/catalog/cots.json` first. Add every new part you resolve, with `import`, `configuration` and orientation notes.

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
                "configuration" : {},                          // {paramId : value} from cots.json; {} = default
                "name" : "Kraken " ~ i                         // optional instance name
            });
}
instantiate(context, inst);
```

- `transform(vector)` translates. For a rotation, use `toWorld(coordSystem(origin, xAxis, zAxis))`, or compose with `rotationAround(line(...), angle)`.
- Record each part's native orientation in its catalog `notes`, for example the shaft axis and where the face plane sits.
- Configuration values: enum parameters take the enum value name as a string, booleans `true`/`false`, quantities a value with units. Read the parameter IDs free in the browser, from the Part Studio's Configuration panel or the FRCDesignApp insert dialog. Or use `getConfiguration`, which costs 1 call ([api-recipes](api-recipes.md)).
- An instance becomes real parts in *our* Part Studio. It shows in the Parts list and in the BOM, with the source's part names.

## Route 2: FRCDesignApp panel (0 calls; verified)

1. Open an Assembly or a Part Studio. The right-hand panel holds the FRCDesignApp icon; open it if it's closed. Its content is an iframe from `app.frcdesign.org`.
2. The header button `FRCDesignLib` is a library switcher. Its entries are:
   - FRCDesignLib
   - **MKCad (Deprecated)**: the old MKCAD library, still insertable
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

When a fasten is unavoidable:
- In the browser it costs 0 calls, but picking a mate connector in the 3D viewport is fragile.
- By API, use [api-recipes](api-recipes.md):
  1. `getAssemblyDefinition` (1) gives instance IDs.
  2. Create two assembly mate connectors (1 each).
  3. Create the `BTMMate-64` FASTENED mate (1).
- Emit an `opMateConnector` in the subsystem FeatureScript at every point something attaches. It costs nothing, and gives the browser a clean pick target.
