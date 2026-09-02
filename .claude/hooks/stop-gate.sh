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

# --- 2. every `verified` feature TOUCHED THIS SESSION has a passing proof from today ---
#
# Only features touched this session. Demanding a today-dated bundle for EVERY verified
# feature is a ratchet: bundles are gitignored, so every session would have to re-run every
# journey it did not touch, and a fresh clone would start fully blocked. At two features that
# is cheap; at thirty it is the whole session. Found by the first child session, which had to
# re-run a journey for a feature it never opened just to be allowed to stop.
#
# Untouched verified features are still audited — by `pnpm proof`, which checks that their
# newest manifest is a PASS and is not older than the feature's last change.
if [ -d steering/features ]; then
  for f in steering/features/*.md; do
    [ -e "$f" ] || continue
    slug="$(basename "$f" .md)"
    grep -qE '^Status:[[:space:]]*verified' "$f" 2>/dev/null || continue

    TOUCHED=""
    if git rev-parse HEAD >/dev/null 2>&1; then
      [ -n "$(git status --porcelain -- "$f" 2>/dev/null)" ] && TOUCHED=1
      [ -n "$(git log --since="$TODAY 00:00" --format=%H -- "$f" 2>/dev/null | head -1)" ] && TOUCHED=1
    else
      TOUCHED=1
    fi
    [ -n "$TOUCHED" ] || continue

    manifest="proof/${TODAY}-${slug}/manifest.json"
    if [ ! -f "$manifest" ]; then
      PROBLEMS="${PROBLEMS}  - feature '${slug}' changed today and is marked verified, but has no proof manifest dated ${TODAY}. Run: pnpm journey ${slug}\n"
    elif ! grep -q '"result": *"PASS"' "$manifest" 2>/dev/null; then
      PROBLEMS="${PROBLEMS}  - feature '${slug}' is marked verified but ${manifest} is not a PASS.\n"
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
