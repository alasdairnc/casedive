// Where browser runs (playwright.config.js, shots.mjs) find their server and Chromium.
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

/**
 * 5173 in the main checkout. A git worktree gets its own port, the same one every
 * time: Playwright reuses whatever server is already on the port, so sharing 5173
 * would test the other checkout's code. E2E_PORT overrides both.
 */
export function devPort(root = ROOT, env = process.env) {
  if (env.E2E_PORT) {
    const port = Number(env.E2E_PORT);
    if (!Number.isInteger(port) || port < 1024 || port > 65535) {
      throw new Error(`E2E_PORT must be a port from 1024 to 65535, not "${env.E2E_PORT}"`);
    }
    return port;
  }
  // `.git` is a file in a worktree and a folder in the main checkout.
  const isWorktree = statSync(path.join(root, ".git"), { throwIfNoEntry: false })?.isFile();
  if (!isWorktree) return 5173;
  return 5200 + (createHash("sha256").update(root).digest().readUInt16BE(0) % 700);
}

/**
 * Cloud containers come with one Chromium, linked at a fixed name, which can be a
 * different build from the one the pinned Playwright wants. Returns that browser's
 * path when the pinned one is missing. Otherwise undefined, so Playwright uses its
 * own browser, or gives its usual "Executable doesn't exist" error.
 *
 * `pinned` is chromium.executablePath(): <root>/chromium-1255/chrome-linux64/chrome.
 */
export function chromiumFallback(pinned) {
  const buildDir = path.resolve(pinned, "../..");
  const browsers = path.dirname(buildDir);
  // Headless runs use the separate headless shell of the same build.
  const shell = path.basename(buildDir).replace(/^chromium-/, "chromium_headless_shell-");
  if (existsSync(path.join(browsers, shell))) return undefined;
  return ["chromium_headless_shell", "chromium"]
    .map((name) => path.join(browsers, name))
    .find((file) => statSync(file, { throwIfNoEntry: false })?.isFile());
}
