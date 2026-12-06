#!/usr/bin/env bash
# Dunder Quest's checks, as CI runs them: the menus and a stage driven with
# real input through real scene changes (tests/flow_check.tscn), the lesson
# cards (tests/lesson_check.tscn), every stage played to the end
# (tests/trail_check.tscn), and the touch controls (tests/touch_check.tscn).
# Uses $GODOT if set, else fetches Godot the way the export scripts do.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GAME="${ROOT}/games/dunder-quest"
if [[ -z "${GODOT:-}" ]]; then
  source "${ROOT}/scripts/godot_setup.sh"
fi

# They run with --fixed-fps 60: every frame is a sixtieth of a second of
# game time however long it took, so they go as fast as the machine can,
# and the same way every time.
"$GODOT" --headless --path "$GAME" --import
for check in flow lesson trail touch; do
  "$GODOT" --headless --fixed-fps 60 --path "$GAME" "res://tests/${check}_check.tscn" | tee "/tmp/quest_${check}.log"
  grep -q "result=ok" "/tmp/quest_${check}.log"
done
