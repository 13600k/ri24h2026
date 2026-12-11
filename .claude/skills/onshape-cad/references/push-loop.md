# Push loop (browser, 0 API calls)

## The command

```sh
node scripts/onshape_push.mjs --file onshape/featurescript/<x>.fs \
  --url <Feature Studio URL from registry.json> \
  --partstudio <Part Studio URL> --shots screenshots/<x>
```

It prints `{"ok": bool, "errors": [str], "screenshots": [path]}` and exits 0 when ok, 2 on errors, 1 on bad arguments. `--url` must be a workspace URL (`/w/`). `--shots` needs `--partstudio`.

The loop:
1. Edit the `.fs` file.
2. Push it.
3. If `ok` is false, fix the reported `line:col` errors and push again.
4. Look at the screenshots: Read the PNGs, or ask Qwen for a first pass with `echo "<question>" | python3 scripts/qwen.py --image <png>`, where the prompt is read from stdin.
5. Commit the `.fs` once it regenerates cleanly.

The first time a feature is used, add it to the Part Studio once in the browser: "Search tools…" → type the feature name → click the result inside `#command-search` → wait for the dialog to finish "Preparing…" → `.feature-dialog .button-ok`. A same-named toolbar label also matches the text, so scope the click to `#command-search`. Later pushes regenerate the feature in place with its saved parameters.

Screenshots go under `screenshots/<subsystem>/`, which is gitignored.

## What the script does (so you can do it by hand with Playwright MCP)

It never focuses the Chrome window. CDP keyboard and mouse input and screenshots work while the window is minimized or behind other apps.


1. Opens the Feature Studio, waits for `.ace_editor`, and checks that the page's element ID matches `--url`.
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
- Runtime messages give `line:col` in our file plus frames inside imported modules (paths like `<did>/<vid>/<eid>`).
