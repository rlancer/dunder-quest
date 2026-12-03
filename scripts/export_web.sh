#!/usr/bin/env bash
# Builds the website into build/site, with Dunder Quest (games/dunder-quest/) in build/site/play
# Flatmates.js (games/flatmates/) in build/site/flatmates/play,
# beside its page in build/site/flatmates, and Curb Your Oxidation
# (games/curb/) in build/site/curb/play, Prince of Versions
# (games/prince/) in build/site/prince/play, Just One More JOIN
# (games/lieutenant/) in build/site/lieutenant/play, The Good, the Bad
# and the Greedy (games/greedy/) in build/site/greedy/play, Yes, Shell!
# (games/shell/) in build/site/shell/play, A Game About Nothing
# (games/nothing/) in build/site/nothing/play, Docker Who (games/who/) in
# build/site/who/play, Grid Designs (games/grid/) in build/site/grid/play,
# and The Love Pod (games/pod/) in build/site/pod/play.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
QUEST="${ROOT}/games/dunder-quest"
FLATMATES="${ROOT}/games/flatmates"
CURB="${ROOT}/games/curb"
PRINCE="${ROOT}/games/prince"
LIEUTENANT="${ROOT}/games/lieutenant"
GREEDY="${ROOT}/games/greedy"
SHELL_GAME="${ROOT}/games/shell"
NOTHING="${ROOT}/games/nothing"
WHO="${ROOT}/games/who"
GRID="${ROOT}/games/grid"
POD="${ROOT}/games/pod"
source "${ROOT}/scripts/godot_setup.sh"

rm -rf build/site
mkdir -p build/site/play
bun "${ROOT}/site/build.ts" "${ROOT}/build/site"
"$GODOT" --headless --path "$QUEST" --export-release "Web" "${ROOT}/build/site/play/index.html"
bun "${ROOT}/site/build.ts" --play "${ROOT}/build/site/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/play"

mkdir -p build/site/flatmates/play
"$GODOT" --headless --path "$FLATMATES" --import
"$GODOT" --headless --path "$FLATMATES" --export-release "Web" "${ROOT}/build/site/flatmates/play/index.html"
bun "${ROOT}/site/build.ts" --flatmates "${ROOT}/build/site/flatmates/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/flatmates/play"

mkdir -p build/site/curb/play
"$GODOT" --headless --path "$CURB" --import
"$GODOT" --headless --path "$CURB" --export-release "Web" "${ROOT}/build/site/curb/play/index.html"
bun "${ROOT}/site/build.ts" --curb "${ROOT}/build/site/curb/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/curb/play"

mkdir -p build/site/prince/play
"$GODOT" --headless --path "$PRINCE" --import
"$GODOT" --headless --path "$PRINCE" --export-release "Web" "${ROOT}/build/site/prince/play/index.html"
bun "${ROOT}/site/build.ts" --prince "${ROOT}/build/site/prince/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/prince/play"

mkdir -p build/site/lieutenant/play
"$GODOT" --headless --path "$LIEUTENANT" --import
"$GODOT" --headless --path "$LIEUTENANT" --export-release "Web" "${ROOT}/build/site/lieutenant/play/index.html"
bun "${ROOT}/site/build.ts" --lieutenant "${ROOT}/build/site/lieutenant/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/lieutenant/play"

mkdir -p build/site/greedy/play
"$GODOT" --headless --path "$GREEDY" --import
"$GODOT" --headless --path "$GREEDY" --export-release "Web" "${ROOT}/build/site/greedy/play/index.html"
bun "${ROOT}/site/build.ts" --greedy "${ROOT}/build/site/greedy/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/greedy/play"

mkdir -p build/site/shell/play
"$GODOT" --headless --path "$SHELL_GAME" --import
"$GODOT" --headless --path "$SHELL_GAME" --export-release "Web" "${ROOT}/build/site/shell/play/index.html"
bun "${ROOT}/site/build.ts" --shell "${ROOT}/build/site/shell/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/shell/play"

mkdir -p build/site/nothing/play
"$GODOT" --headless --path "$NOTHING" --import
"$GODOT" --headless --path "$NOTHING" --export-release "Web" "${ROOT}/build/site/nothing/play/index.html"
bun "${ROOT}/site/build.ts" --nothing "${ROOT}/build/site/nothing/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/nothing/play"

mkdir -p build/site/who/play
"$GODOT" --headless --path "$WHO" --import
"$GODOT" --headless --path "$WHO" --export-release "Web" "${ROOT}/build/site/who/play/index.html"
bun "${ROOT}/site/build.ts" --who "${ROOT}/build/site/who/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/who/play"

mkdir -p build/site/grid/play
"$GODOT" --headless --path "$GRID" --import
"$GODOT" --headless --path "$GRID" --export-release "Web" "${ROOT}/build/site/grid/play/index.html"
bun "${ROOT}/site/build.ts" --grid "${ROOT}/build/site/grid/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/grid/play"
mkdir -p build/site/pod/play
"$GODOT" --headless --path "$POD" --import
"$GODOT" --headless --path "$POD" --export-release "Web" "${ROOT}/build/site/pod/play/index.html"
bun "${ROOT}/site/build.ts" --pod "${ROOT}/build/site/pod/play/index.html"
bun "${ROOT}/scripts/fit_pages_limit.ts" "${ROOT}/build/site/pod/play"
