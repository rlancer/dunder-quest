class_name LessonCard
extends Control

## Hugh's piece to camera: a lesson, put up before the room that needs it,
## read aloud by Hugh, with a little room laid out by the game's own CSS
## (and held to a real browser by tests/verify_css.ts). The room first shows
## as it stands without the rule; then the rule goes on and the furniture
## moves to where it says.

signal closed

const SHEET := Rect2(40, 4, 400, 262)
## When the rule goes on, and how long the furniture takes to move.
const ON := 1.6
const MOVE := 0.5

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


## The card as Hugh reads it aloud: its `say`, or else its text.
static func spoken(c: Dictionary) -> Dictionary:
	return {"who": "hugh", "say": str(c.get("say", c.get("text", "")))}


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


## How far into the card's animation it's drawn: the tests set this to look
## at it finished.
func settle() -> void:
	_clock = 60.0


func _draw() -> void:
	if card.is_empty():
		return
	Fit.frame(self)
	draw_rect(Rect2(0, 0, 480, 270), Color(0.02, 0.03, 0.06, 0.62))
	Ui.paper(self, SHEET)
	Ui.clips(self, SHEET)
	# Along the top: a camera's viewfinder, recording.
	var band := Rect2(SHEET.position.x + 1, SHEET.position.y + 1, SHEET.size.x - 4, 16)
	draw_rect(band, Palette.BLUE_DARK)
	Fit.cover(band)
	Fit.begin(band, "the piece to camera's band")
	if Fit.blink(fmod(_clock, 1.0) < 0.6):
		draw_circle(Vector2(band.position.x + 10, band.get_center().y), 3.0, Palette.RED_LIGHT)
	Fit.text(self, Palette.pixel(), Vector2(band.position.x + 18, band.end.y - 5), "REC", 10, Palette.RED_LIGHT)
	Fit.centred(self, Palette.pixel(), 240, band.end.y - 5, "PIECE TO CAMERA: HUGH LINTEL", 10, Palette.CREAM)
	Fit.end()
	Fit.begin(SHEET, "Hugh's piece \"%s\"" % card.get("title", ""))
	var mono := Palette.mono()
	var left := SHEET.position.x + 14
	var wide := SHEET.size.x - 28
	Fit.centred(self, Palette.titles(), 240, SHEET.position.y + 38, str(card.get("title", "")), 17, Palette.BLUE)
	var y := SHEET.position.y + 54
	y += Fit.para(self, mono, Vector2(left, y), str(card.get("text", "")), 16, Palette.INK, wide, 12) * 12
	if card.has("demo"):
		_draw_demo(left, y, wide)
	Fit.end()
	Ui.prompt(self, "%s: got it" % Controls.go_key())


## The demonstration: its CSS on the left, its room on the right, the
## furniture moving from where it was to where the rule puts it.
func _draw_demo(left: float, top: float, wide: float) -> void:
	var demo: Dictionary = card.demo
	var room: Dictionary = demo.room
	var before := Css.layout(room, demo.items, [])
	var after := Css.layout(room, demo.items, demo.chips)
	var t := 1.0 if Fit.audit else clampf((_clock - ON) / MOVE, 0.0, 1.0)
	var eased := t * t * (3.0 - 2.0 * t)
	var rects: Array = []
	for i in after.size():
		var a: Rect2 = before[i]
		var b: Rect2 = after[i]
		rects.append(Rect2(a.position.lerp(b.position, eased), a.size.lerp(b.size, eased)))
	var height := SHEET.end.y - 10 - top
	var area := Rect2(left + wide - Plan.DEMO.x - 12, top + 2, Plan.DEMO.x + 12, height - 2)
	var code := Rect2(left, top + 2, area.position.x - left - 6, height - 2)
	draw_rect(code, Palette.PAPER_DARK)
	Fit.cover(code)
	Fit.begin(code, "the piece's CSS")
	var lines := demo_lines(demo)
	var shown := lines.size() if Fit.audit or _clock >= ON else lines.size() - (demo.chips as Array).size()
	var row := 0
	for line: Array in lines:
		for part: String in wrap_css(str(line[0]), code.size.x - 10):
			if not bool(line[2]) or shown >= lines.size():
				Fit.text(self, Palette.mono(), Vector2(code.position.x + 5, code.position.y + 12 + row * Ui.ROW), part, 16, line[1])
			row += 1
	Fit.end()
	Ui.board(self, area)
	Plan.draw(self, area.grow(-2), room, demo.items, rects, [], [], "the piece's plan")


## A line of CSS cut at spaces to `wide`, the rest of it indented.
static func wrap_css(line: String, wide: float) -> Array:
	var font := Palette.mono()
	var out: Array = []
	var rest := line
	var lead := ""
	while rest != "":
		var cut := rest.length()
		while cut > 1 and Fit.width(font, lead + rest.left(cut), 16) > wide:
			cut -= 1
		if cut < rest.length() and rest.left(cut).rfind(" ") > 0:
			cut = rest.left(cut).rfind(" ") + 1
		out.append(lead + rest.left(cut).strip_edges(false, true))
		rest = rest.substr(cut).strip_edges(true, false)
		lead = "      "
	return out


## The demonstration's CSS, a line at a time: [text, colour, is a new rule].
static func demo_lines(demo: Dictionary) -> Array:
	var room: Dictionary = demo.room
	var out: Array = []
	var by_class := {}
	var room_chips: Array = []
	for chip: String in demo.chips:
		var sel := str(Css.chip(chip).sel)
		if sel == "":
			room_chips.append(chip)
		else:
			if not by_class.has(sel):
				by_class[sel] = []
			by_class[sel].append(chip)
	out.append([".%s {" % room.name, Palette.INK, false])
	var given: Dictionary = room.get("style", {})
	for prop: String in given:
		out.append(["  %s: %s;" % [prop, given[prop]], Palette.DIM, false])
	for chip: String in room_chips:
		out.append(["  %s;" % Css.declaration(chip), Palette.RED, true])
	out.append(["}", Palette.INK, false])
	for name: String in by_class:
		for chip: String in by_class[name]:
			out.append([".%s { %s; }" % [name, Css.declaration(chip)], Palette.RED, true])
	return out
