#!/usr/bin/env node
// PreToolUse guard for Bash: blocks commands that destroy work or can't be undone.
// Exit 2 + stderr tells Claude Code to block the tool call.
// It only reads the command's text, so it catches mistakes, not deliberate evasion.
import { readPayload, commandFrom } from './_lib.mjs';

// Join lines wrapped with a backslash, so a wrapped command reads as one line.
const cmd = commandFrom(await readPayload()).replace(/\\\r?\n/g, ' ');

// `git`, any global options (-C dir, -c key=val, --no-pager), then the subcommand
// and the rest of that one command.
const git = (subcommand, rest) =>
  new RegExp(
    `\\bgit(?:\\s+(?:-[cC]\\s+\\S+|--?[\\w-]+(?:=\\S+)?))*\\s+${subcommand}(?=\\s|$)${rest}`,
  );
const ARGS = '[^;&|\\n]*';
const END = `(?=[\\s;&|"')]|$)`;

const dangerous = [
  [/rm\s+-rf/, 'recursive force delete'],
  [git('push', `${ARGS}\\s(?:--force|-[a-zA-Z]*f[a-zA-Z]*${END}|\\+\\S)`), 'force push'],
  [git('reset', `${ARGS}\\s--hard`), 'throws away uncommitted work'],
  [git('clean', `(?!${ARGS}\\s(?:--dry-run|-[a-zA-Z]*n))${ARGS}\\s(?:--force|-[a-zA-Z]*f)`), 'deletes untracked files'],
  [git('checkout', `${ARGS}\\s(?:--${END}|\\.${END}|--force|-f${END})`), 'throws away uncommitted work'],
  [git('switch', `${ARGS}\\s(?:--discard-changes|--force|-f${END})`), 'throws away uncommitted work'],
  // Unstaging (`git restore --staged x`) keeps the edits, so it stays allowed.
  [git('restore', `(?:${ARGS}\\s(?:--worktree|-[a-zA-Z]*W)|(?!${ARGS}\\s(?:--staged|-[a-zA-Z]*S)))`), 'throws away uncommitted work'],
  [git('stash', `\\s+(?:drop|clear)${END}`), 'deletes stashed work'],
  [/chmod\s+777/, 'world-writable permissions'],
  // sh, bash, zsh and so on, by name or path, also behind sudo or env.
  // The \b keeps `|| show` and `| shasum` allowed.
  [
    /\|&?\s*(?:(?:\S*\/)?(?:sudo|env|exec|command|nohup|time)\s+(?:-\S+\s+|\w+=\S*\s+)*){0,3}(?:\S*\/)?(?:ba|z|da|k)?sh\b/,
    'pipes into a shell',
  ],
];

// Merging to main deploys casedive.ca. On my Mac I turn on auto-merge myself, but
// a cloud session runs unattended, so there it opens the PR and I merge it.
if (process.env.CLAUDE_CODE_REMOTE === 'true') {
  dangerous.push(
    [/\bgh\s+pr\s+merge\b/, 'merging deploys the live site; leave the PR open'],
    [/\bgh\s+api\b[^;&|\n]*\/(?:auto[_-])?merges?\b/, 'merging deploys the live site; leave the PR open'],
    // A GraphQL query often spans several lines.
    [/\bgh\s+api\b[\s\S]*(?:mergePullRequest|enablePullRequestAutoMerge)/, 'merging deploys the live site; leave the PR open'],
    [git('push', `${ARGS}[\\s:](?:refs/heads/)?main${END}`), 'main deploys the live site; push a branch'],
  );
}

for (const [re, why] of dangerous) {
  if (re.test(cmd)) {
    console.error(`Blocked (${why}): ${cmd.slice(0, 80)}`);
    process.exit(2);
  }
}
