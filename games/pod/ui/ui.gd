class_name Ui
extends RefCounted

## The pieces every screen is drawn from: ocean-blue panels, the
## clipboard's paper, chips coloured by what they are, the console's glass,
## stars, and the portholes that stand for pods.

const PORTRAITS := "res://assets/sprites/%s.png"
## A row of code or of a list.
const ROW := 12.0


static var _portraits: Dictionary = {}


static func portrait(who: String) -> Texture2D:
	if not _portraits.has(who):
		var path := PORTRAITS % who
		_portraits[who] = load(path) as Texture2D if ResourceLoader.exists(path) else null
	return _portraits[who]


## A panel of ocean blue.
static func panel(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.NAVY_DARK)
	canvas.draw_rect(rect.grow(-1), Palette.NAVY)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.position.y + 1, rect.size.x - 2, 1), Palette.NAVY_LIGHT)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 3, rect.size.x - 2, 2), Color(Palette.NAVY_DARK, 0.6))
	Fit.cover(rect)


## A sheet of paper: the clipboard, a page of the cruise director's handbook.
static func paper(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.PAPER_LINE)
	canvas.draw_rect(rect.grow(-1), Palette.PAPER)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 3, rect.size.x - 2, 2), Palette.PAPER_DARK)
	canvas.draw_rect(Rect2(rect.end.x - 3, rect.position.y + 1, 2, rect.size.y - 2), Palette.PAPER_DARK)
	Fit.cover(rect)


## Two brass brads down the left of a sheet.
static func brads(canvas: CanvasItem, rect: Rect2) -> void:
	for y: float in [rect.position.y + 24.0, rect.end.y - 24.0]:
		canvas.draw_rect(Rect2(rect.position.x + 3, y - 2, 4, 4), Palette.AMBER)
		canvas.draw_rect(Rect2(rect.position.x + 3, y - 2, 4, 1), Palette.AMBER_LIGHT)


## The console's dark glass.
static func glass(canvas: CanvasItem, rect: Rect2) -> void:
	canvas.draw_rect(rect, Palette.NAVY_DARK)
	canvas.draw_rect(rect.grow(-1), Palette.GLASS)
	Fit.cover(rect)


## A chip: a little white card with a stripe the colour of what it is and
## its words on it.
static func chip(canvas: CanvasItem, rect: Rect2, card: String, lit: bool, used: bool = false) -> void:
	var face := Palette.PAPER_DARK if used else Palette.CREAM
	canvas.draw_rect(rect, Palette.AMBER_LIGHT if lit else Palette.NAVY_DARK)
	canvas.draw_rect(rect.grow(-1), face.lightened(0.25) if lit and not used else face)
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.position.y + 1, 3, rect.size.y - 2), kind_color(card_kind(card), false))
	canvas.draw_rect(Rect2(rect.position.x + 1, rect.end.y - 2, rect.size.x - 2, 1), face.darkened(0.15))
	var wide := Fit.width(Palette.mono(), card, 16)
	var at := Vector2(roundf(rect.position.x + 3 + (rect.size.x - 3 - wide) / 2.0), rect.position.y + rect.size.y - 5.0)
	Fit.text(canvas, Palette.mono(), at, card, 16, Palette.PAPER_LINE if used else Palette.INK)


static func chip_width(card: String) -> float:
	return maxf(20.0, Fit.width(Palette.mono(), card, 16) + 12.0)


## What a chip is: the kind of thing it is (kind), what it's called and
## how it's found (name, labels, selectors), how many (replicas), what runs
## and how (the container's fields), or what's kept (data, ports).
static func card_kind(card: String) -> String:
	match str(Kube.chip(card)[0]):
		"kind":
			return "kind"
		"name", "labels", "matchLabels", "selector", "annotations":
			return "label"
		"replicas":
			return "count"
		"image", "configMapRef", "secretRef", "tcpSocket", "requests", "nodeSelector":
			return "container"
	return "data"


## The colour of a kind of chip.
static func kind_color(kind: String, dark: bool) -> Color:
	match kind:
		"kind":
			return Palette.NAVY_LIGHT if dark else Palette.BLUE
		"label":
			return Palette.STEEL_LIGHT if dark else Palette.STEEL
		"count":
			return Palette.AMBER_LIGHT if dark else Palette.AMBER
		"container":
			return Palette.RUST_LIGHT if dark else Palette.RUST
		"data":
			return Palette.GREEN_LIGHT if dark else Palette.GREEN
	return Palette.GLASS_TEXT if dark else Palette.INK


## A pod on the ship: a porthole, lit green if it's running and ready, amber
## if it's running and not ready, coral with a cross if it can't start,
## and an empty ring while it waits for a deck.
static func pod(canvas: CanvasItem, centre: Vector2, status: String, ready: bool, lit: bool = false) -> void:
	canvas.draw_circle(centre, 3.6, Palette.BRASS if not lit else Palette.CREAM)
	var fill := Palette.NAVY_DARK
	match status:
		"Running":
			fill = Palette.GREEN_LIGHT if ready else Palette.AMBER
		"Pending":
			fill = Palette.NAVY_DARK
		_:
			fill = Palette.RUST
	canvas.draw_circle(centre, 2.4, fill)
	if status != "Running" and status != "Pending":
		canvas.draw_line(centre + Vector2(-1.5, -1.5), centre + Vector2(1.5, 1.5), Palette.CREAM, 1.0)
		canvas.draw_line(centre + Vector2(1.5, -1.5), centre + Vector2(-1.5, 1.5), Palette.CREAM, 1.0)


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


static func cross(canvas: CanvasItem, at: Vector2, color: Color) -> void:
	canvas.draw_line(at + Vector2(1, 0), at + Vector2(8, 7), color, 2.0)
	canvas.draw_line(at + Vector2(8, 0), at + Vector2(1, 7), color, 2.0)


## A small label on a coloured tab.
static func tab(canvas: CanvasItem, rect: Rect2, words: String, fill: Color, ink: Color) -> void:
	canvas.draw_rect(rect, fill)
	var font := Palette.pixel()
	Fit.centred(canvas, font, rect.position.x + rect.size.x / 2.0, rect.end.y - 3.0, words, 10, ink)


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
	canvas.draw_rect(rect, Color(Palette.NAVY_DARK, 0.88))
	Fit.cover(rect)
	Fit.text(canvas, font, Vector2(rect.position.x + 4.0, 266.0), words, 10, Palette.AMBER_LIGHT)
