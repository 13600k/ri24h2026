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
 * featureTitles: the Part Studio feature-list tooltips; partStudioChecked: whether the Part Studio was opened.
 */
export function pushResult({ notices = [], featureTitles = [], screenshots = [], partStudioChecked = false }) {
  const errors = notices
    .filter((n) => n.severity === "error" && !n.stale)
    .map((n) => `${n.element}${n.location ? " " + n.location : ""}: ${n.message}`);
  if (partStudioChecked && featureTitles.length === 0) {
    errors.push("could not read the Part Studio feature list");
  }
  errors.push(...featureTitles.filter((t) => FEATURE_ERROR.test(t)));
  return { ok: errors.length === 0, errors, screenshots };
}
