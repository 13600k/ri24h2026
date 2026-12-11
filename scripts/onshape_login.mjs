// Sign the dedicated Chrome window into Onshape (run scripts/onshape-browser.sh first).
// Credentials: ONSHAPE_EMAIL / ONSHAPE_PASSWORD from the repo's gitignored .env.
// They are typed only into an https *.onshape.com page and never printed.
// Prints one JSON status line:
//   already-signed-in | signed-in (exit 0) | needs-credentials (exit 3) | needs-human (exit 4)
import { connect, loadDotEnv, isOnshapeSignInHost } from "./lib/browser.mjs";

const SIGNIN = "https://cad.onshape.com/signin";
const SIGNED_IN = /^https:\/\/cad\.onshape\.com\/documents/;

const env = loadDotEnv();
const secrets = [env.ONSHAPE_EMAIL, env.ONSHAPE_PASSWORD].filter((v) => v && v.length > 0);
const redact = (s) => secrets.reduce((acc, v) => acc.split(v).join("<redacted>"), String(s));

function finish(status, code, extra = {}) {
  console.log(redact(JSON.stringify({ status, ...extra })));
  process.exitCode = code;
}

async function signedIn(page, timeout) {
  try {
    await page.waitForURL(SIGNED_IN, { timeout });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const { browser, context } = await connect();
  try {
    const page = context.pages().find((p) => p.url().includes("onshape.com")) ?? (await context.newPage());
    await page.bringToFront();
    await page.goto(SIGNIN, { waitUntil: "domcontentloaded" });
    if (await signedIn(page, 8000)) return finish("already-signed-in", 0);

    if (!env.ONSHAPE_EMAIL || !env.ONSHAPE_PASSWORD) {
      return finish("needs-credentials", 3, {
        hint: "Add ONSHAPE_EMAIL and ONSHAPE_PASSWORD to .env, or sign in by hand in the dedicated Chrome window.",
      });
    }
    if (!isOnshapeSignInHost(page.url())) {
      return finish("needs-human", 4, { reason: "unexpected sign-in host " + new URL(page.url()).hostname });
    }

    await page.locator('input[name="username"], input[type="email"]').first().fill(env.ONSHAPE_EMAIL);
    await page.getByRole("button", { name: /continue|next/i }).first().click();

    const password = page.locator('input[type="password"]').first();
    await Promise.race([
      password.waitFor({ state: "visible", timeout: 20000 }),
      page.waitForURL((u) => !isOnshapeSignInHost(u.toString()), { timeout: 20000 }),
    ]).catch(() => {});
    if (!isOnshapeSignInHost(page.url())) {
      return finish("needs-human", 4, { reason: "SSO redirect to " + new URL(page.url()).hostname });
    }
    if (!(await password.isVisible())) {
      return finish("needs-human", 4, { reason: "no password field after email step" });
    }
    await password.fill(env.ONSHAPE_PASSWORD);
    await password.press("Enter");

    if (await signedIn(page, 60000)) return finish("signed-in", 0);
    const otp = await page.locator('input[autocomplete="one-time-code"], input[name*="code" i], input[name*="otp" i]').count();
    const captcha = await page.locator('iframe[src*="captcha"], iframe[title*="challenge" i]').count();
    const reason = otp ? "two-factor code required" : captcha ? "captcha" : "sign-in did not reach documents page";
    return finish("needs-human", 4, { reason, url: page.url().split("?")[0] });
  } finally {
    await browser.close().catch(() => {}); // disconnects only; the Chrome window stays open
  }
}

main().catch((err) => finish("needs-human", 4, { reason: "error: " + redact(err?.message ?? err).split("\n")[0] }));
