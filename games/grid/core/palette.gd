class_name Palette
extends RefCounted

## A self-build on a wet afternoon: blueprint blue and drawing-office
## paper, raw concrete, oiled oak, a site foreman's hi-vis orange, and the
## green of a planning permission granted.

const INK := Color(0.08, 0.1, 0.15)
const PAPER := Color(0.96, 0.95, 0.91)
const PAPER_DARK := Color(0.86, 0.85, 0.8)
const PAPER_LINE := Color(0.64, 0.64, 0.62)
## The drawing office: blueprint blue.
const BLUE := Color(0.11, 0.24, 0.43)
const BLUE_DARK := Color(0.06, 0.12, 0.23)
const BLUE_LIGHT := Color(0.52, 0.7, 0.9)
const BLUE_PALE := Color(0.82, 0.89, 0.96)
## The site: concrete.
const SLATE := Color(0.22, 0.25, 0.3)
const SLATE_DARK := Color(0.12, 0.14, 0.18)
const SLATE_LIGHT := Color(0.45, 0.49, 0.55)
const CONCRETE := Color(0.62, 0.62, 0.6)
const OAK := Color(0.66, 0.44, 0.24)
const OAK_LIGHT := Color(0.86, 0.66, 0.42)
## Hi-vis.
const ORANGE := Color(0.96, 0.5, 0.12)
const ORANGE_LIGHT := Color(1.0, 0.74, 0.4)
const GREEN := Color(0.2, 0.55, 0.32)
const GREEN_LIGHT := Color(0.55, 0.88, 0.6)
const RED := Color(0.72, 0.22, 0.18)
const RED_LIGHT := Color(0.98, 0.5, 0.42)
const CREAM := Color(0.99, 0.97, 0.9)
const DIM := Color(0.47, 0.5, 0.55)
## Pencil, for the client's drawing.
const PENCIL := Color(0.35, 0.36, 0.42)
const SIZE := 16

## The furniture's colours, a class each.
const PIECES := [
	Color(0.82, 0.42, 0.32), Color(0.3, 0.6, 0.58), Color(0.86, 0.68, 0.3), Color(0.5, 0.42, 0.7),
	Color(0.42, 0.64, 0.32), Color(0.78, 0.5, 0.62), Color(0.36, 0.52, 0.78), Color(0.66, 0.48, 0.3),
]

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


## The titles: Josefin Sans (OFL) at its boldest, an architect's capitals.
static func titles() -> Font:
	if _titles == null:
		var bold := FontVariation.new()
		bold.base_font = load("res://assets/fonts/JosefinSans.ttf") as Font
		bold.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): 700}
		_titles = bold
	return _titles


## A class of furniture's colour: the same class is always the same colour.
static func piece(name: String) -> Color:
	var total := 0
	for i in name.length():
		total += name.unicode_at(i) * (i + 3)
	return PIECES[total % PIECES.size()]
