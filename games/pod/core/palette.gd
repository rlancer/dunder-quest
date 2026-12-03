class_name Palette
extends RefCounted

## A cruise ship in its brochure years: deep ocean blue, a sunset orange,
## coral, the aqua of the pool on the lido deck, brass portholes, crisp
## white paper for the clipboard, and the dark glass of the bridge's
## console. (The names are the old ones the screens were drawn with: NAVY
## is the ocean, AMBER the sunset, RUST the coral, STEEL the pool.)

const INK := Color(0.08, 0.1, 0.16)
const PAPER := Color(0.98, 0.96, 0.9)
const PAPER_DARK := Color(0.88, 0.85, 0.77)
const PAPER_LINE := Color(0.62, 0.6, 0.58)
const NAVY := Color(0.07, 0.2, 0.37)
const NAVY_DARK := Color(0.03, 0.08, 0.17)
const NAVY_LIGHT := Color(0.42, 0.64, 0.86)
const AMBER := Color(0.98, 0.6, 0.2)
const AMBER_LIGHT := Color(1.0, 0.84, 0.56)
const STEEL := Color(0.09, 0.5, 0.56)
const STEEL_LIGHT := Color(0.5, 0.9, 0.88)
const RUST := Color(0.85, 0.3, 0.33)
const RUST_LIGHT := Color(1.0, 0.6, 0.58)
const GREEN := Color(0.14, 0.52, 0.38)
const GREEN_LIGHT := Color(0.5, 0.93, 0.66)
const BLUE := Color(0.12, 0.32, 0.62)
const BRASS := Color(0.82, 0.66, 0.3)
const CREAM := Color(0.99, 0.97, 0.92)
const DIM := Color(0.46, 0.5, 0.58)
## The console: dark glass.
const GLASS := Color(0.03, 0.06, 0.09)
const GLASS_TEXT := Color(0.86, 0.94, 0.92)
const GLASS_DIM := Color(0.44, 0.56, 0.6)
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


## The titles' brochure script (Pacifico, OFL). Only for big words: at small
## sizes it's the pixel font.
static func titles() -> Font:
	if _titles == null:
		_titles = load("res://assets/fonts/Pacifico.ttf") as Font
	return _titles
