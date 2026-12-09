#!/usr/bin/env bash
# Prince of Versions' checks, as CI runs them: every room's solution and
# every probe through the in-game Git (tests/replay.gd), the same commands
# against the real git (tests/verify_git.ts), the bot through every room,
# then the Prince mashed about in every room to see he never shifts when he
# shouldn't (tests/jitter.gd). Uses $GODOT if set, else fetches Godot the way
# the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
PRINCE="${ROOT}/games/prince"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# The bot and the jitter test run with --fixed-fps 60: every frame is a
# sixtieth of a second of game time however long it took, so they go as
# fast as the machine can, and the same way every time.
"$GODOT" --headless --path "$PRINCE" --import
"$GODOT" --headless --path "$PRINCE" --script res://tests/replay.gd | tee /tmp/prince_replay.log
grep -q "REPLAY result=ok" /tmp/prince_replay.log
bun "${PRINCE}/tests/verify_git.ts" --require
"$GODOT" --headless --fixed-fps 60 --path "$PRINCE" res://tests/bot.tscn | tee /tmp/prince_bot.log
grep -q "BOT result=ok" /tmp/prince_bot.log
"$GODOT" --headless --fixed-fps 60 --path "$PRINCE" res://tests/jitter.tscn | tee /tmp/prince_jitter.log
grep -q "JITTER result=ok" /tmp/prince_jitter.log
