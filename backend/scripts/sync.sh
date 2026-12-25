#!/usr/bin/env bash
set -euo pipefail

INTERVAL_SECONDS="${INTERVAL_SECONDS:-30}"
ONCE="${ONCE:-0}"

root="$(cd "$(dirname "$0")" && pwd)"
while [ ! -d "$root/.git" ]; do
  parent="$(dirname "$root")"
  if [ "$parent" = "$root" ]; then
    echo "Not a git repository. Could not find .git." >&2
    exit 1
  fi
  root="$parent"
done
cd "$root"

commit_push() {
  git add -A
  if git diff --cached --quiet; then
    return 1
  fi
  local message
  message="sync: $(date '+%Y-%m-%d %H:%M:%S')"
  git commit -m "$message" >/dev/null
  git pull --rebase --autostash
  git push
  echo "Synced: $message"
}

while true; do
  if commit_push; then
    sleep 5
  fi
  if [ "$ONCE" = "1" ]; then
    exit 0
  fi
  sleep "$INTERVAL_SECONDS"
done