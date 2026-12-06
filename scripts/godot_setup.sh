#!/usr/bin/env bash
# Sourced by the export scripts and the games' checks: fetches Godot into
# the CI cache, and the export templates the caller asks for, then leaves
# GODOT pointing at the editor binary.
#
# GODOT_TEMPLATES names the templates wanted, "web", "desktop" or both
# ("web desktop"). Left empty, only the editor is fetched: that's all a
# game's check needs, since it runs the game and exports nothing.

VERSION="4.7.2"
STABLE="${VERSION}.stable"
CACHE="${HOME}/.cache/godot-web"
TEMPLATE_DIR="${HOME}/.local/share/godot/export_templates/${STABLE}"
GODOT="${CACHE}/Godot_v${VERSION}-stable_linux.x86_64"
BASE_URL="https://github.com/godotengine/godot-builds/releases/download/${VERSION}-stable"
WEB_TEMPLATES=(web_nothreads_release.zip web_nothreads_debug.zip version.txt)
DESKTOP_TEMPLATES=(windows_release_x86_64.exe windows_debug_x86_64.exe linux_release.x86_64 linux_debug.x86_64 macos.zip version.txt)
TEMPLATES=()
for kind in ${GODOT_TEMPLATES:-}; do
  case "$kind" in
    web) TEMPLATES+=("${WEB_TEMPLATES[@]}") ;;
    desktop) TEMPLATES+=("${DESKTOP_TEMPLATES[@]}") ;;
    *) echo "godot_setup.sh: no templates called '${kind}' (web, desktop)" >&2; return 1 ;;
  esac
done

mkdir -p "$CACHE" "$TEMPLATE_DIR"
# Keep Godot from scanning exported files if it is ever pointed at the repo root.
mkdir -p "${ROOT}/build"
touch "${ROOT}/build/.gdignore"

if [[ ! -x "$GODOT" ]]; then
  curl -fsSL -o "${CACHE}/godot.zip" "${BASE_URL}/Godot_v${VERSION}-stable_linux.x86_64.zip"
  unzip -o "${CACHE}/godot.zip" -d "$CACHE"
  chmod +x "$GODOT"
  rm -f "${CACHE}/godot.zip"
fi

wanted=0
for name in "${TEMPLATES[@]}"; do
  [[ -f "${TEMPLATE_DIR}/${name}" ]] || wanted=1
done
if (( wanted )); then
  # The archive is a gigabyte, so while it's here take both sets from it:
  # asked for web now, the desktop export a moment later won't fetch it again.
  # Each name once (version.txt is in both sets): unzip fails on a name
  # it's given twice.
  missing=()
  for name in $(printf '%s\n' "${WEB_TEMPLATES[@]}" "${DESKTOP_TEMPLATES[@]}" | sort -u); do
    [[ -f "${TEMPLATE_DIR}/${name}" ]] || missing+=("templates/${name}")
  done
  [[ -f "${CACHE}/templates.tpz" ]] || curl -fsSL -o "${CACHE}/templates.tpz" "${BASE_URL}/Godot_v${VERSION}-stable_export_templates.tpz"
  unzip -o "${CACHE}/templates.tpz" "${missing[@]}" -d "${CACHE}/templates-unpack"
  for path in "${missing[@]}"; do
    mv -f "${CACHE}/templates-unpack/${path}" "$TEMPLATE_DIR/"
  done
  rm -rf "${CACHE}/templates.tpz" "${CACHE}/templates-unpack"
fi
