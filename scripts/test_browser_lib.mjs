import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadDotEnv, isOnshapeSignInHost, CDP_URL, onshapeCredentials } from "./lib/browser.mjs";

test("loadDotEnv parses KEY=value, strips CR and quotes, skips comments", () => {
  const dir = mkdtempSync(join(tmpdir(), "envtest-"));
  const p = join(dir, ".env");
  writeFileSync(p, '# comment\r\n\r\nA=1\r\nB="two words"\nC=\'three\'\nexport D=four\nE=x=y\n');
  assert.deepEqual(loadDotEnv(p), { A: "1", B: "two words", C: "three", D: "four", E: "x=y" });
});

test("loadDotEnv returns {} for a missing file", () => {
  assert.deepEqual(loadDotEnv(join(tmpdir(), "definitely-missing-" + Date.now())), {});
});

test("isOnshapeSignInHost accepts only https Onshape hosts", () => {
  assert.equal(isOnshapeSignInHost("https://cad.onshape.com/signin"), true);
  assert.equal(isOnshapeSignInHost("https://accounts.onshape.com/x"), true);
  assert.equal(isOnshapeSignInHost("http://cad.onshape.com/signin"), false);
  assert.equal(isOnshapeSignInHost("https://evil.com/?cad.onshape.com"), false);
  assert.equal(isOnshapeSignInHost("https://cad.onshape.com.evil.com/"), false);
  assert.equal(isOnshapeSignInHost("https://notonshape.com/"), false);
  assert.equal(isOnshapeSignInHost("not a url"), false);
});

test("CDP_URL is the local debugging endpoint", () => {
  assert.equal(CDP_URL, "http://127.0.0.1:9222");
});

test("onshapeCredentials reads ONSHAPE_EMAIL or ONSHAPE_USER, plus ONSHAPE_PASSWORD", () => {
  assert.deepEqual(onshapeCredentials({ ONSHAPE_EMAIL: "a@b.c", ONSHAPE_PASSWORD: "p" }), { email: "a@b.c", password: "p" });
  assert.deepEqual(onshapeCredentials({ ONSHAPE_USER: "u@b.c", ONSHAPE_PASSWORD: "p" }), { email: "u@b.c", password: "p" });
  assert.equal(onshapeCredentials({ ONSHAPE_USER: "u@b.c" }), null);
  assert.equal(onshapeCredentials({}), null);
});
