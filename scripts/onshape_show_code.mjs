#!/usr/bin/env node
// Save a Part Studio's "Show code" text: the whole studio as FeatureScript, with every feature call and all of its
// parameter values, import namespaces included. It is the free way to read a custom feature's exact UI defaults
// (scripts/premade.mjs harvest reads the file). Browser UI only: no Onshape REST API calls, never focuses the window.
//
//   node scripts/onshape_show_code.mjs --partstudio <url> --out <file>
//
// Prints {"ok": bool, "out": path, "features": n, "error": str | null}. Exit 0 if saved, 2 if not, 1 on bad arguments.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { connect } from "./lib/browser.mjs";
import { elementIdFromUrl } from "./lib/push.mjs";
import { parseShowCodeArgs } from "./lib/addfeatures.mjs";

let opts;
try {
  opts = parseShowCodeArgs(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const eid = elementIdFromUrl(opts.partstudio);
const visibleEditorTexts = (page) => page.evaluate(() =>
  [...document.querySelectorAll(".ace_editor")].filter((e) => e.offsetWidth).map((e) => ace.edit(e).getValue()));

const { browser, context } = await connect();
let result;
try {
  const page = context.pages().find((p) => elementIdFromUrl(p.url()) === eid) ?? context.pages()[0] ?? (await context.newPage());
  await page.goto(opts.partstudio);
  await page.getByText("Search tools").filter({ visible: true }).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.locator(`tab-list-item[data-id="${eid}"]`).first().click({ button: "right" });
  await page.waitForTimeout(800);
  await page.getByText("Show code", { exact: true }).filter({ visible: true }).first().click();
  let text = null;
  for (let i = 0; i < 40 && !text; i++) {
    await page.waitForTimeout(500);
    text = (await visibleEditorTexts(page)).find((t) => t.includes("definePartStudio")) ?? null;
  }
  if (!text) throw new Error("the Show code view did not appear within 20 s");
  writeFileSync(opts.out, text);
  const features = (text.match(/^\s*try\(features\.\w+\(id\)\);/gm) ?? []).length;
  result = { ok: true, out: resolve(opts.out), features, error: null };
  await page.goto(opts.partstudio); // leave the Part Studio view as it was
} catch (e) {
  result = { ok: false, out: null, features: 0, error: e.message.split("\n")[0] };
} finally {
  await browser.close().catch(() => {});
}
console.log(JSON.stringify(result, null, 1));
process.exit(result.ok ? 0 : 2);
