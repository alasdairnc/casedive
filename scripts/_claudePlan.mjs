// Runs the site's own model calls on the owner's Claude plan, through Claude Code
// (`claude -p`) on this machine. For local testing only: Anthropic doesn't allow an
// app to serve its users this way, so the live site has to use the API key.
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-plan-"));
// Claude Code must use its own sign-in, so it gets no key and nothing else from
// .env.
const childEnv = Object.fromEntries(
  ["HOME", "PATH", "USER", "LOGNAME", "SHELL", "TMPDIR", "LANG", "TERM", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN"]
    .filter((name) => process.env[name])
    .map((name) => [name, process.env[name]]),
);

/** Stops the script unless Claude Code is signed in with a Claude subscription. */
export async function requireClaudePlan() {
  const status = await promisify(execFile)("claude", ["auth", "status", "--json"], { env: childEnv })
    .then(({ stdout }) => JSON.parse(stdout))
    .catch((err) => ({ error: err.code === "ENOENT" ? "Claude Code isn't installed" : "not signed in" }));
  if (!status.loggedIn || status.authMethod !== "claude.ai") {
    console.error(
      `Claude Code isn't signed in with a Claude subscription (${status.error || status.authMethod || "not signed in"}). Run: claude auth login`,
    );
    process.exit(1);
  }
}

/**
 * Answers one Messages API request body and returns a Messages API reply. An error
 * with `planStopped` set (usage limit, signed out) means every later call would
 * fail too.
 */
export async function askClaudePlan(body) {
  const system = body.system.map((b) => b.text).join("\n\n");
  const file = path.join(emptyDir, `${createHash("sha256").update(system).digest("hex").slice(0, 16)}.txt`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, system);
  const child = spawn(
    "claude",
    [
      "-p", "--safe-mode", "--no-session-persistence", "--strict-mcp-config",
      "--tools", "", "--output-format", "json",
      "--model", body.model, "--effort", body.output_config.effort,
      "--system-prompt-file", file,
    ],
    { cwd: emptyDir, env: childEnv, stdio: ["pipe", "pipe", "pipe"] },
  );
  let out = "";
  let err = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.stdin.end(body.messages[0].content);
  const timer = setTimeout(() => child.kill(), 180_000);
  await new Promise((resolve, reject) => child.on("close", resolve).on("error", reject));
  clearTimeout(timer);
  let reply;
  try {
    reply = JSON.parse(out);
  } catch {
    throw new Error(`claude -p: ${(err || out || "no output").slice(0, 200)}`);
  }
  if (reply.is_error) {
    const message = String(reply.result || reply.subtype);
    if (/limit|log ?in|auth/i.test(message)) {
      throw Object.assign(new Error(`Claude Code said: ${message.slice(0, 200)}`), { planStopped: true });
    }
    throw new Error(message.slice(0, 200));
  }
  return { stop_reason: "end_turn", content: [{ type: "text", text: reply.result }], usage: reply.usage };
}
