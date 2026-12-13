// Read a Part Studio's "Show code" text in the browser: the whole studio as FeatureScript, with every feature call,
// its parameters and the custom features' import namespaces. Browser UI only, no Onshape REST API calls.
// Works in workspaces and in versions (read-only views), as long as the Part Studio is the active tab: right-clicking
// its tab from another element only switches to it (seen 2026-12-11 in 469's version "As-built view (study)").

const visibleCode = (page) => page.evaluate(() =>
  [...document.querySelectorAll(".ace_editor")].map((e) => { try { return ace.edit(e).getValue(); } catch { return ""; } })
    .find((t) => t.includes("definePartStudio")) ?? null);

/** Open `url` (a Part Studio element URL: /w/, /v/ or /m/), show its code and return the text. Leaves the page on
 *  the Part Studio, not in the code view. Throws when the tab or the code view doesn't appear. */
export async function readShowCode(page, url, { timeoutMs = 20000 } = {}) {
  const eid = url.match(/\/e\/([0-9a-f]{24})/)?.[1];
  if (!eid) throw new Error(`not an element URL: ${url}`);
  if (!page.url().includes(`/e/${eid}`)) await page.goto(url);
  const tab = page.locator(`tab-list-item[data-id="${eid}"]`).first();
  await tab.waitFor({ timeout: 60000 });
  await page.locator("canvas").first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(3000);
  // The tab menu can render late (four 469 studios "had no Show code" in one run, 2026-12-11): wait for the entry,
  // and right-click once more if it never shows.
  const item = page.getByText("Show code", { exact: true }).filter({ visible: true }).first();
  let shown = false;
  for (let attempt = 0; attempt < 2 && !shown; attempt++) {
    await tab.click({ button: "right" });
    shown = await item.waitFor({ timeout: 5000 }).then(() => true, () => false);
    if (!shown) { await page.keyboard.press("Escape"); await page.waitForTimeout(1500); }
  }
  if (!shown) throw new Error("no Show code entry for this tab");
  await item.click();
  let text = null;
  for (let t = 0; t < timeoutMs && !text; t += 500) {
    await page.waitForTimeout(500);
    text = await visibleCode(page);
  }
  await page.goto(url);  // back from the code view to the Part Studio
  if (!text) throw new Error(`the Show code view did not appear within ${timeoutMs / 1000} s`);
  return text;
}
