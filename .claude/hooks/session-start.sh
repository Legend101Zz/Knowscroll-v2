#!/usr/bin/env bash
# Runs at session start AND after /compact, so the state survives a context reset.
# Everything printed here lands in the session's context before the first turn.
cd "$(dirname "$0")/../.." || exit 0

echo "================ KnowScroll — steering state ================"
echo

if [ -f steering/STATE.md ]; then
  sed -n '/^# STATE/,$p' steering/STATE.md
else
  echo "  steering/STATE.md does not exist yet. Run: pnpm state"
fi

echo
echo "---------------- last 3 journal entries ----------------"
if [ -f steering/JOURNAL.md ]; then
  awk '/^## /{n++} n>0' steering/JOURNAL.md | awk -v RS='\n## ' 'NR>1{print "## " $0}' | tail -n 60
else
  echo "  (no journal yet)"
fi

echo
echo "---------------- last 5 commits ----------------"
git log -5 --oneline 2>/dev/null || echo "  (no commits yet)"

echo
echo "---------------- truth ----------------"
node scripts/truth.mjs 2>&1 | sed 's/^/  /' || true

echo
echo "============================================================"
echo "  Recite this state in your own words before you touch anything."
echo "  If smoke journeys are red, fixing them is the only work."
echo "  steering/DECISIONS.md is binding. CLAUDE.md has the ritual."
echo "============================================================"
exit 0
