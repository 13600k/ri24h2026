// Shared helpers for driving the dedicated Onshape Chrome window over CDP.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const CDP_URL = "http://127.0.0.1:9222";
export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Parse a KEY=value .env file. Missing file -> {}. Never logs values. */
export function loadDotEnv(path = join(REPO_ROOT, ".env")) {
  if (!existsSync(path)) return {};
  const out = {};
  for (let line of readFileSync(path, "utf8").split("\n")) {
    line = line.replace(/\r$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("export ")) line = line.slice(7).trim();
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    let value = line.slice(eq + 1).trim();
    if (value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0]) {
      value = value.slice(1, -1);
    }
    out[line.slice(0, eq).trim()] = value;
  }
  return out;
}

/** {email, password} from ONSHAPE_EMAIL (or ONSHAPE_USER) and ONSHAPE_PASSWORD, else null. */
export function onshapeCredentials(env) {
  const email = env.ONSHAPE_EMAIL || env.ONSHAPE_USER;
  return email && env.ONSHAPE_PASSWORD ? { email, password: env.ONSHAPE_PASSWORD } : null;
}

/** True only for https URLs on onshape.com or a subdomain of it. */
export function isOnshapeSignInHost(url) {
  let u;
  try { u = new URL(url); } catch { return false; }
  return u.protocol === "https:" && (u.hostname === "onshape.com" || u.hostname.endsWith(".onshape.com"));
}

/** Attach to the dedicated Chrome (start it with scripts/onshape-browser.sh). */
export async function connect() {
  const { chromium } = await import("playwright");
  const browser = await chromium.connectOverCDP(CDP_URL);
  const context = browser.contexts()[0] ?? (await browser.newContext());
  return { browser, context };
}
