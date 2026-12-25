import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { chromiumFallback, devPort } from "../../scripts/_browserEnv.mjs";

let dir;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "browser-env-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("devPort", () => {
  it("is 5173 in the main checkout and where there is no git", () => {
    expect(devPort(dir, {})).toBe(5173);
    mkdirSync(path.join(dir, ".git"));
    expect(devPort(dir, {})).toBe(5173);
  });

  it("gives a worktree its own port, the same one every time", () => {
    writeFileSync(path.join(dir, ".git"), "gitdir: elsewhere\n");
    const port = devPort(dir, {});
    expect(port).toBeGreaterThanOrEqual(5200);
    expect(port).toBeLessThan(5900);
    expect(devPort(dir, {})).toBe(port);
  });

  it("lets E2E_PORT win and refuses a bad one", () => {
    expect(devPort(dir, { E2E_PORT: "5391" })).toBe(5391);
    expect(() => devPort(dir, { E2E_PORT: "abc" })).toThrow(/E2E_PORT/);
    expect(() => devPort(dir, { E2E_PORT: "80" })).toThrow(/E2E_PORT/);
  });
});

describe("chromiumFallback", () => {
  const pinned = () => path.join(dir, "chromium-1255", "chrome-linux64", "chrome");
  const link = (name) => {
    writeFileSync(path.join(dir, `${name}-build`), "");
    symlinkSync(path.join(dir, `${name}-build`), path.join(dir, name));
  };

  it("leaves Playwright alone when its own headless browser is there", () => {
    mkdirSync(path.join(dir, "chromium_headless_shell-1255"));
    link("chromium_headless_shell");
    expect(chromiumFallback(pinned())).toBeUndefined();
  });

  it("uses the container's browser when the pinned build is missing", () => {
    mkdirSync(path.join(dir, "chromium_headless_shell-1243"));
    link("chromium");
    expect(chromiumFallback(pinned())).toBe(path.join(dir, "chromium"));
    link("chromium_headless_shell");
    expect(chromiumFallback(pinned())).toBe(path.join(dir, "chromium_headless_shell"));
  });

  it("changes nothing when there is no other browser", () => {
    expect(chromiumFallback(pinned())).toBeUndefined();
  });
});
