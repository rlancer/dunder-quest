class_name Intro
extends Control

## The prologue, before the first build: a presenter in the rain, a site
## foreman, and an architect fresh out of college. It is also the game's
## answer to "what is CSS?" for someone who has never looked under a web
## page: under the story runs the word for what was just said.
##
## The rooms on these pages are laid out by the game's own CSS (css/css.gd),
## held to a real browser by tests/verify_css.ts, so the furniture goes where
## a browser would put it. Enter (or any key, or a tap) turns the page, the
## left arrow (or a tap on the left edge) turns back one, Skip (or Esc) goes
## straight on, and left alone it plays itself.

const PANEL := Rect2(0, 198, 480, 72)
const SHEET_X := 236.0
## Letters a second.
const TYPE := 40.0
## Seconds a finished page waits before it turns by itself.
const AFTER := 1.4

## The episode to open afterwards; 0 goes back to the title.
static var then: int = 1

## The bot sets this and turns the pages itself.
var driven: bool = false

var _beats: Array = []
var _index: int = -1
var _t: float = 0.0
var _voice: float = 0.0
var _black: float = 1.0
var _leaving: bool = false
var _old: Sprite2D
var _new: Sprite2D
var _canvas: Control
var _skip: Button
var _music: String = ""
var _sounded: bool = false


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var audio := StageAudio.new()
	audio.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(audio)
	_old = Backdrop.sprite("")
	add_child(_old)
	_new = Backdrop.sprite("")
	add_child(_new)
	_canvas = Control.new()
	_canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_canvas.draw.connect(_draw_page)
	add_child(_canvas)
	_skip = Button.new()
	_skip.text = "Skip"
	_skip.position = Vector2(6, 3)
	_skip.size = Vector2(46, 16)
	_skip.focus_mode = Control.FOCUS_NONE
	_skip.pressed.connect(_finish)
	add_child(_skip)
	_beats = script_beats()
	_go(0)


## The pages, from core/prologue.gd.
static func script_beats() -> Array:
	return Prologue.beats()


## Every page as it's read aloud, for tools/voice.py.
static func lines() -> Array:
	return Prologue.lines()


func beat_count() -> int:
	return _beats.size()


func page() -> int:
	return _index


func beat() -> Dictionary:
	return _beats[_index] if _index >= 0 and _index < _beats.size() else {}


## How far a page's furniture has moved to where its rule puts it, 0 to 1.
func demo_moved() -> float:
	var demo: Dictionary = beat().get("demo", {})
	if demo.is_empty() or (demo.chips as Array).is_empty():
		return 1.0
	return clampf((_t - float(demo.get("at", 0.0))) / 0.6, 0.0, 1.0)


func _go(index: int) -> void:
	if index >= _beats.size():
		_finish()
		return
	_index = maxi(index, 0)
	_t = 0.0
	_sounded = false
	var b := beat()
	# The picture changes with a short fade from the one before.
	var path := "res://assets/backgrounds/%s.png" % b.get("bg", "site")
	if ResourceLoader.exists(path):
		var texture := load(path) as Texture2D
		if texture != _new.texture:
			_old.texture = _new.texture
			_old.scale = _new.scale
			_new.texture = texture
			_new.scale = Vector2(480, 270) / texture.get_size()
			_new.modulate.a = 0.0 if _old.texture != null and not driven else 1.0
	if b.has("music") and str(b.music) != _music:
		_music = str(b.music)
		if _music == "":
			MusicDirector.stop()
		else:
			Sfx.music(_music)
	var line := {"who": str(b.get("who", "narrator")), "text": str(b.text)}
	if b.has("say"):
		line["say"] = b.say
	_voice = Voice.say(line)


func _typed() -> bool:
	return _t * TYPE >= str(beat().get("text", "")).length()


## When the page has said and shown everything it has.
func _done_at() -> float:
	var b := beat()
	var told := maxf(str(b.get("text", "")).length() / TYPE, _voice)
	var demo: Dictionary = b.get("demo", {})
	var shown := float(demo.get("at", 0.0)) + 2.0 if not demo.is_empty() else 0.0
	return maxf(told, shown)


func _process(delta: float) -> void:
	_t += delta
	_black = maxf(_black - delta * 2.0, 0.0) if not _leaving else minf(_black + delta * 3.0, 1.0)
	_new.modulate.a = minf(_new.modulate.a + delta * 2.5, 1.0)
	var b := beat()
	if not _sounded and b.has("sound"):
		_sounded = true
		Sfx.play(self, str(b.sound))
	if not driven and not _leaving and _t > _done_at() + AFTER:
		_go(_index + 1)
	_canvas.queue_redraw()


func _input(event: InputEvent) -> void:
	if _leaving or driven:
		return
	if event.is_action_pressed(&"pause"):
		get_viewport().set_input_as_handled()
		_finish()
		return
	var forward := false
	var back := false
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if _skip.get_global_rect().has_point(event.position):
			return
		back = event.position.x < 60.0
		forward = not back
	elif event.is_action_pressed(&"move_left"):
		back = true
	elif event is InputEventKey and event.pressed and not event.echo:
		forward = true
	elif event is InputEventJoypadButton and event.pressed:
		forward = true
	if back:
		get_viewport().set_input_as_handled()
		Voice.hush()
		_go(_index - 1)
	elif forward:
		get_viewport().set_input_as_handled()
		# The first press finishes the typing; the next turns the page.
		if not _typed():
			_t = maxf(_t, str(beat().get("text", "")).length() / TYPE + 0.01)
		else:
			Voice.hush()
			_go(_index + 1)


func _finish() -> void:
	if _leaving:
		return
	_leaving = true
	Voice.hush()
	var tree := get_tree()
	var go := func() -> void:
		if then > 0:
			Main.play_episode(tree, then)
		else:
			tree.change_scene_to_file(Main.TITLE)
	if driven:
		go.call()
	else:
		tree.create_timer(0.4).timeout.connect(go)


# --- Drawing -----------------------------------------------------------------

func _draw_page() -> void:
	var b := beat()
	if b.is_empty():
		return
	Fit.frame(_canvas)
	var mono := Palette.mono()
	var who := str(b.get("who", "narrator"))
	# Whoever's on stage: the first face on the left, the second on the right.
	var faces: Array = (b.get("faces", []) as Array).duplicate()
	if who != "narrator" and not faces.has(who):
		faces.push_front(who)
	# (A page with a terminal on it has room for one.)
	for i in mini(faces.size(), 1 if b.has("demo") else 2):
		var face := Ui.portrait(str(faces[i]))
		if face == null:
			continue
		var talking := str(faces[i]) == who and not _typed()
		var bob := roundf(sin(_t * 9.0) * 1.5) if talking else 0.0
		var slide := minf(_t / 0.25, 1.0)
		var x := 14.0 - (1.0 - slide) * 40.0 if i == 0 else 370.0 + (1.0 - slide) * 40.0
		var at := Vector2(x, PANEL.position.y - 94.0 + bob)
		_canvas.draw_texture_rect(face, Rect2(at + Vector2(3, 3), Vector2(96, 96)), false, Color(0, 0, 0, 0.35 * slide))
		_canvas.draw_texture_rect(face, Rect2(at, Vector2(96, 96)), false, Color(1, 1, 1, slide))
	if b.has("demo"):
		_draw_demo(b.demo)
	# The story, and the word for it.
	_canvas.draw_rect(PANEL, Color(Palette.SLATE_DARK, 0.93))
	_canvas.draw_rect(Rect2(0, PANEL.position.y, 480, 2), Palette.ORANGE)
	Fit.cover(PANEL)
	Fit.begin(PANEL, "the prologue's story")
	var text := str(b.text)
	if who != "narrator":
		var name := Story.name_of(who).to_upper()
		Fit.text(_canvas, Palette.pixel(), Vector2(14, PANEL.position.y + 13), name, 10, Palette.ORANGE_LIGHT)
	Fit.para(_canvas, mono, Vector2(14, PANEL.position.y + (27 if who != "narrator" else 18)), text, 16, Palette.CREAM if who != "narrator" else Palette.PAPER, 452, 13, int(_t * TYPE))
	if b.has("term") and (Fit.audit or _typed()):
		var term := str(b.term)
		var fade := 1.0 if Fit.audit else clampf((_t - text.length() / TYPE) / 0.4, 0.0, 1.0)
		Ui.star(_canvas, Vector2(20, PANEL.end.y - 12), 5, Color(Palette.ORANGE, fade))
		Fit.text(_canvas, mono, Vector2(30, PANEL.end.y - 8), term, 16, Color(Palette.ORANGE_LIGHT, fade))
	Fit.end()
	# Which page this is.
	for i in _beats.size():
		_canvas.draw_rect(Rect2(472 - (_beats.size() - i) * 6, 8, 4, 4), Palette.ORANGE_LIGHT if i == _index else Color(Palette.PAPER, 0.4))
	if _black > 0.0:
		_canvas.draw_rect(Rect2(0, 0, 480, 270), Color(0, 0, 0, _black))


## The page's room: its CSS on a sheet, and under it the plan, the
## furniture moving to where the rule puts it once the rule goes on.
func _draw_demo(demo: Dictionary) -> void:
	var room: Dictionary = demo.room
	var on := Fit.audit or (demo.chips as Array).is_empty() or _t >= float(demo.get("at", 0.0))
	var lines: Array = [".%s {" % room.name]
	if on:
		for chip: String in demo.chips:
			lines.append("  %s;" % Css.declaration(chip))
	lines.append("}")
	var sheet := Rect2(SHEET_X, 22, 232, 5 * Ui.ROW + 22)
	_canvas.draw_rect(sheet.grow(2), Color(0, 0, 0, 0.35))
	Ui.paper(_canvas, sheet)
	Fit.begin(sheet, "the prologue's CSS")
	Ui.head(_canvas, sheet, "STYLESHEET", Palette.RED)
	for i in lines.size():
		var fresh := i > 0 and i < lines.size() - 1
		Fit.text(_canvas, Palette.mono(), Vector2(sheet.position.x + 6, sheet.position.y + 25 + i * Ui.ROW), str(lines[i]), 16, Palette.RED if fresh else Palette.INK)
	Fit.end()
	var before := Css.layout(room, demo.items, [])
	var after := Css.layout(room, demo.items, demo.chips)
	var t := 1.0 if Fit.audit else demo_moved()
	var eased := t * t * (3.0 - 2.0 * t)
	var rects: Array = []
	for i in after.size():
		var a: Rect2 = before[i]
		var b: Rect2 = after[i]
		rects.append(Rect2(a.position.lerp(b.position, eased), a.size.lerp(b.size, eased)))
	var board := Rect2(SHEET_X, sheet.end.y + 4, 232, 92)
	_canvas.draw_rect(board.grow(2), Color(0, 0, 0, 0.35))
	Ui.board(_canvas, board)
	Fit.begin(board, "the prologue's plan")
	Ui.head(_canvas, board, "THE PLAN", Palette.BLUE_DARK)
	Fit.end()
	Plan.draw(_canvas, Rect2(board.position.x + 2, board.position.y + 14, board.size.x - 4, board.size.y - 16), room, demo.items, rects, [], [], "the prologue's plan")
