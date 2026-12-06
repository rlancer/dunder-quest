#!/usr/bin/env bash
# Flatmates.js's check, as CI runs it: every lesson card's snippet under
# Node, held to what the card says it prints (tests/verify_lessons.mjs).
set -euo pipefail

GAME="$(cd "$(dirname "$0")/.." && pwd)"

node "${GAME}/tests/verify_lessons.mjs"
