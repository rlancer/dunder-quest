#!/usr/bin/env bash
# Flatmates.js's checks, as CI runs them: every lesson card's snippet, run
# under Node, prints what the card says (tests/verify_lessons.mjs), every
# scene loads (tests/smoke.tscn), the bot plays all six stages, wrong
# answers first (tests/bot.tscn), and the scripts the bot solved them with,
# which it leaves in tests/out/, parse as JavaScript (tests/check_sources.mjs). Uses $GODOT if set, else fetches Godot the way
# the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/flatmates"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

node "${GAME}/tests/verify_lessons.mjs"

# The smoke test and the bot run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/smoke.tscn
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/bot.tscn | tee /tmp/flatmates_bot.log
grep -q "BOT result=ok" /tmp/flatmates_bot.log
node "${GAME}/tests/check_sources.mjs"
