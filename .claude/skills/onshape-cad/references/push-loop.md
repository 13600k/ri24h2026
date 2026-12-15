# Push loop (browser, 0 API calls)

## The command

```sh
node scripts/onshape_push.mjs --file onshape/featurescript/<robot>/<x>.fs \
  --url <Feature Studio URL from registry.json> \
  --partstudio <Part Studio URL> --shots screenshots/<robot>/<x>
```

It prints `{"ok": bool, "errors": [str], "screenshots": [path]}` and exits 0 when ok, 2 on errors, 1 on bad arguments. `--url` must be a workspace URL (`/w/`). `--shots` needs `--partstudio`.

The loop:
1. Edit the `.fs` file.
2. Push it.
3. If `ok` is false, fix the reported `line:col` errors and push again.
4. Look at the screenshots: Read the PNGs, or ask Qwen for a first pass with `echo "<question>" | python3 scripts/qwen.py --image <png>`, where the prompt is read from stdin.
5. Commit the `.fs` once it regenerates cleanly.

The first time a feature is used, add one instance of it to the Part Studio:

```sh
node scripts/onshape_add_features.mjs --partstudio <Part Studio URL> --name "<Feature Type Name>"
```

- The script tries Search tools first. If that doesn't list a feature just committed to a Feature Studio in the same document, it falls back to the toolbar's "Custom features in this workspace" menu.
- Onshape won't accept a new feature whose dialog fails to regenerate: the dialog stays open, and the script cancels it after 60 s. So push a stub with the same `Feature Type Name` and exported symbol and an empty body, add the instance, then push the real code. Later pushes regenerate the instance in place with its saved parameters.

The push script rejects a file whose premade wrapper blocks are stale ([premade features](premade-features.md)); run `node scripts/premade.mjs sync <file>` first.

Screenshots go under `screenshots/<robot>/<subsystem>/`, which is gitignored.

## What the script does (so you can do it by hand with Playwright MCP)

It never focuses the Chrome window. CDP keyboard and mouse input and screenshots work while the window is minimized or behind other apps.


1. Opens the Feature Studio, always loading it fresh, waits for `.ace_editor`, and checks that the page's element ID matches `--url`. A tab left open for hours shows "Your Onshape session has timed out" and takes no clicks.
2. Requires exactly one visible Ace editor. It sets that editor's text with `ace.edit(editor).setValue(text, -1)`, not the clipboard, because auto-indent and auto-close would mangle the text.
3. **Proves the commit.** The Commit tool (`.tool-label` "Commit") is always visible, but its `.tool` ancestor has class `disabled` unless there are uncommitted edits.
   - If Commit is enabled, the script clicks it and waits up to 30 s for it to turn disabled again.
   - If Commit is disabled and the text was already identical, the workspace already holds this code.
   - Afterwards, the editor text must equal `--file` exactly.
   - Anything else is reported as "Feature Studio text was not committed: …", and the Part Studio isn't checked.
4. **Compile errors** come from the notices pane:
   - It opens the pane with `.notice-pane-toggle-button`.
   - Each notice is a `table.feature-script-notice-table`.
   - Severity is the icon-cell class: `fs-notice-error`, `fs-notice-warning` or `fs-notice-info`.
   - Row 1 is the message. Row 2 is `line:col element`, and the line is 1-based.
   - It ignores notices under `.notices-out-of-date`, which are stale.
5. **Runtime errors.** The script reloads the Part Studio, then waits until it has regenerated: no `.os-spinner-spinning` or `.loading-progress` visible, and the same feature list on 3 reads in a row. It gives up after about 60 s and reports "did not finish regenerating".
   - A failing feature's row is `.os-list-item.ns-list-item-error`, and its tooltip (`.os-list-item-label[data-bs-original-title]`) reads `<name> did not regenerate properly: <message>`.
   - **Runtime errors don't appear in the Feature Studio gutter.**
   - The notices pane's "Result: Regeneration complete" line appears even when a feature failed, so never take it as a pass.
6. **Screenshots:**
   - The views are Shift+7 (iso), Shift+1 (front) and Shift+5 (top). `f` fits the view; the script then zooms out two wheel notches anchored left of centre, and moves the pointer off the canvas.
   - Onshape's fit can clip geometry far from the origin in front and top views. If the framing matters, use `onshape_screenshot`, which costs 1 call per view.

## FeatureScript formats (verified 2026-12-11)

```
FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");
Ns::import(path : "<did>/<vid>/<eid>", version : "<element microversion>");
```

- `geometry.fs` imports the whole standard library and `common.fs` a subset. Individual std modules can't be imported on their own.
- Imports from another document work the same for a Part Studio and a Feature Studio. Let the Feature Studio's Import dialog write the line: Search tools → "Import" → Other documents → search or paste URL → pick the element. It fills in the right microversion.
- Put a namespace (`Ns::`) on every cross-document import, to avoid symbol clashes.
- Same-document imports use the element id as the path: `Layout::import(path : "<eid>", version : "<mv>");` (Import dialog → Current document → Feature Studios). Onshape advances their `version` itself whenever the imported studio changes (verified 2026-12-14 in Scratch). `onshape_push.mjs` therefore reads the live editor text first, copies the live version into each same-document import line of the repo file, pushes that, writes it back to `--file`, and lists the changes in `importsSynced`.
- Runtime messages give `line:col` in our file plus frames inside imported modules (paths like `<did>/<vid>/<eid>`).

## Runtime errors with no detail (0 calls)

The push reports "Error regenerating." or "Execution error" with no line. Before spending an API call on `getFeatureStatus`:

- **Name the step.** Wrap the feature body in a step tracker: `var step = "start";`, `step = "<label>";` before each block, and a catch that rethrows `regenError("failed at step '" ~ step ~ "': " ~ toString(e))`. The push output then names the step and the error code. A throwaway script that turns each 8-space `// ` comment into a step does it in one pass.
- **Usual causes, in the order found on Trench Drum 2026:**
  - a name declared twice in one scope (`const pan` for a query, then again for a height);
  - a reserved word as a name (`box`; `npm test` lints for it);
  - an `addInstance` `"name"` with a space ([cots](cots.md));
  - a guessed configuration id;
  - `BOOLEAN_SAME_INPUT`: `qCreatedBy(id)` also returns bodies made under child ids (`id + "core"`), so a subtraction whose targets are `qCreatedBy(id)` and whose tool is `qCreatedBy(id + "core")` subtracts the core from itself. Use `qSubtraction`, or give the main body its own child id.
- Premade features that make sketch bodies or mate connectors leave non-solid bodies in `qCreatedBy(id)`: filter with `qBodyType(..., BodyType.SOLID)` before a boolean.

## Materials (every part you model)

Every part a subsystem file models gets a material, so the BOM says what to cut it from and the mass properties are real. COTS inserts bring their own materials. `npm test` (`scripts/test_fs_lint.mjs`) fails an `active` robot's `.fs` that models parts but never sets one.

```
/** Material for every part in `parts`: the name as it should read in the BOM, density in g/cm^3. */
function setMaterial(context is Context, parts is Query, name is string, density is number)
{
    setProperty(context, { "entities" : parts, "propertyType" : PropertyType.MATERIAL,
                "value" : material(name, density * gram / centimeter ^ 3) });
}

setMaterial(context, qCreatedBy(id + "armPlates", EntityType.BODY), "Polycarbonate", 1.20);
```

`material()` is proven under `import(path : "onshape/std/geometry.fs", ...)`, which three vendored features use (`onshape/vendor/3d-printed.fs:90`). Under `common.fs` it is not yet verified. If the push reports `material` as undefined, switch the file's std import to `geometry.fs`.

| Use | Material name | Density (g/cm³) |
|---|---|---|
| Plates, tube, brackets, bellypan | Aluminum 6061-T6 | 2.70 |
| High-strength machined parts | Aluminum 7075-T6 | 2.81 |
| Plates outside the frame, guards, ramps | Polycarbonate | 1.20 |
| Flexible plates | SRPP (polypropylene) | 0.90 |
| Bushings, low-friction blocks | Acetal (Delrin) | 1.41 |
| Wear strips | HDPE | 0.95 |
| Dead axles, pins, steel plate | Steel | 7.85 |
| Carbon fibre tube or plate | Carbon fiber | 1.55 |

Printed parts use the premade `printed3d` instead ([premade features](premade-features.md)): it sets a density from infill and walls.
