#!/usr/bin/env bash
# Stop hook. Exit 2 blocks the session from ending and returns the message to the model.
#
# Two conditions, both from C.1:
#   1. JOURNAL.md changed this session. A session that leaves no journal entry is a session
#      whose reasoning is lost the moment the context resets.
#   2. Any feature marked `verified` has a proof manifest dated today. "Verified" without
#      same-day evidence is the exact failure the proof bundle exists to prevent.
cd "$(dirname "$0")/../.." || exit 0

TODAY="$(date +%Y-%m-%d)"
PROBLEMS=""

# --- 1. journal touched? ---
# Compare against HEAD: any uncommitted or newly-committed-today change counts.
if git rev-parse HEAD >/dev/null 2>&1; then
  JOURNAL_DIRTY="$(git status --porcelain -- steering/JOURNAL.md 2>/dev/null)"
  JOURNAL_TODAY="$(git log --since="$TODAY 00:00" --format=%H -- steering/JOURNAL.md 2>/dev/null | head -1)"
  if [ -z "$JOURNAL_DIRTY" ] && [ -z "$JOURNAL_TODAY" ]; then
    PROBLEMS="${PROBLEMS}  - steering/JOURNAL.md was not touched this session. Append one entry: date | session name | intent | changed | observed | why | next.\n"
  fi
else
  [ -f steering/JOURNAL.md ] || PROBLEMS="${PROBLEMS}  - steering/JOURNAL.md does not exist.\n"
fi

# --- 2. every `verified` feature has a proof manifest from today ---
if [ -d steering/features ]; then
  for f in steering/features/*.md; do
    [ -e "$f" ] || continue
    slug="$(basename "$f" .md)"
    if grep -qE '^Status:[[:space:]]*verified' "$f" 2>/dev/null; then
      manifest="proof/${TODAY}-${slug}/manifest.json"
      if [ ! -f "$manifest" ]; then
        PROBLEMS="${PROBLEMS}  - feature '${slug}' is marked verified but has no proof manifest dated ${TODAY}. Run: pnpm journey ${slug}\n"
      elif ! grep -q '"result": *"PASS"' "$manifest" 2>/dev/null; then
        PROBLEMS="${PROBLEMS}  - feature '${slug}' is marked verified but ${manifest} is not a PASS.\n"
      fi
    fi
  done
fi

if [ -n "$PROBLEMS" ]; then
  {
    echo "The stop-gate refuses to end this session:"
    echo ""
    printf "%b" "$PROBLEMS"
    echo ""
    echo "Fix these, then stop. Do not weaken a journey or edit a manifest to get past this."
  } >&2
  exit 2
fi

exit 0
