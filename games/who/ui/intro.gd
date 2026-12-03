class_name Intro
extends Control

## The prologue, before the first episode: a night clerk at a container
## port, a blue box that isn't on the manifest, and the man who lives in it.
## It is also the game's answer to "what is Docker?" for someone who has
## never run a container: under the story runs the word for what was just
## said.
##
## The command that runs itself here is run by the game's own Docker
## (dock/docker.gd), so what it prints is what a real one prints. Enter (or
## any key, or a tap) turns the page, the left arrow (or a tap on the left
## edge) turns back one, Skip (or Esc) goes straight on, and left alone it
## plays itself.

const PANEL := Rect2(0, 198, 480, 72)
const SHEET_X := 236.0
## Letters a second.
const TYPE := 40.0
## Seconds a finished page waits before it turns by itself.
const AFTER := 1.4
## Seconds between one line of a demonstration landing and the next.
const LINE_EVERY := 0.45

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


## The prologue's pages: where it's set, who's there, the line (told by the
## narrator unless `who` says it), the word for it (`term`), and commands
## that run themselves (`demo`: the lines, and when the first one lands).
static func script_beats() -> Array:
	var counts := ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]
	var count: String = counts[Story.count()] if Story.count() < counts.size() else str(Story.count())
	return [
		{"bg": "docks", "music": "intro",
			"text": "Tilbury Docks, three in the morning. Forty thousand containers, every one of them on the manifest. Kit Marlow, the night clerk, has counted them twice. It's that kind of job."},
		{"bg": "berth", "faces": ["kit"], "sound": "hum",
			"text": "Forty thousand and one. On berth nine, where the manifest says there's nothing, there's a blue one. It's humming, and the door isn't locked."},
		{"bg": "crate", "who": "kit", "faces": ["kit"],
			"text": "\"The inside doesn't match the outside. It's got rooms. It's got its own weather. Is that a kitchen?\"",
			"say": "[awed, quietly] The inside doesn't match the outside. It's got rooms. It's got its own weather. [beat] Is that a kitchen?",
			"term": "a container: a box with its own little world inside"},
		{"bg": "crate", "who": "docker", "faces": ["kit", "docker"],
			"text": "\"Everything it needs, and nothing it doesn't. That's the whole trick. Hello! I'm the Docker.\"",
			"say": "[brightly] Everything it needs, and nothing it doesn't. That's the whole trick. Hello! I'm the Docker."},
		{"bg": "crate", "who": "kit", "faces": ["kit", "docker"],
			"text": "\"Docker who?\"",
			"say": "[flatly] Docker who?"},
		{"bg": "crate", "who": "docker", "faces": ["kit", "docker"],
			"text": "\"Just the Docker. Last of the Uptime Lords. It's a long story, and most of it is logs.\""},
		{"bg": "crate", "who": "docker", "faces": ["docker"],
			"demo": {"setup": [], "lines": ["docker run postcard"], "at": 3.0},
			"text": "\"Every box out there began as an image: a sealed blueprint of a little world. Say docker run, and one comes to life. Watch.\"",
			"term": "an image is the blueprint. docker run makes a container"},
		{"bg": "crate", "who": "pid", "faces": ["pid"], "sound": "woof",
			"text": "\"Woof. I am Pid. I am process one. Every box has a program that keeps it going. When it stops, the box stops.\"",
			"term": "a container runs as long as its main program does"},
		{"bg": "pruners", "music": "pruners", "sound": "prune", "faces": ["pruner"],
			"text": "And then there are the Pruners. They hold that anything left lying about should be removed: stopped boxes, spare volumes, small moons. They have never once asked what was in it first."},
		{"bg": "crate", "music": "intro", "who": "docker", "faces": ["kit", "docker"],
			"text": "\"They've been through my dock. I need boxes run, stopped, wired together and rebuilt, and I've two hands, and one of them is holding the tea.\""},
		{"bg": "crate", "who": "kit", "faces": ["kit", "docker"],
			"text": "\"I check containers for a living.\"",
			"say": "[dryly] I check containers for a living."},
		{"bg": "title", "music": "title", "who": "docker", "faces": ["kit", "docker"],
			"text": "\"I know. It's why I parked on your berth. %s stops, Kit. Read what's wanted, put the cards on the line, and run it.\"" % count,
			"term": "put cards on the line · run it · get the dock as it's wanted"},
	]


## Every page as it's read aloud, for tools/voice.py: {"who", "text", "say"?}.
static func lines() -> Array:
	var out: Array = []
	for beat: Dictionary in script_beats():
		var line := {"who": str(beat.get("who", "narrator")), "text": str(beat.text)}
		if beat.has("say"):
			line["say"] = beat.say
		out.append(line)
	return out


func beat_count() -> int:
	return _beats.size()


func page() -> int:
	return _index


func beat() -> Dictionary:
	return _beats[_index] if _index >= 0 and _index < _beats.size() else {}


## A page's demonstration: the console's lines, [text, kind].
static func demo_log(demo: Dictionary) -> Array:
	return LessonCard.console({"demo": demo})


## How many lines of a page's demonstration have landed by now.
func demo_lines() -> int:
	var demo: Dictionary = beat().get("demo", {})
	if demo.is_empty():
		return 0
	var landed := int(floor((_t - float(demo.get("at", 0.0))) / LINE_EVERY)) + 1
	return clampi(landed, 0, demo_log(demo).size())


func _go(index: int) -> void:
	if index >= _beats.size():
		_finish()
		return
	_index = maxi(index, 0)
	_t = 0.0
	_sounded = false
	var b := beat()
	# The picture changes with a short fade from the one before.
	var path := "res://assets/backgrounds/%s.png" % b.get("bg", "docks")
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
	var shown := float(demo.get("at", 0.0)) + 8 * LINE_EVERY + 1.6 if not demo.is_empty() else 0.0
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
	_canvas.draw_rect(PANEL, Color(Palette.NAVY_DARK, 0.93))
	_canvas.draw_rect(Rect2(0, PANEL.position.y, 480, 2), Palette.AMBER)
	Fit.cover(PANEL)
	Fit.begin(PANEL, "the prologue's story")
	var text := str(b.text)
	if who != "narrator":
		var name := Story.name_of(who).to_upper()
		Fit.text(_canvas, Palette.pixel(), Vector2(14, PANEL.position.y + 13), name, 10, Palette.AMBER_LIGHT)
	Fit.para(_canvas, mono, Vector2(14, PANEL.position.y + (27 if who != "narrator" else 18)), text, 16, Palette.CREAM if who != "narrator" else Palette.PAPER, 452, 13, int(_t * TYPE))
	if b.has("term") and (Fit.audit or _typed()):
		var term := str(b.term)
		var fade := 1.0 if Fit.audit else clampf((_t - text.length() / TYPE) / 0.4, 0.0, 1.0)
		Ui.star(_canvas, Vector2(20, PANEL.end.y - 12), 5, Color(Palette.AMBER, fade))
		Fit.text(_canvas, mono, Vector2(30, PANEL.end.y - 8), term, 16, Color(Palette.AMBER_LIGHT, fade))
	Fit.end()
	# Which page this is.
	for i in _beats.size():
		_canvas.draw_rect(Rect2(472 - (_beats.size() - i) * 6, 8, 4, 4), Palette.AMBER_LIGHT if i == _index else Color(Palette.PAPER, 0.4))
	if _black > 0.0:
		_canvas.draw_rect(Rect2(0, 0, 480, 270), Color(0, 0, 0, _black))


## The page's console: the command, and what Docker prints, a line landing
## at a time.
func _draw_demo(demo: Dictionary) -> void:
	var lines := demo_log(demo)
	var shown := demo_lines() if not Fit.audit else lines.size()
	var mono := Palette.mono()
	var cols := int(220.0 / Fit.width(mono, "M", 16))
	var rows: Array = []
	var total := 0
	for i in lines.size():
		var pieces := Builder.fold(str(lines[i][0]), cols)
		total += pieces.size()
		if i < shown:
			for piece: String in pieces:
				rows.append([piece, Builder.ink(str(lines[i][1]))])
	var glass := Rect2(SHEET_X, 30, 232, total * Ui.ROW + 22)
	_canvas.draw_rect(glass.grow(2), Color(0, 0, 0, 0.35))
	Ui.glass(_canvas, glass)
	Fit.begin(glass, "the prologue's console")
	Ui.head(_canvas, glass, "CONSOLE", Palette.NAVY)
	for i in rows.size():
		Fit.text(_canvas, mono, Vector2(glass.position.x + 6, glass.position.y + 25 + i * Ui.ROW), str(rows[i][0]), 16, rows[i][1])
	Fit.end()
