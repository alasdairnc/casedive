#!/usr/bin/env bash
# The one command that decides whether work is done. The cloud Stop hook and CI
# both run it. It needs no keys, no running services and no .env file.
#
#   bash scripts/check.sh
#
# Browser tests are not here because they are too slow to run at every stop.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Real keys must never reach the tests, even if the shell has them.
unset ANTHROPIC_API_KEY CANLII_API_KEY FIRECRAWL_API_KEY SENTRY_DSN \
  SUPABASE_URL SUPABASE_SERVICE_KEY \
  UPSTASH_REDIS_REST_URL UPSTASH_REDIS_REST_TOKEN \
  KV_REST_API_URL KV_REST_API_TOKEN \
  VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY VITE_SENTRY_DSN
# Nor the ones in .env files, which Claude isn't allowed to read.
export IGNORE_ENV_FILES=1

# npm writes node_modules/.package-lock.json on every install, so an older copy
# means the lockfile changed since then. A symlink belongs to another checkout
# (worktrees do this), so installing through it would change that one.
if [ -L node_modules ]; then
  echo "node_modules is a symlink, so nothing was installed."
elif [ ! -f node_modules/.package-lock.json ] ||
  [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "== Install"
  npm ci --no-audit --no-fund
fi

# The checks don't depend on each other, so they run at the same time.
checks=(lint build test:coverage test:retrieval-failures)
logs=$(mktemp -d "${TMPDIR:-/tmp}/check.XXXXXX")
trap 'rm -r "$logs"' EXIT

pids=()
for i in "${!checks[@]}"; do
  npm run "${checks[$i]}" > "$logs/$i" 2>&1 &
  pids+=($!)
done

failed=()
for i in "${!checks[@]}"; do
  if wait "${pids[$i]}"; then
    echo "ok    ${checks[$i]}"
  else
    echo "FAIL  ${checks[$i]}"
    failed+=("$i")
  fi
done

if [ "${#failed[@]}" -eq 0 ]; then
  echo "All checks passed."
  exit 0
fi

# Failures go last, so the end of the output says what to fix.
for i in "${failed[@]}"; do
  printf '\n== %s failed\n' "${checks[$i]}"
  tail -n 60 "$logs/$i"
done
exit 1
