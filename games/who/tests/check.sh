#!/usr/bin/env bash
# Docker Who's checks, as CI runs them: every line every scene's cards can
# make and every Dockerfile, through the game's own Docker (tests/replay.gd),
# the ones worth asking a real Docker about, run by a real Docker daemon
# (tests/verify_docker.ts; needs Docker on Linux), the bot through the
# prologue and every episode, then every screen the game can put up, checked
# for text that breaks out of its panel (tests/layout.tscn). Uses $GODOT if
# set, else fetches Godot the way the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/who"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# The bot and the layout test run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --path "$GAME" --script res://tests/replay.gd | tee /tmp/who_replay.log
grep -q "REPLAY .*result=ok" /tmp/who_replay.log
bun "${GAME}/tests/verify_docker.ts"
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/bot.tscn | tee /tmp/who_bot.log
grep -q "BOT result=ok" /tmp/who_bot.log
"$GODOT" --headless --fixed-fps 60 --path "$GAME" res://tests/layout.tscn | tee /tmp/who_layout.log
grep -q "LAYOUT result=ok" /tmp/who_layout.log
