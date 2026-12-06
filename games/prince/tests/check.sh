#!/usr/bin/env bash
# Prince of Versions' checks, as CI runs them: every room's solution and
# every probe through the in-game Git (tests/replay.gd), the same commands
# against the real git (tests/verify_git.ts), then the bot through every
# room. Uses $GODOT if set, else fetches Godot the way the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
PRINCE="${ROOT}/games/prince"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# The bot and the layout test run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$PRINCE" --import
"$GODOT" --headless --path "$PRINCE" --script res://tests/replay.gd | tee /tmp/prince_replay.log
grep -q "REPLAY result=ok" /tmp/prince_replay.log
bun "${PRINCE}/tests/verify_git.ts" --require
"$GODOT" --headless --fixed-fps 60 --path "$PRINCE" res://tests/bot.tscn | tee /tmp/prince_bot.log
grep -q "BOT result=ok" /tmp/prince_bot.log
