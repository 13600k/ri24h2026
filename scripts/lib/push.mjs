// Pure helpers for scripts/onshape_push.mjs (argument parsing and result shaping), kept browser-free for tests.
import { isOnshapeSignInHost } from "./browser.mjs";

export const USAGE =
  "usage: node scripts/onshape_push.mjs --file <fs> --url <featureStudioUrl> [--partstudio <url>] [--shots <dir>]";

const FLAGS = new Set(["--file", "--url", "--partstudio", "--shots"]);
const ELEMENT_PATH = /^\/documents\/[0-9a-f]{24}\/([wvm])\/[0-9a-f]{24}\/e\/[0-9a-f]{24}\/?$/;

/** True for https://<*.>onshape.com/documents/<did>/<w|v|m>/<id>/e/<eid> URLs. */
export function isOnshapeElementUrl(url) {
  if (!isOnshapeSignInHost(url)) return false;
  return ELEMENT_PATH.test(new URL(url).pathname);
}

/** The element id (eid) of an Onshape element URL, or null. Query strings and fragments are ignored. */
export function elementIdFromUrl(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const m = ELEMENT_PATH.exec(u.pathname);
  return m ? u.pathname.replace(/\/$/, "").split("/").at(-1) : null;
}

/** Parse CLI flags into {file, url, partstudio?, shots?}. Throws Error with a usage hint on bad input. */
export function parsePushArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (!FLAGS.has(flag)) throw new Error(`unknown argument ${flag}\n${USAGE}`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value\n${USAGE}`);
    opts[flag.slice(2)] = value;
    i++;
  }
  for (const required of ["file", "url"]) {
    if (!opts[required]) throw new Error(`--${required} is required\n${USAGE}`);
  }
  if (!isOnshapeElementUrl(opts.url)) throw new Error(`--url must be an https://cad.onshape.com/documents/.../e/... URL`);
  if (ELEMENT_PATH.exec(new URL(opts.url).pathname)[1] !== "w") {
    throw new Error("--url must point at a workspace (/w/): versions are read-only");
  }
  if (opts.partstudio && !isOnshapeElementUrl(opts.partstudio)) {
    throw new Error(`--partstudio must be an https://cad.onshape.com/documents/.../e/... URL`);
  }
  if (opts.shots && !opts.partstudio) throw new Error("--shots needs --partstudio");
  return opts;
}

/** Matches the feature-list tooltip Onshape gives a feature that failed to regenerate. */
export const FEATURE_ERROR = /did not regenerate properly/;

/**
 * Combine what the browser saw into the script's output.
 * notices: [{element, severity: "error"|"warning"|"info", message, location, stale?}] from the notices pane.
 * features: [{title, error}] from the Part Studio feature list (error = Onshape's error class on the row).
 * partStudioChecked: the Part Studio was opened; regenSettled: it finished regenerating before the timeout.
 * commitError: why the text could not be shown to have been committed, or null.
 */
export function pushResult({ notices = [], features = [], screenshots = [], partStudioChecked = false,
  regenSettled = true, commitError = null }) {
  const errors = [];
  if (commitError) errors.push(`Feature Studio text was not committed: ${commitError}`);
  errors.push(...notices
    .filter((n) => n.severity === "error" && !n.stale)
    .map((n) => `${n.element}${n.location ? " " + n.location : ""}: ${n.message}`));
  if (partStudioChecked && features.length === 0) {
    errors.push("could not read the Part Studio feature list");
  }
  if (partStudioChecked && !regenSettled) {
    errors.push("Part Studio did not finish regenerating before the timeout; its state is unknown");
  }
  for (const f of features) {
    if (FEATURE_ERROR.test(f.title)) errors.push(f.title);
    else if (f.error) errors.push(`${f.title}: marked as an error in the feature list`);
  }
  return { ok: errors.length === 0, errors, screenshots };
}
