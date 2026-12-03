class_name LessonCard
extends Control

## A page of the Crate's manual: a lesson, put up before the scene that
## needs it and read aloud by the Docker, with a command or two run there
## and then by the game's own Docker (dock/docker.gd, which
## tests/verify_docker.ts holds to a real one), or a Dockerfile, built.

signal closed

const SHEET := Rect2(12, 4, 456, 262)

var card: Dictionary = {}
var active: bool = false
## The bot sets this: the card closes by itself after so many frames.
var auto_frames: int = 0

var _clock: float = 0.0
var _frames: int = 0


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false


## The card as the Docker reads it aloud: its `say`, or else its text.
static func spoken(c: Dictionary) -> Dictionary:
	return {"who": "docker", "say": str(c.get("say", c.get("text", "")))}


## What the card's console shows: [text, kind] for each line (Judge.demo).
static func console(c: Dictionary) -> Array:
	return Judge.demo(c)


## Shows the card, and comes back when the player has read it.
func show_card(c: Dictionary) -> void:
	card = c
	_clock = 0.0
	_frames = 0
	active = true
	visible = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	Sfx.play(self, "page")
	Voice.say(spoken(c))
	queue_redraw()
	await closed
	active = false
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func press() -> void:
	# A card can't be dismissed by the same press that opened it.
	if active and (_clock > 0.25 or auto_frames > 0):
		Voice.hush()
		closed.emit()


func _process(delta: float) -> void:
	if not active:
		return
	_clock += delta
	_frames += 1
	if auto_frames > 0 and _frames >= auto_frames:
		press()
	queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		accept_event()
		press()


func _unhandled_input(event: InputEvent) -> void:
	if active and is_visible_in_tree() and event.is_action_pressed(&"confirm"):
		get_viewport().set_input_as_handled()
		press()


## How far into the card's animation it's drawn: the test sets this to look
## at it finished.
func settle() -> void:
	_clock = 60.0


func _draw() -> void:
	if card.is_empty():
		return
	Fit.frame(self)
	draw_rect(Rect2(0, 0, 480, 270), Color(0.02, 0.03, 0.06, 0.62))
	Ui.paper(self, SHEET)
	# A shipping container's corrugated side along the top.
	var band := Rect2(SHEET.position.x + 1, SHEET.position.y + 1, SHEET.size.x - 4, 18)
	draw_rect(band, Palette.NAVY)
	var x := band.position.x + 3.0
	while x < band.end.x - 2.0:
		draw_rect(Rect2(x, band.position.y + 2, 2, band.size.y - 4), Palette.NAVY_DARK)
		draw_rect(Rect2(x + 2, band.position.y + 2, 1, band.size.y - 4), Palette.NAVY_LIGHT.darkened(0.3))
		x += 8.0
	Fit.cover(band)
	Fit.begin(SHEET, "the manual's page \"%s\"" % card.get("title", ""))
	var mono := Palette.mono()
	var font := Palette.pixel()
	var left := SHEET.position.x + 12
	var wide := SHEET.size.x - 24
	var sign_wide := Fit.width(font, "THE CRATE: OWNER'S MANUAL", 10) + 16.0
	var sign_rect := Rect2(240 - sign_wide / 2.0, band.position.y + 3, sign_wide, 12)
	draw_rect(sign_rect, Palette.NAVY_DARK)
	Fit.begin(sign_rect, "the manual's cover")
	Fit.centred(self, font, 240, band.position.y + 12, "THE CRATE: OWNER'S MANUAL", 10, Palette.AMBER_LIGHT)
	Fit.end()
	Fit.centred(self, Palette.titles(), 240, SHEET.position.y + 38, str(card.get("title", "")), 15, Palette.BLUE)
	var y := SHEET.position.y + 54
	y += Fit.para(self, mono, Vector2(left, y), str(card.get("text", "")), 16, Palette.INK, wide, 12) * 12 - 6
	if card.has("build"):
		y = _draw_file(left, y, wide) + 3
	var lines := console(card)
	if not lines.is_empty():
		y = _draw_console(lines, left, y, wide) + 9
	if card.has("note"):
		Fit.para(self, font, Vector2(left, y), str(card.note), 10, Palette.DIM, wide - 70, 10)
	Fit.end()
	Ui.prompt(self, "%s: got it" % Controls.go_key())


## The card's Dockerfile, and the files beside it. Returns where it ends.
func _draw_file(left: float, top: float, wide: float) -> float:
	var plan: Dictionary = card.build
	var file: Array = plan.get("file", [])
	var context: Dictionary = plan.get("context", {})
	var sheet := Rect2(left, top, wide, file.size() * Ui.ROW + 6)
	draw_rect(sheet, Palette.PAPER_DARK)
	Fit.cover(sheet)
	Fit.begin(sheet, "the page's Dockerfile")
	var mono := Palette.mono()
	for i in file.size():
		var text := str(file[i])
		var word := text.get_slice(" ", 0)
		var at := Vector2(sheet.position.x + 5, sheet.position.y + 12 + i * Ui.ROW)
		var used := Fit.text(self, mono, at, word, 16, Palette.GREEN)
		Fit.text(self, mono, at + Vector2(used, 0), text.substr(word.length()), 16, Palette.INK)
	var font := Palette.pixel()
	var words := PackedStringArray(["Dockerfile"])
	for name: String in context:
		words.append("beside it, %s: %s" % [name, " / ".join(PackedStringArray(context[name]))])
	for i in words.size():
		Fit.text(self, font, Vector2(sheet.end.x - 5 - Fit.width(font, words[i], 10), sheet.position.y + 10 + i * 10.0), words[i], 10, Palette.RUST if i == 0 else Palette.BLUE)
	Fit.end()
	return sheet.end.y


## The card's console, a line at a time. Returns where it ends.
func _draw_console(lines: Array, left: float, top: float, wide: float) -> float:
	var mono := Palette.mono()
	var cols := int((wide - 10) / Fit.width(mono, "M", 16))
	var rows: Array = []
	for line: Array in lines:
		for piece: String in Builder.fold(str(line[0]), cols):
			rows.append([piece, Builder.ink(str(line[1]))])
	var screen := Rect2(left, top, wide, rows.size() * Ui.ROW + 7)
	Ui.glass(self, screen)
	Fit.begin(screen, "the page's console")
	for i in rows.size():
		var glow := 1.0 if Fit.audit else clampf((_clock - 1.0 - i * 0.22) / 0.3, 0.0, 1.0)
		Fit.text(self, mono, Vector2(screen.position.x + 5, screen.position.y + 12 + i * Ui.ROW), str(rows[i][0]), 16, Color(rows[i][1], glow))
	Fit.end()
	return screen.end.y
