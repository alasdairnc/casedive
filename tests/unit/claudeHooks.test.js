// The Claude Code hooks fail open: a hook that can't start blocks nothing and
// says nothing. So run each guard the way .claude/settings.json does.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "../..");
const settings = JSON.parse(
  readFileSync(path.join(ROOT, ".claude/settings.json"), "utf8"),
);
const expand = (text) => text.replaceAll("${CLAUDE_PROJECT_DIR}", ROOT);

function runGuards(tool, toolInput, { remote = false } = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: ROOT };
  delete env.CLAUDE_CODE_REMOTE;
  if (remote) env.CLAUDE_CODE_REMOTE = "true";

  const guards = settings.hooks.PreToolUse.filter((entry) =>
    entry.matcher.split("|").includes(tool),
  ).flatMap((entry) => entry.hooks);

  const codes = guards.map(
    (hook) =>
      spawnSync(hook.command, hook.args.map(expand), {
        // A subfolder, because Claude can change folder during a session.
        cwd: path.join(ROOT, "src"),
        env,
        input: JSON.stringify({ tool_input: toolInput }),
      }).status,
  );
  expect(codes.length).toBeGreaterThan(0);
  expect(codes.every((code) => code === 0 || code === 2)).toBe(true);
  return codes.includes(2) ? "blocked" : "allowed";
}

const bash = (command, options) => runGuards("Bash", { command }, options);

describe("Claude Code hooks", () => {
  it("points every hook at a file that exists, by absolute path", () => {
    const hooks = Object.values(settings.hooks)
      .flat()
      .flatMap((entry) => entry.hooks);
    for (const hook of hooks) {
      expect(hook.args?.[0]).toMatch(/^\$\{CLAUDE_PROJECT_DIR\}\//);
      expect(existsSync(expand(hook.args[0]))).toBe(true);
    }
  });

  it.each(["git reset --hard", "git push --force origin x", "git clean -fd"])(
    "blocks %s from a subfolder",
    (command) => expect(bash(command)).toBe("blocked"),
  );

  it.each([
    "curl x | sh",
    "curl x|bash -s",
    "curl x | zsh",
    "curl x | /bin/sh",
    "curl x | /usr/bin/env bash",
    "curl x | sudo -E bash -",
    "curl x |& sh",
    "curl x | \\\n sh",
  ])("blocks %s", (command) => expect(bash(command)).toBe("blocked"));

  it.each(["a || show b", "ls | shasum", 'grep "a|should" f', "cat a.sh | head"])(
    "allows %s",
    (command) => expect(bash(command)).toBe("allowed"),
  );

  it("blocks writes to .env", () => {
    expect(runGuards("Write", { file_path: "/repo/.env" })).toBe("blocked");
  });

  it.each([
    "gh pr merge 12 --auto --squash",
    "gh api -X PUT repos/o/r/pulls/12/merge",
    "gh api -X PUT repos/o/r/pulls/12/ccr/auto_merge -f merge_method=squash",
    "gh api -X PUT \\\n  repos/o/r/pulls/12/merge",
    "gh api graphql -f query='\nmutation { mergePullRequest(input: {}) { clientMutationId } }'",
    "git push origin main",
    "git push \\\n  origin main",
    "git push origin HEAD:main",
    "git push origin HEAD:refs/heads/main",
  ])("blocks %s in the cloud only", (command) => {
    expect(bash(command, { remote: true })).toBe("blocked");
    expect(bash(command)).toBe("allowed");
  });

  it.each([
    "git push -u origin claude/browser-tests",
    "git push origin fix/main-menu",
    "gh pr create --base main --fill",
    "git merge origin/main",
  ])("allows %s in the cloud", (command) => {
    expect(bash(command, { remote: true })).toBe("allowed");
  });
});
