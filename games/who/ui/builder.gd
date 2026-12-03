class_name Builder
extends Control

## The Crate's console: the brief along the top, the dock on the left (every
## box, volume and network there is, as it stands, and what the scene wants
## of them), the console on the right (each command as it was run, and what
## Docker printed, word for word), and the cards along the foot.
##
## The cards make one line: a command, its flags, what it's aimed at and
## what to run inside, in the order Docker wants them whatever order they
## went down in. RUN runs it, and the dock changes. The dock is not put back
## between commands: that's the game. Rewind puts it back as the scene
## found it, and costs nothing.
##
## In a "build" scene the cards are the lines of a Dockerfile, in the order
## they're put down, the left-hand panel is the Dockerfile, and BUILD builds
## it from scratch and runs what the scene says to run.
##
## Mouse and touch: tap a card to put it on (a second command, target or
## flag of the same kind takes the place of the first), tap it again to take
## it off, tap RUN. Keys: arrows pick a card, Enter puts it on or takes it
## off, Backspace takes the last one off, R runs, W rewinds.

signal sent(won: bool)

const TOP := Rect2(0, 0, 480, 15)
const BRIEF := Rect2(8, 16, 464, 40)
const MID_TOP := 58.0
const MID_HIGH := 145.0
const DESK := Rect2(8, 205, 464, 62)
const CARDS := Rect2(14, 221, 452, 34)
const FIRST_ROW := 83.0
const ROWS := 10
## Seconds between one line of Docker's output arriving and the next.
const LINE := 0.07
## Seconds a changed box stays lit on the dock.
const FLASH := 1.2

var scene: Dictionary = {}
## The cards on the line (or the Dockerfile's lines), in the order they went on.
var cards: Array = []
## Which card (or, past the cards, which button) the keys are on.
var focus: int = 0
## The dock, and the dock as the scene found it.
var world: Dictionary = {}
var was: Dictionary = {}
## The console: [text, kind] for every line so far, and how many are in.
var transcript: Array = []
var arrived: int = 0
## The last command: Judge.take's, or Judge.build's.
var last: Dictionary = {}
## True while output is coming in, or once the scene's won.
var busy: bool = false
## Commands run on this scene, and since the last rewind.
var used: int = 0
var since: int = 0
## Commands that didn't finish the scene.
var fails: int = 0
## What the Docker has to say about the last command (or a line that can't
## run). While it's empty the brief shows; it clears when the line changes.
var said: String = ""
## The hint, once the scene has taken two commands more than it needs.
var note: String = ""
var header: String = ""
var index_text: String = ""
## Commands so far in the whole episode, for the top bar.
var commands: int = 0
## The bot sets this: output arrives at once.
var instant: bool = false

var _clock: float = 0.0
var _line_clock: float = 0.0
var _hover: Dictionary = {}
var _card_rects: Array = []
var _file_rows: Array = []
var _button_rects: Array = []
var _won: bool = false
## name -> the clock when that box last changed.
var _lit: Dictionary = {}


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP


func setup(s: Dictionary, episode_header: String, which: String, episode_commands: int) -> void:
	scene = s
	header = episode_header
	index_text = which
	commands = episode_commands
	cards = []
	focus = 0
	used = 0
	since = 0
	fails = 0
	busy = false
	last = {}
	transcript = []
	arrived = 0
	_won = false
	_hover = {}
	_lit = {}
	said = ""
	note = ""
	world = Judge.start(s)
	was = world.duplicate(true)
	Voice.say(s.brief)
	_card_rects = []
	var x := CARDS.position.x
	var y := CARDS.position.y
	for card: String in s.cards:
		var w := Ui.chip_width(card)
		if x + w > CARDS.end.x:
			x = CARDS.position.x
			y += 17.0
		_card_rects.append(Rect2(x, y, w, 16))
		x += w + 4.0
	_button_rects = []
	var right := DESK.end.x - 6.0
	var names := buttons()
	for i in range(names.size() - 1, -1, -1):
		var wide := Fit.width(Palette.pixel(), button_words(str(names[i])), 10) + (26.0 if str(names[i]) == "send" else 12.0)
		_button_rects.push_front(Rect2(right - wide, 207, wide, 12))
		right -= wide + 3.0
	queue_redraw()


func building() -> bool:
	return Story.is_build(scene)


func par() -> int:
	return Story.par(scene)


## What the scene is scored on: commands since the last rewind, or the
## Dockerfile's lines.
func score() -> int:
	return cards.size() if building() else since


func at_par() -> bool:
	return score() <= par()


func buttons() -> Array:
	return ["back", "clear", "send"] if building() else ["back", "clear", "rewind", "send"]


func button_words(button: String) -> String:
	match button:
		"back":
			return "Back"
		"clear":
			return "Clear"
		"rewind":
			return "Rewind"
	return "BUILD" if building() else "RUN"


func left() -> Rect2:
	return Rect2(8, MID_TOP, 190 if building() else 146, MID_HIGH)


func right() -> Rect2:
	var l := left()
	return Rect2(l.end.x + 3, MID_TOP, 472 - l.end.x - 3, MID_HIGH)


## The line the cards make.
func line() -> String:
	if building():
		return "docker build -t %s ." % scene.get("tag", "")
	return Judge.line(cards)


# --- What the player does ----------------------------------------------------

## Puts `card` on the line, or takes it off if it's there. A second command
## or target, or a second flag of the same kind, takes the first's place.
func toggle(card: String) -> void:
	if busy:
		return
	if cards.has(card):
		cards.erase(card)
		Sfx.play(self, "erase")
	else:
		if not building():
			var slot := Judge.slot(card)
			for other: String in cards.duplicate():
				if Judge.slot(other) == slot:
					cards.erase(other)
		cards.append(card)
		Sfx.play(self, "card")
	_changed()


## Takes the last card put on back off.
func back() -> void:
	if busy or cards.is_empty():
		return
	cards.pop_back()
	Sfx.play(self, "erase")
	_changed()


func clear() -> void:
	if busy or cards.is_empty():
		return
	cards = []
	Sfx.play(self, "erase")
	_changed()


## Puts the dock back as the scene found it. It costs nothing.
func rewind() -> void:
	if busy or building() or since == 0:
		return
	world = Judge.start(scene)
	was = world.duplicate(true)
	since = 0
	cards = []
	_lit = {}
	transcript.append(["# rewound: the dock is as we found it", "note"])
	arrived = transcript.size()
	said = ""
	Sfx.play(self, "rewind")
	queue_redraw()


func _changed() -> void:
	said = ""
	queue_redraw()


## RUN: Docker runs the line, and what it prints comes back a line at a
## time. A line the console won't run costs nothing; the Docker says why.
func send() -> void:
	if busy:
		return
	var before := Docker.snapshot(world)
	var taken := Judge.build(scene, cards) if building() else Judge.take(scene, world, was, cards)
	if taken.has("refused"):
		said = Judge.refusal(taken)
		Sfx.play(self, "buzz")
		queue_redraw()
		return
	last = taken
	commands += 1
	used += 1
	since += 1
	said = ""
	if building():
		# Every build starts from the scene's own start: a clean console.
		transcript = []
		arrived = 0
		for step: Dictionary in taken.script:
			if step.has("changed"):
				transcript.append(["# %s changes. Build it again:" % ", ".join(PackedStringArray(step.changed)), "note"])
			_log("$ " + str(step.line), step.result)
	else:
		arrived = transcript.size()
		_log("$ " + str(taken.line), taken.result)
		_light(before)
	arrived += 1
	busy = true
	_line_clock = 0.0
	Sfx.play(self, "run")
	queue_redraw()


func _log(prompt: String, result: Dictionary) -> void:
	Judge.log_rows(transcript, prompt, result, false)


## Lights the boxes the last command made or changed.
func _light(before: Dictionary) -> void:
	var old := {}
	for c: Dictionary in before.get("containers", []):
		old[str(c.get("name", ""))] = JSON.stringify(c)
	for c: Dictionary in Docker.snapshot(world).get("containers", []):
		var name := str(c.get("name", ""))
		if not old.has(name) or str(old[name]) != JSON.stringify(c):
			_lit[name] = _clock


func _process(delta: float) -> void:
	_clock += delta
	if busy and not _won:
		_line_clock += delta
		while arrived < transcript.size() and (instant or _line_clock >= LINE):
			_line_clock -= 0.0 if instant else LINE
			arrived += 1
		if arrived >= transcript.size() and (instant or _line_clock >= LINE * 4):
			_finish()
	queue_redraw()


func _finish() -> void:
	var won := bool(last.get("won", false))
	var failed := int((last.get("result", {}) as Dictionary).get("code", 0)) != 0
	if won:
		_won = true
		Sfx.play(self, "win_scene")
	else:
		busy = false
		fails += 1
		said = Judge.feedback(last, fails - 1, building())
		note = "Hint: %s" % scene.hint if used >= par() + 2 else ""
		# A line that worked is done with. One that Docker turned down stays
		# on the line to be put right, and so does a Dockerfile.
		if not failed and not building():
			cards = []
		Sfx.play(self, "miss" if failed else "ok")
	sent.emit(won)


# --- Input -------------------------------------------------------------------

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		var item := _item_at(event.position)
		if item != _hover:
			_hover = item
			queue_redraw()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var item := _item_at(event.position)
		_hover = item
		match str(item.get("kind", "")):
			"card":
				focus = int(item.index)
				toggle(str(scene.cards[int(item.index)]))
			"line":
				if not busy:
					cards.erase(str(item.card))
					Sfx.play(self, "erase")
					_changed()
			"button":
				focus = (scene.cards as Array).size() + int(item.index)
				_press(int(item.index))
		accept_event()


func _unhandled_input(event: InputEvent) -> void:
	if not is_visible_in_tree() or busy:
		return
	var count := (scene.get("cards", []) as Array).size()
	var all := count + buttons().size()
	if event.is_action_pressed(&"move_right", true):
		focus = (focus + 1) % all
	elif event.is_action_pressed(&"move_left", true):
		focus = (focus - 1 + all) % all
	elif event.is_action_pressed(&"move_up"):
		focus = _above(focus) if focus < count else focus
	elif event.is_action_pressed(&"move_down"):
		focus = _below(focus) if focus < count else 0
	elif event.is_action_pressed(&"confirm"):
		if focus < count:
			toggle(str(scene.cards[focus]))
		else:
			_press(focus - count)
	elif event.is_action_pressed(&"erase", true):
		back()
	elif event.is_action_pressed(&"send"):
		send()
	elif event.is_action_pressed(&"turn"):
		rewind()
	else:
		return
	_hover = {}
	get_viewport().set_input_as_handled()
	queue_redraw()


## The card above this one: the nearest in the row over it, or, from the
## top row, the RUN button.
func _above(card: int) -> int:
	var count := _card_rects.size()
	var mine: Rect2 = _card_rects[card]
	var best := -1
	for i in count:
		var other: Rect2 = _card_rects[i]
		if is_equal_approx(other.position.y, mine.position.y - 17.0):
			if best < 0 or absf(other.get_center().x - mine.get_center().x) < absf((_card_rects[best] as Rect2).get_center().x - mine.get_center().x):
				best = i
	return best if best >= 0 else count + buttons().size() - 1


func _below(card: int) -> int:
	var mine: Rect2 = _card_rects[card]
	var best := -1
	for i in _card_rects.size():
		var other: Rect2 = _card_rects[i]
		if is_equal_approx(other.position.y, mine.position.y + 17.0):
			if best < 0 or absf(other.get_center().x - mine.get_center().x) < absf((_card_rects[best] as Rect2).get_center().x - mine.get_center().x):
				best = i
	return best if best >= 0 else card


func _press(button: int) -> void:
	match str(buttons()[button]):
		"back":
			back()
		"clear":
			clear()
		"rewind":
			rewind()
		"send":
			send()


func _item_at(at: Vector2) -> Dictionary:
	for i in _card_rects.size():
		if (_card_rects[i] as Rect2).grow(2).has_point(at):
			return {"kind": "card", "index": i}
	for i in _button_rects.size():
		if (_button_rects[i] as Rect2).grow(1).has_point(at):
			return {"kind": "button", "index": i}
	for row: Array in _file_rows:
		if (row[0] as Rect2).has_point(at):
			return {"kind": "line", "card": str(row[1])}
	return {}


# --- Drawing -----------------------------------------------------------------

func _draw() -> void:
	Fit.frame(self)
	_draw_top()
	_draw_brief()
	if building():
		_draw_file()
	else:
		_draw_dock()
	_draw_console()
	_draw_desk()


func _draw_top() -> void:
	var font := Palette.pixel()
	draw_rect(TOP, Color(Palette.NAVY_DARK, 0.95))
	Fit.begin(TOP, "the top bar")
	Fit.text(self, font, Vector2(8, 11), header, 10, Palette.AMBER_LIGHT)
	Fit.centred(self, font, 262, 11, index_text, 10, Palette.CREAM)
	var words := "%s %d   Par %d   Total %d" % ["Lines" if building() else "Commands", score(), par(), commands]
	Fit.text(self, font, Vector2(472 - Fit.width(font, words, 10), 11), words, 10, Palette.CREAM)
	Fit.end()


func _draw_brief() -> void:
	Ui.panel(self, BRIEF)
	var who := "docker" if said != "" else str(scene.brief.who)
	var face := Ui.portrait(who)
	if face != null:
		draw_texture_rect(face, Rect2(BRIEF.position.x + 3, BRIEF.position.y + 3, 34, 34), false)
	Fit.begin(BRIEF, "the brief")
	var font := Palette.mono()
	var at := Vector2(BRIEF.position.x + 42, BRIEF.position.y + 11)
	var wide := BRIEF.end.x - at.x - 6
	var words := said if said != "" else str(scene.brief.text)
	# Three lines fit. What the Docker has just said comes before the hint;
	# the hint comes before the brief (what's wanted is still on the dock).
	var hint := note
	var hint_lines := Fit.wrap_text(font, hint, 16, wide).size() if hint != "" else 0
	if hint_lines > 0 and Fit.wrap_text(font, words, 16, wide).size() + hint_lines > 3:
		if said != "":
			hint = ""
		else:
			words = ""
	var rows := Fit.para(self, font, at, words, 16, Palette.CREAM, wide, 12) if words != "" else 0
	if hint != "":
		Fit.para(self, font, at + Vector2(0, rows * 12), hint, 16, Palette.AMBER_LIGHT, wide, 12)
	Fit.end()


## What the scene wants, in a box at the foot of the left-hand panel.
## Returns the box.
func _draw_wanted(panel: Rect2, dark: bool) -> Rect2:
	var want: Array = scene.get("want", [])
	var box := Rect2(panel.position.x + 3, panel.end.y - 17 - want.size() * 10.0, panel.size.x - 6, 14 + want.size() * 10.0)
	draw_rect(box, Palette.NAVY_DARK if dark else Palette.PAPER_LINE)
	draw_rect(box.grow(-1), Palette.STEEL.darkened(0.35) if dark else Palette.PAPER_DARK)
	Fit.cover(box)
	Fit.begin(box, "what the scene wants")
	var font := Palette.pixel()
	Fit.text(self, font, Vector2(box.position.x + 4, box.position.y + 10), "WANTED", 10, Palette.AMBER_LIGHT if dark else Palette.RUST)
	for i in want.size():
		Fit.text(self, font, Vector2(box.position.x + 4, box.position.y + 20 + i * 10.0), str(want[i]), 10, Palette.CREAM if dark else Palette.INK)
	Fit.end()
	return box


## The dock: every box there is, lit if it's running, with its particulars
## under its name; then the volumes and the networks.
func _draw_dock() -> void:
	var panel := left()
	Ui.panel(self, panel)
	var boxes: Array = world.get("containers", [])
	Fit.begin(panel, "the dock")
	Ui.head(self, panel, "THE DOCK", Palette.STEEL, "%d %s" % [boxes.size(), "box" if boxes.size() == 1 else "boxes"])
	var wanted := _draw_wanted(panel, true)
	var font := Palette.pixel()
	var mono := Palette.mono()
	var x := panel.position.x + 5
	var wide := panel.size.x - 10
	var top := panel.position.y + 15
	var room := wanted.position.y - 2 - top
	# The last lines: volumes and networks.
	var foot: Array = []
	var volumes: Array = (world.get("volumes", {}) as Dictionary).keys()
	if not volumes.is_empty():
		foot.append("%s: %s" % ["Volume" if volumes.size() == 1 else "Volumes", ", ".join(PackedStringArray(volumes))])
	var networks: Array = world.get("networks", [])
	if not networks.is_empty():
		foot.append("%s: %s" % ["Network" if networks.size() == 1 else "Networks", ", ".join(PackedStringArray(networks))])
	var foot_high := 0.0
	for words: String in foot:
		foot_high += Fit.wrap_text(font, words, 10, wide).size() * 10.0
	if boxes.is_empty() and foot.is_empty():
		Fit.text(self, font, Vector2(x, top + 9), "Nothing on the dock.", 10, Palette.NAVY_LIGHT)
		Fit.end()
		return
	# Each box with its particulars if there's room; without the stopped
	# ones' if not; without any if not; and the newest that fit if not.
	var detail := 2
	var shown: Array = boxes
	while true:
		var high := 0.0
		for c: Dictionary in shown:
			high += _box_high(c, detail, wide)
		if high + foot_high <= room:
			break
		if detail > 0:
			detail -= 1
		elif shown.size() > 1:
			shown = shown.slice(1)
			room = wanted.position.y - 2 - top - 10.0
		else:
			break
	var y := top
	if shown.size() < boxes.size():
		Fit.text(self, font, Vector2(x, y + 8), "+ %d more above" % (boxes.size() - shown.size()), 10, Palette.NAVY_LIGHT)
		y += 10.0
	for c: Dictionary in shown:
		var state := str(c.get("state", ""))
		var name := str(c.get("name", ""))
		var lit: bool = _lit.has(name) and _clock - float(_lit[name]) < FLASH and not Fit.audit
		Ui.crate(self, Vector2(x, y + 2), state)
		Fit.text(self, mono, Vector2(x + 12, y + 10), name, 16, Palette.AMBER_LIGHT if lit else (Palette.CREAM if state == "running" else Palette.NAVY_LIGHT))
		y += 12.0
		if _detailed(c, detail):
			y += Fit.para(self, font, Vector2(x + 12, y + 7), Judge.particulars(c), 10, Palette.STEEL_LIGHT if state == "running" else Palette.NAVY_LIGHT, wide - 12, 10) * 10.0 + 2.0
	for words: String in foot:
		y += Fit.para(self, font, Vector2(x, y + 8), words, 10, Palette.AMBER_LIGHT, wide, 10) * 10.0
	Fit.end()


func _detailed(c: Dictionary, detail: int) -> bool:
	return detail == 2 or (detail == 1 and str(c.get("state", "")) == "running")


func _box_high(c: Dictionary, detail: int, wide: float) -> float:
	if not _detailed(c, detail):
		return 12.0
	return 14.0 + Fit.wrap_text(Palette.pixel(), Judge.particulars(c), 10, wide - 12).size() * 10.0


## The Dockerfile: its lines in order, and the files that sit beside it.
func _draw_file() -> void:
	var panel := left()
	Ui.paper(self, panel)
	Fit.begin(panel, "the Dockerfile")
	Ui.head(self, panel, "Dockerfile", Palette.GREEN, "tap a line to take it off" if TouchControls.active and not cards.is_empty() else "")
	_draw_wanted(panel, false)
	var mono := Palette.mono()
	var font := Palette.pixel()
	var x := panel.position.x + 6
	var y := panel.position.y + 24
	_file_rows = []
	if cards.is_empty():
		y += Fit.para(self, mono, Vector2(x, y), "Put lines on, top to bottom. They're built in that order.", 16, Palette.DIM, panel.size.x - 12, Ui.ROW) * Ui.ROW
	for card: String in cards:
		var word := card.get_slice(" ", 0)
		var wide := Fit.text(self, mono, Vector2(x, y), word, 16, Palette.GREEN)
		Fit.text(self, mono, Vector2(x + wide, y), card.substr(word.length()), 16, Palette.INK)
		_file_rows.append([Rect2(panel.position.x + 2, y - 9, panel.size.x - 4, Ui.ROW), card])
		y += Ui.ROW
	var context: Dictionary = scene.get("context", {})
	if not context.is_empty():
		y += 1.0
		for file: String in context:
			y += Fit.para(self, font, Vector2(x, y), "Beside it: %s (%s)" % [file, " / ".join(PackedStringArray(context[file]))], 10, Palette.BLUE, panel.size.x - 12, 10) * 10.0
		for file: String in scene.get("rebuild", {}):
			y += Fit.para(self, font, Vector2(x, y), "Then it changes: %s" % " / ".join(PackedStringArray(scene.rebuild[file])), 10, Palette.RUST, panel.size.x - 12, 10) * 10.0
	Fit.end()


## A line of the console broken to its width: at a space if there's one
## near the edge, and otherwise wherever the edge falls, as a terminal does.
static func fold(text: String, cols: int) -> PackedStringArray:
	var out := PackedStringArray()
	var rest := text
	while rest.length() > cols:
		var cut := cols
		var space := rest.rfind(" ", cols)
		if space > cols - 16 and rest.left(space).strip_edges() != "":
			out.append(rest.left(space))
			rest = rest.substr(space + 1)
			continue
		out.append(rest.left(cut))
		rest = rest.substr(cut)
	out.append(rest)
	return out


static func ink(kind: String) -> Color:
	match kind:
		"prompt":
			return Palette.AMBER_LIGHT
		"bad":
			return Palette.RUST_LIGHT
		"cached":
			return Palette.GREEN_LIGHT
		"note":
			return Palette.GLASS_DIM
	return Palette.GLASS_TEXT


## The console: what's been run and what Docker said, and the line as the
## cards have it so far.
func _draw_console() -> void:
	var panel := right()
	Ui.glass(self, panel)
	Fit.begin(panel, "the console")
	Ui.head(self, panel, "CONSOLE", Palette.NAVY, "what Docker prints, word for word")
	var mono := Palette.mono()
	var x := panel.position.x + 5
	var cols := int((panel.size.x - 9) / Fit.width(mono, "M", 16))
	var rows: Array = []
	var count := transcript.size() if not busy or _won or Fit.audit else arrived
	for i in mini(count, transcript.size()):
		for piece: String in fold(str(transcript[i][0]), cols):
			rows.append([piece, ink(str(transcript[i][1]))])
	var prompt := not busy
	if prompt:
		var typed := line()
		for piece: String in fold("$ " + typed, cols):
			rows.append([piece, Palette.AMBER_LIGHT if typed != "" else Palette.GLASS_DIM])
	var first := maxi(0, rows.size() - ROWS)
	for i in range(first, rows.size()):
		var y := FIRST_ROW + (i - first) * Ui.ROW
		var wide := Fit.text(self, mono, Vector2(x, y), str(rows[i][0]), 16, rows[i][1])
		if prompt and i == rows.size() - 1 and fmod(_clock, 0.9) < 0.5:
			draw_rect(Rect2(x + wide + 1, y - 8, 5, 9), Palette.AMBER_LIGHT)
	Fit.end()


func _draw_desk() -> void:
	Ui.panel(self, DESK)
	Fit.begin(DESK, "the cards")
	var label := Fit.text(self, Palette.titles(), Vector2(14, 217), "LINES" if building() else "CARDS", 9, Palette.AMBER_LIGHT)
	Fit.text(self, Palette.pixel(), Vector2(22 + label, 217), help_text(), 10, Palette.NAVY_LIGHT)
	var count := (scene.get("cards", []) as Array).size()
	var keys := not TouchControls.active
	var names := buttons()
	for i in _button_rects.size():
		var rect: Rect2 = _button_rects[i]
		var hot: bool = (keys and focus == count + i) or (_hover.get("kind", "") == "button" and int(_hover.index) == i)
		var ready := false
		match str(names[i]):
			"send":
				ready = not busy and (not cards.is_empty())
			"rewind":
				ready = not busy and since > 0
		draw_rect(rect, Palette.AMBER_LIGHT if hot else Palette.NAVY_DARK)
		draw_rect(rect.grow(-1), (Palette.RUST if str(names[i]) == "send" else Palette.STEEL) if ready else Palette.NAVY_DARK.lightened(0.12))
		Fit.centred(self, Palette.pixel(), rect.position.x + rect.size.x / 2.0, rect.end.y - 3, button_words(str(names[i])), 10, Palette.CREAM if ready or hot else Palette.NAVY_LIGHT)
	for i in _card_rects.size():
		var card := str(scene.cards[i])
		var hot: bool = (keys and focus == i) or (_hover.get("kind", "") == "card" and int(_hover.index) == i)
		Ui.chip(self, _card_rects[i], card, hot and not busy, cards.has(card))
	_draw_meaning()
	Fit.end()


func help_text() -> String:
	if TouchControls.active:
		return "Tap a card to put it on, again to take it off."
	if building():
		return "Enter: put on / take off.  R: build."
	return "Enter: put on / take off.  R: run.  W: rewind."


## Along the foot: what the card under the pointer (or the keys) means.
func _draw_meaning() -> void:
	var count := (scene.get("cards", []) as Array).size()
	var card := -1
	if _hover.get("kind", "") == "card":
		card = int(_hover.index)
	elif not TouchControls.active and focus < count:
		card = focus
	if card < 0 or card >= count:
		return
	var words := str(scene.cards[card])
	Fit.text(self, Palette.mono(), Vector2(14, 264), "%s: %s" % [words.get_slice(" ", 0) if Ui.card_kind(words) in ["flag", "line", "command"] else words, Story.meaning(words)], 16, Palette.CREAM)
