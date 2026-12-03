class_name LessonCard
extends Control

## A page of the cruise director's handbook: a lesson, put up before the
## scene that needs it and read aloud by Coral, with a manifest handed in
## and a command or two run there and then by the game's own Kubernetes
## (kube/kube.gd, which tests/verify_k8s.ts holds to a real cluster).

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


## The card as Coral reads it aloud: its `say`, or else its text.
static func spoken(c: Dictionary) -> Dictionary:
	return {"who": "coral", "say": str(c.get("say", c.get("text", "")))}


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
	# A striped awning along the top, as over the lido bar.
	var band := Rect2(SHEET.position.x + 1, SHEET.position.y + 1, SHEET.size.x - 4, 18)
	var x := band.position.x
	var i := 0
	while x < band.end.x:
		draw_rect(Rect2(x, band.position.y, minf(12.0, band.end.x - x), band.size.y), Palette.RUST if i % 2 == 0 else Palette.CREAM)
		x += 12.0
		i += 1
	Fit.cover(band)
	Fit.begin(SHEET, "the handbook's page \"%s\"" % card.get("title", ""))
	var mono := Palette.mono()
	var font := Palette.pixel()
	var left := SHEET.position.x + 12
	var wide := SHEET.size.x - 24
	var sign_words := "THE CRUISE DIRECTOR'S HANDBOOK"
	var sign_wide := Fit.width(font, sign_words, 10) + 16.0
	var sign_rect := Rect2(240 - sign_wide / 2.0, band.position.y + 3, sign_wide, 12)
	draw_rect(sign_rect, Palette.NAVY)
	Fit.begin(sign_rect, "the handbook's cover")
	Fit.centred(self, font, 240, band.position.y + 12, sign_words, 10, Palette.AMBER_LIGHT)
	Fit.end()
	Fit.centred(self, Palette.titles(), 240, SHEET.position.y + 45, str(card.get("title", "")), 15, Palette.BLUE)
	var y := SHEET.position.y + 60
	y += Fit.para(self, mono, Vector2(left, y), str(card.get("text", "")), 16, Palette.INK, wide, 12) * 12 - 6
	var lines := console(card)
	var yaml := Judge.demo_yaml(card)
	var note_high := 0.0
	if card.has("note"):
		note_high = Fit.wrap_text(font, str(card.note), 10, wide - 70).size() * 10.0 + 4.0
	var room := SHEET.end.y - 6 - note_high - y
	var bottom := y
	if yaml != "":
		var sheet := _draw_yaml(yaml, left, y, room)
		bottom = sheet.end.y
		if not lines.is_empty():
			bottom = maxf(bottom, _draw_console(lines, sheet.end.x + 4, y, SHEET.end.x - 12 - sheet.end.x - 4, room).end.y)
	elif not lines.is_empty():
		bottom = _draw_console(lines, left, y, wide, room).end.y
	if card.has("note"):
		Fit.para(self, font, Vector2(left, bottom + 12), str(card.note), 10, Palette.DIM, wide - 70, 10)
	Fit.end()
	Ui.prompt(self, "%s: got it" % Controls.go_key())


## The page's YAML, as handed in: as wide as its widest line, and as many
## rows as there's room for. Returns the sheet.
func _draw_yaml(yaml: String, left: float, top: float, room: float) -> Rect2:
	var mono := Palette.mono()
	var lines := yaml.strip_edges(false, true).split("\n")
	var wide := 0.0
	for row: String in lines:
		wide = maxf(wide, Fit.width(mono, row, 16))
	wide = minf(wide + 10, 250)
	# Lines too long for the column carry on under themselves, indented.
	var cols := int((wide - 10) / Fit.width(mono, "M", 16))
	var rows: Array = []
	for row: String in lines:
		var indent := row.length() - row.strip_edges(true, false).length()
		var pieces := Builder.fold(row, cols)
		for j in pieces.size():
			rows.append(pieces[j] if j == 0 else " ".repeat(indent + 4) + pieces[j].strip_edges())
	var shown := mini(rows.size(), int((room - 6) / Ui.ROW))
	var sheet := Rect2(left, top, wide, shown * Ui.ROW + 6)
	draw_rect(sheet, Palette.PAPER_DARK)
	Fit.cover(sheet)
	Fit.begin(sheet, "the page's YAML")
	for i in shown:
		var row := str(rows[i])
		var at := Vector2(sheet.position.x + 5, sheet.position.y + 12 + i * Ui.ROW)
		var colon := row.find(":")
		var lead := row.length() - row.strip_edges(true, false).length()
		if colon > lead:
			var used := Fit.text(self, mono, at, row.left(colon + 1), 16, Palette.BLUE)
			Fit.text(self, mono, at + Vector2(used, 0), row.substr(colon + 1), 16, Palette.INK)
		else:
			Fit.text(self, mono, at, row, 16, Palette.DIM if row == "---" else Palette.INK)
	Fit.end()
	return sheet


## The page's console, a line at a time. Returns its rect.
func _draw_console(lines: Array, left: float, top: float, wide: float, room: float) -> Rect2:
	var mono := Palette.mono()
	var cols := int((wide - 10) / Fit.width(mono, "M", 16))
	var rows: Array = []
	for line: Array in lines:
		for piece: String in Builder.fold(str(line[0]), cols):
			rows.append([piece, Builder.ink(str(line[1]))])
	# The last of it, if it's longer than there's room for.
	var shown := mini(rows.size(), int((room - 7) / Ui.ROW))
	rows = rows.slice(rows.size() - shown)
	var screen := Rect2(left, top, wide, rows.size() * Ui.ROW + 7)
	Ui.glass(self, screen)
	Fit.begin(screen, "the page's console")
	for i in rows.size():
		var glow := 1.0 if Fit.audit else clampf((_clock - 1.0 - i * 0.22) / 0.3, 0.0, 1.0)
		Fit.text(self, mono, Vector2(screen.position.x + 5, screen.position.y + 12 + i * Ui.ROW), str(rows[i][0]), 16, Color(rows[i][1], glow))
	Fit.end()
	return screen
