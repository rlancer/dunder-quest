class_name Builder
extends Control

## The cruise director's desk: the brief along the top, the ship on the left
## (every deck, the pods on it as portholes, the Services and what the scene
## wants), the clipboard on the right (the manifest the chips make, as YAML,
## word for word what's handed in), and the chips along the foot. Behind the
## clipboard is the console: `kubectl apply -f clipboard.yaml`, what
## Kubernetes said, and the commands the scene watches with.
##
## A chip goes on the clipboard where the manifest has a place for it (a
## second chip for the same field takes the first one's place). APPLY hands
## the clipboard in, and the ship changes, and stays changed: the next apply
## is made to the ship as this one left it. Rewind puts the ship back as the
## scene found it, and costs nothing.
##
## Mouse and touch: tap a chip to put it on, again to take it off, tap the
## clipboard's and the console's tabs to look at either, tap APPLY. Keys:
## arrows pick a chip, Enter puts it on or takes it off, Backspace takes the
## last one off, Tab turns the clipboard over, A applies, Z rewinds.

signal sent(won: bool)

const TOP := Rect2(0, 0, 480, 14)
const BRIEF := Rect2(8, 15, 464, 42)
const MID_TOP := 59.0
const SHIP_WIDE := 150.0
## A row of chips on the desk, and the desk's label row above them.
const CHIP_ROW := 18.0
const DESK_HEAD := 15.0
## Seconds between one line of output arriving and the next.
const LINE := 0.07
## Seconds a pod that's just changed stays lit.
const FLASH := 1.2

var scene: Dictionary = {}
## The chips on the clipboard, in the order they went on.
var cards: Array = []
## Which chip (or, past the chips, which button) the keys are on.
var focus: int = 0
## The ship.
var world: Dictionary = {}
## The console: [text, kind] for every line so far, and how many are in.
var transcript: Array = []
var arrived: int = 0
## The last apply: Judge.take's.
var last: Dictionary = {}
## True while output is coming in, or once the scene's won.
var busy: bool = false
## Applies on this scene, and since the last rewind.
var used: int = 0
var since: int = 0
## Applies that didn't finish the scene.
var fails: int = 0
## What Coral has to say about the last apply. While it's empty the brief
## shows; it clears when the clipboard changes.
var said: String = ""
## The hint, once the scene has taken two applies more than it needs.
var note: String = ""
var header: String = ""
var index_text: String = ""
## Applies so far in the whole episode, for the top bar.
var commands: int = 0
## "clipboard" or "console": which side of the board is up.
var view: String = "clipboard"
## The bot sets this: output arrives at once.
var instant: bool = false

var _clock: float = 0.0
var _line_clock: float = 0.0
var _hover: Dictionary = {}
var _card_rects: Array = []
var _button_rects: Array = []
var _tab_rects: Array = []
var _won: bool = false
## pod name -> the clock when it last changed.
var _lit: Dictionary = {}
## The clipboard's first row on show, and the console's rows back from its end.
var _scroll: int = 0
var _back: int = 0
## The chip that went on last, so the clipboard can show where.
var _placed: String = ""


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP


func setup(s: Dictionary, episode_header: String, which: String, episode_commands: int) -> void:
	scene = s
	header = episode_header
	index_text = which
	commands = episode_commands
	cards = (s.get("start", []) as Array).duplicate()
	focus = 0
	used = 0
	since = 0
	fails = 0
	busy = false
	last = {}
	_won = false
	_hover = {}
	_lit = {}
	_scroll = 0
	_back = 0
	_placed = ""
	said = ""
	note = ""
	view = "clipboard"
	world = Judge.start(s)
	transcript = Judge.opening(s)
	arrived = transcript.size()
	Voice.say(s.brief)
	_lay_out()
	queue_redraw()


## Where the chips, the buttons and the tabs go: the desk grows a row for
## every row of chips the scene has, and the ship and the clipboard give
## it the room.
func _lay_out() -> void:
	_card_rects = []
	var desk := desk_rect()
	var x := 14.0
	var row := 0
	for card: String in scene.get("cards", []):
		var w := Ui.chip_width(card)
		if x + w > 466.0:
			x = 14.0
			row += 1
		_card_rects.append(Rect2(x, desk.position.y + DESK_HEAD + row * CHIP_ROW, w, 16))
		x += w + 4.0
	_button_rects = []
	var right := desk.end.x - 4.0
	var names := buttons()
	for i in range(names.size() - 1, -1, -1):
		var wide := Fit.width(Palette.pixel(), button_words(str(names[i])), 10) + (26.0 if str(names[i]) == "send" else 12.0)
		_button_rects.push_front(Rect2(right - wide, desk.position.y + 2, wide, 12))
		right -= wide + 3.0
	var board := board_rect()
	_tab_rects = [Rect2(board.position.x + 2, board.position.y + 1, 74, 12), Rect2(board.position.x + 78, board.position.y + 1, 64, 12)]


func chip_rows() -> int:
	var rows := 1
	var x := 14.0
	for card: String in scene.get("cards", []):
		var w := Ui.chip_width(card)
		if x + w > 466.0:
			x = 14.0
			rows += 1
		x += w + 4.0
	return rows


func desk_rect() -> Rect2:
	var high := DESK_HEAD + chip_rows() * CHIP_ROW + 2.0
	return Rect2(8, 268.0 - high, 464, high)


func mid_high() -> float:
	return desk_rect().position.y - 2.0 - MID_TOP


func ship_rect() -> Rect2:
	return Rect2(8, MID_TOP, SHIP_WIDE, mid_high())


func board_rect() -> Rect2:
	return Rect2(8 + SHIP_WIDE + 3, MID_TOP, 464 - SHIP_WIDE - 3, mid_high())


func par() -> int:
	return Story.par(scene)


## What the scene is scored on: applies since the last rewind.
func score() -> int:
	return since


func at_par() -> bool:
	return score() <= par()


func buttons() -> Array:
	return ["rewind", "send"]


func button_words(button: String) -> String:
	return "Rewind" if button == "rewind" else "APPLY"


## The documents the clipboard holds now.
func docs() -> Array:
	return Judge.docs(scene, cards)


# --- What the player does ----------------------------------------------------

## Puts `card` on the clipboard, or takes it off if it's there. A second chip
## for the same field takes the first one's place.
func toggle(card: String) -> void:
	if busy:
		return
	if cards.has(card):
		cards.erase(card)
		_placed = ""
		Sfx.play(self, "erase")
	else:
		var slot := Judge.slot(card)
		for other: String in cards.duplicate():
			if Judge.slot(other) == slot:
				cards.erase(other)
		cards.append(card)
		_placed = card
		Sfx.play(self, "card")
	_changed()


## Takes the last chip put on back off.
func back() -> void:
	if busy or cards.is_empty():
		return
	cards.pop_back()
	_placed = ""
	Sfx.play(self, "erase")
	_changed()


## Puts the ship back as the scene found it, and the clipboard as it was
## handed over. It costs nothing.
func rewind() -> void:
	if busy or since == 0:
		return
	world = Judge.start(scene)
	since = 0
	cards = (scene.get("start", []) as Array).duplicate()
	_lit = {}
	_placed = ""
	transcript.append(["# rewound: the ship is as we found it", "note"])
	arrived = transcript.size()
	said = ""
	_back = 0
	Sfx.play(self, "rewind")
	queue_redraw()


## Turns the clipboard over: the console behind it, or back.
func flip() -> void:
	view = "console" if view == "clipboard" else "clipboard"
	_back = 0
	Sfx.play(self, "page")
	queue_redraw()


func _changed() -> void:
	said = ""
	view = "clipboard"
	_follow()
	queue_redraw()


## APPLY: the clipboard is handed in, and what Kubernetes says comes back a
## line at a time, then what the scene's watching with.
func send() -> void:
	if busy:
		return
	var before := _pod_states()
	var taken := Judge.take(scene, world, cards)
	last = taken
	commands += 1
	used += 1
	since += 1
	said = ""
	arrived = transcript.size()
	for step: Array in taken.script:
		Judge.log_rows(transcript, str(step[0]), step[1])
	_light(before)
	arrived += 1
	busy = true
	view = "console"
	_back = 0
	_line_clock = 0.0
	Sfx.play(self, "run")
	queue_redraw()


func _pod_states() -> Dictionary:
	var out := {}
	for p: Dictionary in world.get("pods", []):
		out[str(p.name)] = "%s %s" % [p.status, p.ready]
	return out


## Lights the pods the last apply made or changed.
func _light(before: Dictionary) -> void:
	var now := _pod_states()
	for name: String in now:
		if not before.has(name) or str(before[name]) != str(now[name]):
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
	var failed := int((last.get("apply", {}) as Dictionary).get("code", 0)) != 0
	if won:
		_won = true
		Sfx.play(self, "win_scene")
	else:
		busy = false
		fails += 1
		said = Judge.feedback(last, fails - 1)
		note = "Hint: %s" % scene.hint if used >= par() + 2 else ""
		Sfx.play(self, "miss" if failed else "ok")
	sent.emit(won)


# --- Input -------------------------------------------------------------------

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		var item := _item_at(event.position)
		if item != _hover:
			_hover = item
			queue_redraw()
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN] and board_rect().has_point(event.position):
			_wheel(-1 if event.button_index == MOUSE_BUTTON_WHEEL_UP else 1)
			accept_event()
			return
		if event.button_index != MOUSE_BUTTON_LEFT:
			return
		var item := _item_at(event.position)
		_hover = item
		match str(item.get("kind", "")):
			"card":
				focus = int(item.index)
				toggle(str(scene.cards[int(item.index)]))
			"button":
				focus = (scene.cards as Array).size() + int(item.index)
				_press(int(item.index))
			"tab":
				if (int(item.index) == 0) != (view == "clipboard"):
					flip()
		accept_event()


func _wheel(step: int) -> void:
	if view == "clipboard":
		_scroll = clampi(_scroll + step, 0, maxi(0, _yaml_rows().size() - _board_rows()))
	else:
		_back = clampi(_back - step, 0, maxi(0, _console_rows().size() - _board_rows()))
	queue_redraw()


func _unhandled_input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event.is_action_pressed(&"flip"):
		flip()
		get_viewport().set_input_as_handled()
		return
	if busy:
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


## The chip above this one: the nearest in the row over it, or, from the
## top row, the APPLY button.
func _above(card: int) -> int:
	var mine: Rect2 = _card_rects[card]
	var best := -1
	for i in _card_rects.size():
		var other: Rect2 = _card_rects[i]
		if is_equal_approx(other.position.y, mine.position.y - CHIP_ROW):
			if best < 0 or absf(other.get_center().x - mine.get_center().x) < absf((_card_rects[best] as Rect2).get_center().x - mine.get_center().x):
				best = i
	return best if best >= 0 else _card_rects.size() + buttons().size() - 1


func _below(card: int) -> int:
	var mine: Rect2 = _card_rects[card]
	var best := -1
	for i in _card_rects.size():
		var other: Rect2 = _card_rects[i]
		if is_equal_approx(other.position.y, mine.position.y + CHIP_ROW):
			if best < 0 or absf(other.get_center().x - mine.get_center().x) < absf((_card_rects[best] as Rect2).get_center().x - mine.get_center().x):
				best = i
	return best if best >= 0 else card


func _press(button: int) -> void:
	match str(buttons()[button]):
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
	for i in _tab_rects.size():
		if (_tab_rects[i] as Rect2).grow(1).has_point(at):
			return {"kind": "tab", "index": i}
	return {}


# --- Drawing -----------------------------------------------------------------

func _draw() -> void:
	Fit.frame(self)
	_draw_top()
	_draw_brief()
	_draw_ship()
	if view == "clipboard":
		_draw_clipboard()
	else:
		_draw_console()
	_draw_tabs()
	_draw_desk()


func _draw_top() -> void:
	var font := Palette.pixel()
	draw_rect(TOP, Color(Palette.NAVY_DARK, 0.95))
	Fit.begin(TOP, "the top bar")
	Fit.text(self, font, Vector2(8, 10), header, 10, Palette.AMBER_LIGHT)
	var words := "Applies %d   Par %d   Total %d" % [score(), par(), commands]
	var right := Fit.width(font, words, 10)
	Fit.text(self, font, Vector2(472 - right, 10), words, 10, Palette.CREAM)
	Fit.text(self, font, Vector2(472 - right - 14 - Fit.width(font, index_text, 10), 10), index_text, 10, Palette.STEEL_LIGHT)
	Fit.end()


func _draw_brief() -> void:
	Ui.panel(self, BRIEF)
	var who := "coral" if said != "" else str(scene.brief.who)
	var face := Ui.portrait(who)
	if face != null:
		draw_texture_rect(face, Rect2(BRIEF.position.x + 3, BRIEF.position.y + 3, 36, 36), false)
	Fit.begin(BRIEF, "the brief")
	var font := Palette.mono()
	var at := Vector2(BRIEF.position.x + 44, BRIEF.position.y + 11)
	var wide := BRIEF.end.x - at.x - 6
	var words := said if said != "" else str(scene.brief.text)
	# Three lines fit. What Coral has just said comes before the hint; the
	# hint comes before the brief (what's wanted is still on the ship).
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


## What the scene wants, in a box at the foot of the ship. Returns the box.
func _draw_wanted(panel: Rect2) -> Rect2:
	var font := Palette.pixel()
	var wide := panel.size.x - 14
	var rows: Array = []
	for line: String in scene.get("want", []):
		rows.append_array(Fit.wrap_text(font, line, 10, wide))
	var box := Rect2(panel.position.x + 3, panel.end.y - 17 - rows.size() * 10.0, panel.size.x - 6, 14 + rows.size() * 10.0)
	draw_rect(box, Palette.NAVY_DARK)
	draw_rect(box.grow(-1), Palette.STEEL.darkened(0.45))
	Fit.cover(box)
	Fit.begin(box, "what the scene wants")
	Fit.text(self, font, Vector2(box.position.x + 4, box.position.y + 10), "WANTED", 10, Palette.AMBER_LIGHT)
	for i in rows.size():
		Fit.text(self, font, Vector2(box.position.x + 4, box.position.y + 20 + i * 10.0), str(rows[i]), 10, Palette.CREAM)
	Fit.end()
	return box


## The pods on the ship, deck by deck and owner by owner: [deck words,
## closed, [[owner, [pods]]]], with the pods no deck has taken last.
func decks() -> Array:
	var out: Array = []
	var pods: Array = world.get("pods", [])
	for n: Dictionary in world.get("nodes", []):
		var here := pods.filter(func(p: Dictionary) -> bool: return str(p.node) == str(n.name))
		out.append(["%s DECK" % str((n.labels as Dictionary).get("deck", n.name)).to_upper(), bool(n.unschedulable), _owners(here)])
	var waiting := pods.filter(func(p: Dictionary) -> bool: return str(p.node) == "")
	if not waiting.is_empty():
		out.append(["NO DECK FOR THEM", false, _owners(waiting)])
	return out


static func _owners(pods: Array) -> Array:
	var groups := {}
	for p: Dictionary in pods:
		var owner := str(p.owner) if str(p.owner) != "" else str(p.name)
		if not groups.has(owner):
			groups[owner] = []
		groups[owner].append(p)
	var names: Array = groups.keys()
	names.sort()
	var out: Array = []
	for name: String in names:
		var mine: Array = groups[name]
		mine.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a.name) < str(b.name))
		out.append([name, mine])
	return out


## The lines under the decks: the Services and what each has behind it, and
## the notes and the safe.
func ship_notes() -> Array:
	var out: Array = []
	for s: Dictionary in Kube.objects_of(world, "Service"):
		var behind := Kube.endpoints(world, str(s.name)).size()
		out.append("%s: %d %s behind it" % [s.name, behind, "pod" if behind == 1 else "pods"])
	var kept: Array = []
	for kind: String in ["ConfigMap", "Secret"]:
		for o: Dictionary in Kube.objects_of(world, kind):
			kept.append(("note " if kind == "ConfigMap" else "safe ") + str(o.name))
	if not kept.is_empty():
		out.append(", ".join(PackedStringArray(kept)))
	return out


## The ship: each deck, with every pod on it as a porthole beside the name
## of what it belongs to; then the Services, the notes and the safe.
func _draw_ship() -> void:
	var panel := ship_rect()
	Ui.panel(self, panel)
	var pods: Array = world.get("pods", [])
	Fit.begin(panel, "the ship")
	Ui.head(self, panel, "THE SHIP", Palette.STEEL, "%d %s" % [pods.size(), "pod" if pods.size() == 1 else "pods"])
	var wanted := _draw_wanted(panel)
	var font := Palette.pixel()
	var x := panel.position.x + 5
	var wide := panel.size.x - 10
	var y := panel.position.y + 15
	var notes := ship_notes()
	var notes_high := 0.0
	for words: String in notes:
		notes_high += Fit.wrap_text(font, words, 10, wide).size() * 10.0
	var bottom := wanted.position.y - 2.0
	if y + notes_high + 20.0 > bottom:
		notes = []
		notes_high = 0.0
	var limit := bottom - notes_high
	for d: Array in decks():
		if y + 10.0 > limit:
			break
		Fit.text(self, font, Vector2(x, y + 8), str(d[0]), 10, Palette.RUST_LIGHT if bool(d[1]) else Palette.AMBER_LIGHT)
		if bool(d[1]):
			var shut := "closed"
			Fit.text(self, font, Vector2(panel.end.x - 5 - Fit.width(font, shut, 10), y + 8), shut, 10, Palette.RUST_LIGHT)
		y += 10.0
		var groups: Array = d[2]
		if groups.is_empty():
			Fit.text(self, font, Vector2(x + 4, y + 8), "nobody", 10, Palette.NAVY_LIGHT)
			y += 10.0
		for g: Array in groups:
			if y + 10.0 > limit:
				break
			var mine: Array = g[1]
			var px := x + 6.0
			for p: Dictionary in mine:
				var lit: bool = _lit.has(str(p.name)) and _clock - float(_lit[str(p.name)]) < FLASH and not Fit.audit
				Ui.pod(self, Vector2(px, y + 5), str(p.status), bool(p.ready), lit)
				px += 9.0
			Fit.text(self, font, Vector2(px + 1, y + 8), str(g[0]), 10, Palette.CREAM)
			y += 10.0
		y += 2.0
	if pods.is_empty() and y < limit:
		Fit.text(self, font, Vector2(x, y + 8), "No pods aboard.", 10, Palette.NAVY_LIGHT)
	y = limit
	for words: String in notes:
		y += Fit.para(self, font, Vector2(x, y + 8), words, 10, Palette.STEEL_LIGHT, wide, 10) * 10.0
	Fit.end()


## How many rows the clipboard or the console has room for.
func _board_rows() -> int:
	return int((mid_high() - 17.0) / Ui.ROW)


## The clipboard's rows: [text, chip face, document] for each line of YAML,
## broken to the board's width.
func _yaml_rows() -> Array:
	var cols := int((board_rect().size.x - 16) / Fit.width(Palette.mono(), "M", 16))
	var out: Array = []
	var d := docs()
	for i in d.size():
		if i > 0:
			out.append(["---", "", i])
		for line: Array in Kube.yaml([d[i]]):
			var text := str(line[0])
			var indent := text.length() - text.strip_edges(true, false).length()
			var pieces := fold(text, cols)
			for j in pieces.size():
				out.append([pieces[j] if j == 0 else " ".repeat(indent + 4) + pieces[j].strip_edges(), str(line[1]), i])
	return out


## Scrolls the clipboard so the chip that went on last is in view.
func _follow() -> void:
	var rows := _yaml_rows()
	var room := _board_rows()
	if rows.size() <= room:
		_scroll = 0
		return
	var at := -1
	for i in rows.size():
		if _placed != "" and str(rows[i][1]) == _placed:
			at = i
	if at < 0:
		_scroll = clampi(_scroll, 0, rows.size() - room)
		return
	if at < _scroll:
		_scroll = at
	elif at >= _scroll + room:
		_scroll = at - room + 1


## The clipboard: the manifest, as YAML, with the lines the player's chips
## made marked in the colour of the chip.
func _draw_clipboard() -> void:
	var panel := board_rect()
	Ui.paper(self, panel)
	draw_rect(Rect2(panel.position.x + 1, panel.position.y + 1, panel.size.x - 2, 12), Palette.PAPER_DARK)
	# The clip along the top.
	draw_rect(Rect2(panel.get_center().x + 20, panel.position.y - 2, 40, 6), Palette.BRASS)
	draw_rect(Rect2(panel.get_center().x + 24, panel.position.y - 1, 32, 2), Palette.AMBER_LIGHT)
	Fit.begin(panel, "the clipboard")
	var mono := Palette.mono()
	var font := Palette.pixel()
	var name := Kube.FILE
	Fit.text(self, font, Vector2(panel.end.x - 6 - Fit.width(font, name, 10), panel.position.y + 10), name, 10, Palette.DIM)
	var rows := _yaml_rows()
	var room := _board_rows()
	_scroll = clampi(_scroll, 0, maxi(0, rows.size() - room))
	var x := panel.position.x + 10
	var top := panel.position.y + 25
	for i in range(_scroll, mini(rows.size(), _scroll + room)):
		var y := top + (i - _scroll) * Ui.ROW
		var text := str(rows[i][0])
		var face := str(rows[i][1])
		var mine := face != "" and cards.has(face)
		if mine:
			var kind := Ui.card_kind(face)
			draw_rect(Rect2(panel.position.x + 3, y - 9, 3, Ui.ROW - 1), Ui.kind_color(kind, false))
			if face == _placed and _clock < 1e9:
				draw_rect(Rect2(panel.position.x + 7, y - 9, panel.size.x - 12, Ui.ROW - 1), Color(Ui.kind_color(kind, true), 0.35))
		_yaml_line(mono, Vector2(x, y), text, mine)
	if _scroll > 0:
		_more(Vector2(panel.end.x - 8, top - 6), true, _scroll)
	if _scroll + room < rows.size():
		_more(Vector2(panel.end.x - 8, top + (room - 1) * Ui.ROW + 1), false, rows.size() - _scroll - room)
	Fit.end()


## A line of YAML: its key in blue, the rest in ink, or (a line a chip made)
## in the colour of the chip.
func _yaml_line(mono: Font, at: Vector2, text: String, mine: bool) -> void:
	if text == "---":
		Fit.text(self, mono, at, text, 16, Palette.DIM)
		return
	var colon := text.find(":")
	var body := text.strip_edges(true, false)
	var lead := text.length() - body.length()
	if body.begins_with("- "):
		lead += 2
	if colon < 0 or colon < lead:
		Fit.text(self, mono, at, text, 16, Palette.INK)
		return
	var used := Fit.text(self, mono, at, text.left(colon + 1), 16, Palette.BLUE if not mine else Palette.RUST)
	Fit.text(self, mono, at + Vector2(used, 0), text.substr(colon + 1), 16, Palette.INK)


## A little arrow at the board's edge: there's more this way.
func _more(at: Vector2, up: bool, count: int) -> void:
	var tip := at + Vector2(0, -3 if up else 3)
	draw_colored_polygon(PackedVector2Array([tip, at + Vector2(-3, 1 if up else -1), at + Vector2(3, 1 if up else -1)]), Palette.RUST)
	var words := "%d" % count
	Fit.text(self, Palette.pixel(), at + Vector2(-6 - Fit.width(Palette.pixel(), words, 10), 3), words, 10, Palette.RUST)


## A line of the console broken to its width: at a space if there's one
## near the edge, and otherwise wherever the edge falls, as a terminal does.
static func fold(text: String, cols: int) -> PackedStringArray:
	var out := PackedStringArray()
	var rest := text
	while rest.length() > cols:
		var space := rest.rfind(" ", cols)
		if space > cols - 16 and rest.left(space).strip_edges() != "":
			out.append(rest.left(space))
			rest = rest.substr(space + 1)
			continue
		out.append(rest.left(cols))
		rest = rest.substr(cols)
	out.append(rest)
	return out


static func ink(kind: String) -> Color:
	match kind:
		"prompt":
			return Palette.AMBER_LIGHT
		"bad":
			return Palette.RUST_LIGHT
		"note":
			return Palette.GLASS_DIM
	return Palette.GLASS_TEXT


func _console_rows() -> Array:
	var cols := int((board_rect().size.x - 12) / Fit.width(Palette.mono(), "M", 16))
	var rows: Array = []
	var count := transcript.size() if not busy or _won or Fit.audit else arrived
	for i in mini(count, transcript.size()):
		for piece: String in fold(str(transcript[i][0]), cols):
			rows.append([piece, ink(str(transcript[i][1]))])
	if not busy:
		rows.append(["$ kubectl apply -f %s" % Kube.FILE, Palette.GLASS_DIM])
	return rows


## The console: every apply and what Kubernetes said, and what the scene
## watched with, word for word.
func _draw_console() -> void:
	var panel := board_rect()
	Ui.glass(self, panel)
	draw_rect(Rect2(panel.position.x + 1, panel.position.y + 1, panel.size.x - 2, 12), Palette.NAVY_DARK)
	Fit.begin(panel, "the console")
	var mono := Palette.mono()
	var rows := _console_rows()
	var room := _board_rows()
	_back = clampi(_back, 0, maxi(0, rows.size() - room))
	var first := maxi(0, rows.size() - room - _back)
	var x := panel.position.x + 6
	var top := panel.position.y + 25
	for i in range(first, mini(rows.size(), first + room)):
		var y := top + (i - first) * Ui.ROW
		var wide := Fit.text(self, mono, Vector2(x, y), str(rows[i][0]), 16, rows[i][1])
		if not busy and i == rows.size() - 1 and _back == 0 and fmod(_clock, 0.9) < 0.5:
			draw_rect(Rect2(x + wide + 1, y - 8, 5, 9), Palette.AMBER_LIGHT)
	if first > 0:
		_more(Vector2(panel.end.x - 8, top - 6), true, first)
	if _back > 0:
		_more(Vector2(panel.end.x - 8, top + (room - 1) * Ui.ROW + 1), false, _back)
	Fit.end()


## The two tabs along the board's top: the clipboard and the console.
func _draw_tabs() -> void:
	var font := Palette.pixel()
	var names := ["CLIPBOARD", "CONSOLE"]
	var keys := not TouchControls.active
	for i in _tab_rects.size():
		var rect: Rect2 = _tab_rects[i]
		var up := (i == 0) == (view == "clipboard")
		var hot: bool = _hover.get("kind", "") == "tab" and int(_hover.index) == i
		draw_rect(rect, (Palette.RUST if i == 0 else Palette.STEEL) if up else (Palette.NAVY if hot else Palette.NAVY_DARK.lightened(0.1)))
		Fit.begin(rect, "the %s tab" % names[i].to_lower())
		Fit.centred(self, font, rect.get_center().x, rect.end.y - 3, names[i], 10, Palette.CREAM if up or hot else Palette.NAVY_LIGHT)
		Fit.end()
	if keys:
		var rect: Rect2 = _tab_rects[1]
		Fit.begin(board_rect(), "the board's key")
		Fit.text(self, font, Vector2(rect.end.x + 5, rect.end.y - 3), "Tab: turn over", 10, Palette.DIM if view == "clipboard" else Palette.GLASS_DIM)
		Fit.end()


func _draw_desk() -> void:
	var desk := desk_rect()
	Ui.panel(self, desk)
	Fit.begin(desk, "the chips")
	var font := Palette.pixel()
	var label := Fit.text(self, font, Vector2(14, desk.position.y + 11), "CHIPS", 10, Palette.AMBER_LIGHT)
	var count := (scene.get("cards", []) as Array).size()
	var keys := not TouchControls.active
	var names := buttons()
	var room := (_button_rects[0] as Rect2).position.x - 8.0 - (22.0 + label) if not _button_rects.is_empty() else 300.0
	Fit.begin(Rect2(22 + label, desk.position.y + 1, room, 13), "the chips' help")
	Fit.text(self, font, Vector2(22 + label, desk.position.y + 11), _desk_words(), 10, Palette.NAVY_LIGHT if _meaning_of() < 0 else Palette.CREAM)
	Fit.end()
	for i in _button_rects.size():
		var rect: Rect2 = _button_rects[i]
		var hot: bool = (keys and focus == count + i) or (_hover.get("kind", "") == "button" and int(_hover.index) == i)
		var ready := false
		match str(names[i]):
			"send":
				ready = not busy
			"rewind":
				ready = not busy and since > 0
		draw_rect(rect, Palette.AMBER_LIGHT if hot else Palette.NAVY_DARK)
		draw_rect(rect.grow(-1), (Palette.RUST if str(names[i]) == "send" else Palette.STEEL) if ready else Palette.NAVY_DARK.lightened(0.12))
		Fit.centred(self, font, rect.position.x + rect.size.x / 2.0, rect.end.y - 3, button_words(str(names[i])), 10, Palette.CREAM if ready or hot else Palette.NAVY_LIGHT)
	for i in _card_rects.size():
		var card := str(scene.cards[i])
		var hot: bool = (keys and focus == i) or (_hover.get("kind", "") == "card" and int(_hover.index) == i)
		Ui.chip(self, _card_rects[i], card, hot and not busy, cards.has(card))
	Fit.end()


## The chip whose meaning the desk's label row shows: the one under the
## pointer, or the keys' (-1 if none).
func _meaning_of() -> int:
	var count := (scene.get("cards", []) as Array).size()
	if _hover.get("kind", "") == "card":
		return int(_hover.index)
	if not TouchControls.active and focus < count and _hover.is_empty():
		return focus
	return -1


func _desk_words() -> String:
	var card := _meaning_of()
	if card >= 0:
		return Story.meaning(str(scene.cards[card]))
	return help_text()


func help_text() -> String:
	if TouchControls.active:
		return "Tap a chip to put it on, again to take it off."
	return "Enter: on / off.  A: apply.  Z: rewind."
