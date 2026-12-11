// Pure helpers for scripts/onshape_add_features.mjs, kept browser-free for tests.
import { isOnshapeElementUrl } from "./push.mjs";

export const USAGE =
  'usage: node scripts/onshape_add_features.mjs --partstudio <url> --name "<feature>" [--name "<feature>" ...]';

/** Parse CLI flags into {partstudio, names}. Throws Error with a usage hint on bad input. */
export function parseAddArgs(argv) {
  const opts = { partstudio: null, names: [] };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag !== "--partstudio" && flag !== "--name") throw new Error(`unknown argument ${flag}\n${USAGE}`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value\n${USAGE}`);
    if (flag === "--name") opts.names.push(value);
    else opts.partstudio = value;
    i++;
  }
  if (!opts.partstudio) throw new Error(`--partstudio is required\n${USAGE}`);
  if (!isOnshapeElementUrl(opts.partstudio)) {
    throw new Error("--partstudio must be an https://cad.onshape.com/documents/.../e/... URL");
  }
  if (!new URL(opts.partstudio).pathname.includes("/w/")) {
    throw new Error("--partstudio must point at a workspace (/w/): versions are read-only");
  }
  if (opts.names.length === 0) throw new Error(`at least one --name is required\n${USAGE}`);
  return opts;
}

/**
 * True once a feature dialog can be accepted: its title has resolved (a new custom feature's dialog shows "?"
 * while its Feature Studio loads, and clicking OK then does nothing) and it no longer says "Preparing".
 */
export function dialogReady(state) {
  if (!state) return false;
  const title = (state.title ?? "").trim();
  return title !== "" && title !== "?" && !/Preparing/.test(state.text ?? "");
}

/** "Feature from <document> / <version> / <element>" (a Search tools result) -> {document, version, element}, or null. */
export function parseToolSource(text) {
  const m = /^Feature from (.+) \/ ([^/]+?) \/ ([^/]+)$/.exec((text ?? "").trim());
  return m ? { document: m[1], version: m[2], element: m[3] } : null;
}

export const SHOW_CODE_USAGE = "usage: node scripts/onshape_show_code.mjs --partstudio <url> --out <file>";

/** Parse onshape_show_code.mjs flags into {partstudio, out}. Throws Error with a usage hint on bad input. */
export function parseShowCodeArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag !== "--partstudio" && flag !== "--out") throw new Error(`unknown argument ${flag}\n${SHOW_CODE_USAGE}`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value\n${SHOW_CODE_USAGE}`);
    opts[flag.slice(2)] = value;
    i++;
  }
  for (const required of ["partstudio", "out"]) {
    if (!opts[required]) throw new Error(`--${required} is required\n${SHOW_CODE_USAGE}`);
  }
  if (!isOnshapeElementUrl(opts.partstudio)) {
    throw new Error("--partstudio must be an https://cad.onshape.com/documents/.../e/... URL");
  }
  return opts;
}
