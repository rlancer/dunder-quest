class_name Palette
extends RefCounted

## A container port at three in the morning: the deep blue of a shipping
## container, hi-vis amber, sodium light, rust, the steel of a gantry, and
## the green-black glass of a console that has seen some things.

const INK := Color(0.07, 0.09, 0.14)
const PAPER := Color(0.95, 0.94, 0.88)
const PAPER_DARK := Color(0.83, 0.82, 0.75)
const PAPER_LINE := Color(0.58, 0.6, 0.62)
const NAVY := Color(0.1, 0.22, 0.42)
const NAVY_DARK := Color(0.04, 0.09, 0.2)
const NAVY_LIGHT := Color(0.36, 0.55, 0.82)
const AMBER := Color(0.96, 0.69, 0.13)
const AMBER_LIGHT := Color(1.0, 0.86, 0.45)
const STEEL := Color(0.2, 0.43, 0.52)
const STEEL_LIGHT := Color(0.55, 0.85, 0.9)
const RUST := Color(0.72, 0.3, 0.14)
const RUST_LIGHT := Color(1.0, 0.56, 0.4)
const GREEN := Color(0.16, 0.5, 0.32)
const GREEN_LIGHT := Color(0.48, 0.92, 0.6)
const BLUE := Color(0.14, 0.34, 0.7)
const CREAM := Color(0.98, 0.97, 0.9)
const DIM := Color(0.45, 0.5, 0.58)
## The console: dark glass.
const GLASS := Color(0.03, 0.06, 0.08)
const GLASS_TEXT := Color(0.84, 0.93, 0.9)
const GLASS_DIM := Color(0.42, 0.55, 0.56)
const SIZE := 16

static var _mono: Font
static var _pixel: Font
static var _titles: Font


static func mono() -> Font:
	if _mono == null:
		_mono = load("res://assets/fonts/VT323.ttf") as Font
	return _mono


static func pixel() -> Font:
	if _pixel == null:
		_pixel = load("res://assets/fonts/PixelifySans.ttf") as Font
	return _pixel


## The titles' wide capitals (Audiowide, OFL).
static func titles() -> Font:
	if _titles == null:
		_titles = load("res://assets/fonts/Audiowide.ttf") as Font
	return _titles
