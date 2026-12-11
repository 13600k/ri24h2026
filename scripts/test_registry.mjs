// Guards onshape/registry.json against drifting from the repo: one Onshape folder, any number of robot documents
// plus the scratch document, and every FeatureScript file under onshape/featurescript/<doc>/ owned by exactly one
// registry element of document <doc>.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { REPO_ROOT } from "./lib/browser.mjs";

const registry = JSON.parse(readFileSync(join(REPO_ROOT, "onshape", "registry.json"), "utf8"));
const FS_ROOT = join(REPO_ROOT, "onshape", "featurescript");
const ID = /^[0-9a-f]{24}$/;
const STATUSES = new Set(["test", "active", "archived"]);

/** Every document the registry knows, as [key, doc]: each robot under its key, plus "scratch". */
const documents = () => [...Object.entries(registry.robots ?? {}), ["scratch", registry.scratch]];

function fsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fsFiles(join(dir, e.name)) : e.name.endsWith(".fs") ? [join(dir, e.name)] : []);
}

test("registry names the Onshape folder that holds every agent document", () => {
  assert.equal(typeof registry.folder?.name, "string");
  assert.match(registry.folder.url, /^https:\/\/cad\.onshape\.com\/documents\?nodeId=[0-9a-f]{24}&resourceType=folder$/);
});

test("registry has a robots map and a scratch document, and no legacy single robot", () => {
  assert.equal(registry.robot, undefined, "use robots.<key>, not robot");
  assert.ok(registry.robots && Object.keys(registry.robots).length > 0);
  assert.ok(registry.scratch);
});

test("every document has a name, ids, a matching url and elements", () => {
  for (const [key, doc] of documents()) {
    assert.match(key, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${key}: keys are kebab-case directory names`);
    assert.equal(typeof doc.name, "string", `${key}.name`);
    assert.match(doc.did, ID, `${key}.did`);
    assert.match(doc.wid, ID, `${key}.wid`);
    assert.equal(doc.url, `https://cad.onshape.com/documents/${doc.did}/w/${doc.wid}`, `${key}.url`);
    assert.ok(doc.elements && typeof doc.elements === "object", `${key}.elements`);
    for (const [name, el] of Object.entries(doc.elements)) {
      assert.ok(["featurestudio", "partstudio", "assembly"].includes(el.type), `${key}.elements.${name}.type`);
      assert.match(el.eid, ID, `${key}.elements.${name}.eid`);
    }
  }
});

test("every robot has a status", () => {
  for (const [key, robot] of Object.entries(registry.robots)) {
    assert.ok(STATUSES.has(robot.status), `robots.${key}.status must be one of ${[...STATUSES].join(", ")}`);
  }
});

test("every element source exists and sits in its document's directory", () => {
  for (const [key, doc] of documents()) {
    for (const [name, el] of Object.entries(doc.elements)) {
      if (el.source == null) continue;
      assert.ok(existsSync(join(REPO_ROOT, el.source)), `${key}.elements.${name}.source ${el.source} is missing`);
      assert.ok(el.source.startsWith(`onshape/featurescript/${key}/`),
        `${key}.elements.${name}.source should be under onshape/featurescript/${key}/`);
    }
  }
});

test("every .fs file under onshape/featurescript/ is the source of exactly one registry element", () => {
  const sources = documents().flatMap(([, doc]) => Object.values(doc.elements).map((el) => el.source).filter(Boolean));
  for (const file of fsFiles(FS_ROOT)) {
    const rel = relative(REPO_ROOT, file).split(sep).join("/");
    assert.equal(sources.filter((s) => s === rel).length, 1, `${rel} needs exactly one registry element`);
  }
});
