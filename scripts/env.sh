#!/usr/bin/env bash
# KnowScroll — secrets from the macOS Keychain into this process's environment.
#
#   source scripts/env.sh          # export keys into the current shell
#   scripts/env.sh --check         # report which keys are present, print no values
#
# Keys are NEVER written to a file. There is no .env in this repo and no code path
# that creates one. If you need a key in a subprocess, source this first.
#
# Add a key:   security add-generic-password -s <service> -a "$USER" -w '<secret>'
# Read a key:  security find-generic-password -s <service> -w

set -uo pipefail

_ks_keychain() { security find-generic-password -s "$1" -w 2>/dev/null; }

# service-name -> environment variable
_ks_map=(
  "minimax_api_key:MINIMAX_API_KEY"
  "minimax_paygo_api_key:MINIMAX_PAYGO_API_KEY"
  "fal_api_key:FAL_KEY"
  "serpdive_api_key:SERPDIVE_API_KEY"
  "exa_api_key:EXA_API_KEY"
  "firecrawl_api_key:FIRECRAWL_API_KEY"
)

# Required for the product to run at all. Missing ones are reported, not fatal:
# Part K.2 — a missing key stops that provider spike only.
_ks_required=("minimax_api_key" "fal_api_key")

_ks_check_only=0
[ "${1:-}" = "--check" ] && _ks_check_only=1

_ks_missing_required=0

for _pair in "${_ks_map[@]}"; do
  _svc="${_pair%%:*}"
  _var="${_pair##*:}"
  _val="$(_ks_keychain "$_svc")"
  if [ -n "$_val" ]; then
    if [ "$_ks_check_only" -eq 1 ]; then
      printf '  %-24s %-26s present (%d chars)\n' "$_svc" "$_var" "${#_val}"
    else
      export "$_var=$_val"
    fi
  else
    _req=""
    for _r in "${_ks_required[@]}"; do
      [ "$_r" = "$_svc" ] && { _req=" REQUIRED"; _ks_missing_required=1; }
    done
    printf '  %-24s %-26s ABSENT%s\n' "$_svc" "$_var" "$_req" >&2
  fi
done
unset _pair _svc _var _val _req _r

# Paths the whole system agrees on. Media never enters the repo (the repo is public).
export KNOWSCROLL_ROOT="${KNOWSCROLL_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)}"
export KNOWSCROLL_MEDIA_DIR="${KNOWSCROLL_MEDIA_DIR:-/Volumes/Mrigesh SSD/knowscroll-media}"
export KNOWSCROLL_DB_PATH="${KNOWSCROLL_DB_PATH:-$KNOWSCROLL_ROOT/data/knowscroll.sqlite}"

# Provider wires. D-006 / Q10: which MiniMax wire we actually use is recorded in SYSTEM.md
# once the Phase 0.2 spike proves it. The OpenAI-compatible wire is the default because the
# Anthropic wire is reported to advertise a 200K context rather than 1M.
export MINIMAX_BASE_URL="${MINIMAX_BASE_URL:-https://api.minimax.io/v1}"
export MINIMAX_ANTHROPIC_BASE_URL="${MINIMAX_ANTHROPIC_BASE_URL:-https://api.minimax.io/anthropic/v1}"
export FAL_QUEUE_BASE="${FAL_QUEUE_BASE:-https://queue.fal.run}"

if [ "$_ks_check_only" -eq 1 ]; then
  printf '\n  media dir  %s\n' "$KNOWSCROLL_MEDIA_DIR"
  printf '  db path    %s\n' "$KNOWSCROLL_DB_PATH"
  printf '  minimax    %s\n' "$MINIMAX_BASE_URL"
  [ "$_ks_missing_required" -eq 1 ] && printf '\n  A REQUIRED key is missing. See steering/QUESTIONS.md.\n' >&2
fi

unset _ks_check_only _ks_missing_required
