#!/usr/bin/env bash
# The Love Pod's checks, as CI runs them: every clipboard every scene's chips
# can make, through the game's own Kubernetes (tests/replay.gd), then all of
# it again on a real cluster, kind with two workers for the decks
# (tests/verify_k8s.ts; needs Linux and Docker), the bot through the
# prologue and every episode, then every screen the game can put up, checked
# for text that breaks out of its panel (tests/layout.tscn). Uses $GODOT if
# set, else fetches Godot the way the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/pod"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --path "$GAME" --script res://tests/replay.gd | tee /tmp/pod_replay.log
grep -q "REPLAY .*result=ok" /tmp/pod_replay.log
bun "${GAME}/tests/verify_k8s.ts"
"$GODOT" --headless --path "$GAME" res://tests/bot.tscn | tee /tmp/pod_bot.log
grep -q "BOT result=ok" /tmp/pod_bot.log
"$GODOT" --headless --path "$GAME" res://tests/layout.tscn | tee /tmp/pod_layout.log
grep -q "LAYOUT result=ok" /tmp/pod_layout.log
