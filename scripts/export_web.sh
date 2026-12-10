#!/usr/bin/env bash
# Builds the website into build/site, with every game's web export beside
# its page: Dunder Quest (games/dunder-quest/) in build/site/play, and each
# of the others (games/<game>/) in build/site/<game>/play.
#
# The games are exported side by side, as many at once as there are cores
# (EXPORT_JOBS=1 for one at a time): each is its own Godot project, so they
# share nothing but the editor and its export templates.
#
# With EXPORT_CACHE set to a folder (CI sets it, and keeps the folder from
# run to run), a game that hasn't changed isn't exported again: what Godot
# made of it last time is kept there under the game's git tree, so any
# change to anything in games/<game>/ makes a new export. That's sound
# because a game exports to the same bytes every time (scripts/scene_ids.ts),
# and only for a clean checkout, which is why it's off unless asked for.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
GODOT_TEMPLATES="web"
source "${ROOT}/scripts/godot_setup.sh"

# Every game but Dunder Quest (every folder in games/ with a game.json): its
# folder is its place on the site and its flag to site/build.ts.
GAMES=()
for settings in "${ROOT}"/games/*/game.json; do
  game="$(basename "$(dirname "$settings")")"
  [[ "$game" == dunder-quest ]] || GAMES+=("$game")
done

# Godot's export of one game into a folder: from the cache if this very
# tree was exported before, else made now (and kept, in place of the game's
# older one).
godot_export() {
  local game="$1" play="$2" kept=""
  if [[ -n "${EXPORT_CACHE:-}" ]]; then
    kept="${EXPORT_CACHE}/${game}/$(git -C "$ROOT" rev-parse "HEAD:games/${game}")-godot-${VERSION}"
    if [[ -f "${kept}/index.html" ]]; then
      echo "${game} hasn't changed: using the export kept in ${kept}"
      cp -a "${kept}/." "$play/"
      return
    fi
  fi
  "$GODOT" --headless --path "${ROOT}/games/${game}" --import &&
  "$GODOT" --headless --path "${ROOT}/games/${game}" --export-release "Web" "${play}/index.html" || return 1
  if [[ -n "$kept" ]]; then
    rm -rf "${EXPORT_CACHE:?}/${game}" && mkdir -p "${kept}.part" && cp -a "${play}/." "${kept}.part/" && mv "${kept}.part" "$kept"
  fi
}

# Exports one game and makes its play page: its folder in games/, where it
# goes in build/site, and the build.ts flag that tags its page. A game's
# output is kept until it's done and then printed whole, so two games'
# lines never mix.
export_game() {
  local game="$1" play="${ROOT}/build/site/$2" flag="$3" log status=0
  log="$(mktemp)"
  mkdir -p "$play"
  {
    godot_export "$game" "$play" &&
    bun "${ROOT}/site/build.ts" "$flag" "${play}/index.html" &&
    bun "${ROOT}/scripts/fit_pages_limit.ts" "$play"
  } > "$log" 2>&1 || status=$?
  # In CI each game's lines fold away under its name.
  [[ -z "${GITHUB_ACTIONS:-}" ]] || echo "::group::Export ${game}"
  cat "$log"
  [[ -z "${GITHUB_ACTIONS:-}" ]] || echo "::endgroup::"
  rm -f "$log"
  (( status == 0 )) || echo "export failed: ${game}" >&2
  return "$status"
}

rm -rf build/site
mkdir -p build/site
bun "${ROOT}/site/build.ts" "${ROOT}/build/site"

# Dunder Quest goes first and alone: the first Godot to run writes the
# editor's settings, and the rest only read them.
export_game dunder-quest play --play

at_once="${EXPORT_JOBS:-$(nproc)}"
failed="$(mktemp -d)"
for game in "${GAMES[@]}"; do
  # Hold here while as many are running as there are cores.
  while (( $(jobs -rp | wc -l) >= at_once )); do
    wait -n || true
  done
  { export_game "$game" "${game}/play" "--${game}" || touch "${failed}/${game}"; } &
done
wait
if compgen -G "${failed}/*" > /dev/null; then
  echo "failed to export: $(ls "$failed" | tr '\n' ' ')" >&2
  exit 1
fi
rmdir "$failed"
