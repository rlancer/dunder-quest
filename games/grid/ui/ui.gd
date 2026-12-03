class_name Ui
extends RefCounted

## The pieces every screen is drawn from: concrete panels, drawing-office
## paper, chips coloured by what they set, a blueprint board, stars, ticks.

const PORTRAITS := "res://assets/sprites/%s.png"
## A row of code or of a list.
const ROW := 12.0


static var _portraits: Dictionary = {}


static func portrait(who: String) -> Texture2D:
	if not _portraits.has(who):
		var path := PORTRAITS % who
		_portraits[who] = load(path) as Texture2D if ResourceLoader.exists(path) else null
	return _portraits[who]


## A panel of site-office concrete.
static func panel(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.SLATE_DARK)
	canvas.draw_rect(rect.grow(-1), Palette.SLATE)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.position.y + 1, rect.size.x - 2, 1), Palette.SLATE_LIGHT)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 3, rect.size.x - 2, 2), Color(Palette.SLATE_DARK, 0.6))
	Fit.cover(rect)


## A sheet of paper: the stylesheet, one of Hugh's cards.
static func paper(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.PAPER_LINE)
	canvas.draw_rect(rect.grow(-1), Palette.PAPER)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 3, rect.size.x - 2, 2), Palette.PAPER_DARK)
	canvas.draw_rect(Rect2(rect.end.x - 3, rect.position.y + 1, 2, rect.size.y - 2), Palette.PAPER_DARK)
	Fit.cover(rect)


## Two bulldog clips along the top of a sheet.
static func clips(canvas: CanvasItem, rect: Rect2) -> void:
	for x: float in [rect.position.x + 24.0, rect.end.x - 32.0]:
		canvas.draw_rect(Rect2(x, rect.position.y - 2, 10, 5), Palette.SLATE_DARK)
		canvas.draw_rect(Rect2(x + 1, rect.position.y - 1, 8, 2), Palette.CONCRETE)


## The drawing board: blueprint blue.
static func board(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.BLUE_DARK)
	canvas.draw_rect(rect.grow(-1), Palette.BLUE)
	Fit.cover(rect)


## A chip: a little white card with a stripe the colour of what it sets
## (the room's display, its flex rules, its grid, or one piece of furniture)
## and its declaration on it.
static func chip(canvas: CanvasItem, rect: Rect2, text: String, lit: bool, used: bool = false) -> void:
	var face := Palette.PAPER_DARK if used else Palette.CREAM
	canvas.draw_rect(rect, Palette.ORANGE_LIGHT if lit else Palette.SLATE_DARK)
	canvas.draw_rect(rect.grow(-1), face.lightened(0.25) if lit and not used else face)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.position.y + 1, 3, rect.size.y - 2), kind_color(text))
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 2, rect.size.x - 2, 1), face.darkened(0.15))
	var wide := Fit.width(Palette.mono(), text, 16)
	var at := Vector2(roundf(rect.position.x + 3 + (rect.size.x - 3 - wide) / 2.0), rect.position.y + rect.size.y - 5.0)
	Fit.text(canvas, Palette.mono(), at, text, 16, Palette.PAPER_LINE if used else Palette.INK)


static func chip_width(text: String) -> float:
	return maxf(20.0, Fit.width(Palette.mono(), text, 16) + 12.0)


## The colour of what a chip sets.
static func kind_color(text: String) -> Color:
	var c := Css.chip(text)
	if str(c.sel) != "":
		return Palette.piece(str(c.sel))
	var prop := str(c.prop)
	if prop == "display":
		return Palette.RED
	if prop.begins_with("grid"):
		return Palette.BLUE
	if prop == "gap":
		return Palette.OAK
	return Palette.GREEN


static func star(canvas: CanvasItem, centre: Vector2, radius: float, color: Color) -> void:
	var points := PackedVector2Array()
	for i in 10:
		var r := radius if i % 2 == 0 else radius * 0.45
		var a := -PI / 2.0 + i * PI / 5.0
		points.append(centre + Vector2(cos(a), sin(a)) * r)
	canvas.draw_colored_polygon(points, color)


static func tick(canvas: CanvasItem, at: Vector2, color: Color) -> void:
	canvas.draw_line(at + Vector2(0, 4), at + Vector2(3, 7), color, 2.0)
	canvas.draw_line(at + Vector2(3, 7), at + Vector2(9, 0), color, 2.0)


## A small label on a coloured tab.
static func tab(canvas: CanvasItem, rect: Rect2, words: String, fill: Color, ink: Color) -> void:
	canvas.draw_rect(rect, fill)
	Fit.centred(canvas, Palette.pixel(), rect.position.x + rect.size.x / 2.0, rect.end.y - 3.0, words, 10, ink)


## A panel's name on a strip along its top.
static func head(canvas: CanvasItem, rect: Rect2, words: String, fill: Color, right: String = "") -> void:
	var strip := Rect2(rect.position.x + 1, rect.position.y + 1, rect.size.x - 2, 12)
	canvas.draw_rect(strip, fill)
	Fit.text(canvas, Palette.pixel(), Vector2(strip.position.x + 4, strip.end.y - 3), words, 10, Palette.CREAM)
	if right != "":
		Fit.text(canvas, Palette.pixel(), Vector2(strip.end.x - 4 - Fit.width(Palette.pixel(), right, 10), strip.end.y - 3), right, 10, Palette.CREAM)


## The line along the foot of a screen that says what to press.
static func prompt(canvas: CanvasItem, words: String) -> void:
	var font := Palette.pixel()
	var wide := Fit.width(font, words, 10)
	var rect := Rect2(472.0 - wide - 8.0, 257.0, wide + 8.0, 12.0)
	canvas.draw_rect(rect, Color(Palette.SLATE_DARK, 0.9))
	Fit.cover(rect)
	Fit.text(canvas, font, Vector2(rect.position.x + 4.0, 266.0), words, 10, Palette.ORANGE_LIGHT)
