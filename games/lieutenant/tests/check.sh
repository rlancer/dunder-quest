#!/usr/bin/env bash
# Just One More JOIN's checks, as CI runs them: every question's solution
# and every query its page can spell through the in-game SQL engine
# (tests/replay.gd), the same SQL through the real SQLite (tests/verify_sql.ts),
# the bot through the prologue and every case, then every screen the game
# can put up, checked for text that breaks out of its panel
# (tests/layout.tscn). Uses $GODOT if set, else fetches Godot the way the
# export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/lieutenant"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# The bot and the layout test run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --path "$GAME" --script res://tests/replay.gd | tee /tmp/lieutenant_replay.log
grep -q "REPLAY result=ok" /tmp/lieutenant_replay.log
bun "${GAME}/tests/verify_sql.ts"
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/bot.tscn | tee /tmp/lieutenant_bot.log
grep -q "BOT result=ok" /tmp/lieutenant_bot.log
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/layout.tscn | tee /tmp/lieutenant_layout.log
grep -q "LAYOUT result=ok" /tmp/lieutenant_layout.log
