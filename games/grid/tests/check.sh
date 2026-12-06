#!/usr/bin/env bash
# Grid Designs' checks, as CI runs them: every card every room's chips can
# make, laid out by the game's own CSS (tests/replay.gd), then random flex and
# grid rooms (tests/fuzz.gd), both opened in a real Chrome and held to the
# boxes it draws (tests/verify_css.ts); then the bot through the prologue and
# every build, and every screen the game can put up, checked for text that
# breaks out of its panel (tests/layout.tscn). Uses $GODOT if set, else
# fetches Godot the way the export scripts do, and $CHROME if set, else the
# first Chrome or Chromium it finds.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/grid"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# The bot and the layout test run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --path "$GAME" --script res://tests/replay.gd | tee /tmp/grid_replay.log
grep -q "REPLAY result=ok" /tmp/grid_replay.log
bun "${GAME}/tests/verify_css.ts"
"$GODOT" --headless --path "$GAME" --script res://tests/fuzz.gd | tee /tmp/grid_fuzz.log
grep -q "FUZZ result=ok" /tmp/grid_fuzz.log
bun "${GAME}/tests/verify_css.ts" "${GAME}/tests/out/fuzz.json"
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/bot.tscn | tee /tmp/grid_bot.log
grep -q "BOT result=ok" /tmp/grid_bot.log
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/layout.tscn | tee /tmp/grid_layout.log
grep -q "LAYOUT result=ok" /tmp/grid_layout.log
