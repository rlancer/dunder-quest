class_name Builder
extends Control

## The drawing board: the client's brief and the room's budget along the
## top, the stylesheet on the left (made from the chips along
## the foot), and on the right the plan, with the client's drawing in
## dashed pencil and the furniture wherever the stylesheet puts it, laid
## out again the moment a chip goes on or comes off.
##
## Nothing says how close the card is: the player holds the plan up to the
## drawing by eye. Signing it off calls the inspector: if every piece is
## where the drawing has it, the room is done. If not, Hugh says which
## piece is out and how. Every inspection counts, and a card with nothing
## on it can't be signed.
##
## Every chip costs money, and the budget is what the fewest chips cost
## (par). Going over it doesn't stop the build, but it loses the star, and
## Hugh says so the moment it happens.
##
## Mouse and touch: tap a chip to put it on the card (a second chip for the
## same thing takes the first one's place, as the later of two declarations
## wins in CSS), tap a line on the card to take it off, tap Sign off. Keys:
## arrows pick a chip, Enter puts it on or takes it off, Backspace takes
## the last one off, S signs off.

signal sent(won: bool)

const TOP := Rect2(0, 0, 480, 15)
const BRIEF := Rect2(8, 16, 464, 40)
const WANT := Rect2(370, 19, 99, 34)
const CARD := Rect2(8, 58, 236, 140)
const PLAN := Rect2(247, 58, 225, 140)
const PLAN_AREA := Rect2(249, 72, 221, 124)
const DESK := Rect2(8, 200, 464, 67)
const CHIPS := Rect2(14, 216, 452, 50)
const FIRST_ROW := 81.0
const ROWS := 10
## Seconds the inspector takes over a card.
const INSPECT := 0.7
const BUTTONS := ["back", "clear", "sign"]
const BUTTON_RECTS := [Rect2(302, 202, 34, 12), Rect2(338, 202, 38, 12), Rect2(378, 202, 88, 12)]
const BUTTON_WORDS := ["Back", "Clear", "SIGN OFF"]

var scene: Dictionary = {}
## The chips on the card, in the order they went on.
var chips: Array = []
## Which chip (or, past the chips, which button) the keys are on.
var focus: int = 0
## The furniture as the card lays it out now: Judge.judge without the verdict.
var laid: Dictionary = {}
## True while the inspector is looking, or once the room's done.
var busy: bool = false
## Inspections that failed on this room.
var fails: int = 0
## What Hugh has to say about the last inspection (or a card that can't be
## signed). While it's empty the brief shows; it clears when the card changes.
var said: String = ""
## The hint, once two inspections have failed. It stays.
var note: String = ""
var header: String = ""
var index_text: String = ""
## Inspections so far in the whole build, for the top bar.
var takes: int = 0
## The bot sets this: the inspector is instant.
var instant: bool = false

var _clock: float = 0.0
var _inspect_clock: float = 0.0
var _hover: Dictionary = {}
var _chip_rects: Array = []
var _card_rows: Array = []
var _won: bool = false
## Whether the card is over budget, and how many times Hugh has said so.
var _over: bool = false
var _budget_lines: int = 0


func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP


func setup(s: Dictionary, build_header: String, which: String, build_takes: int) -> void:
	scene = s
	header = build_header
	index_text = which
	takes = build_takes
	chips = []
	focus = 0
	fails = 0
	busy = false
	_won = false
	_over = false
	_hover = {}
	said = ""
	note = ""
	Voice.say(s.brief)
	_chip_rects = []
	var x := CHIPS.position.x
	var y := CHIPS.position.y
	for chip: String in s.chips:
		var w := Ui.chip_width(chip)
		if x + w > CHIPS.end.x:
			x = CHIPS.position.x
			y += 17.0
		_chip_rects.append(Rect2(x, y, w, 16))
		x += w + 4.0
	_changed()


func par() -> int:
	return Story.par(scene)


# --- What the player does ----------------------------------------------------

## Puts `chip` on the card, or takes it off if it's there. A chip for
## something already on the card takes that one's place.
func toggle(chip: String) -> void:
	if busy:
		return
	if chips.has(chip):
		chips.erase(chip)
		Sfx.play(self, "erase")
	else:
		for other: String in chips.duplicate():
			if Css.same_slot(other, chip):
				chips.erase(other)
		chips.append(chip)
		Sfx.play(self, "card")
	_changed()


## Takes the last chip put on back off.
func back() -> void:
	if busy or chips.is_empty():
		return
	chips.pop_back()
	Sfx.play(self, "erase")
	_changed()


func clear() -> void:
	if busy or chips.is_empty():
		return
	chips = []
	Sfx.play(self, "erase")
	_changed()


func _changed() -> void:
	var was_over := _over
	_over = chips.size() > par()
	said = ""
	if _over and not was_over:
		var lines := Story.stock("budget")
		if not lines.is_empty():
			said = str(lines[_budget_lines % lines.size()])
			_budget_lines += 1
	laid = Judge.look(scene, chips)
	queue_redraw()


## What the chips on the card cost, and what the room's budget is, in
## thousands of pounds.
func spent() -> int:
	return chips.size() * Story.PRICE


func budget() -> int:
	return Story.budget(scene)


## How many pieces are where the drawing has them, right now.
func right() -> int:
	return int(laid.get("right", 0))


## Sign off: the inspector looks the room over. A card with nothing on it
## can't be signed, and costs nothing; Hugh says why.
func sign_off() -> void:
	if busy:
		return
	var take := Judge.judge(scene, chips)
	if take.has("refused"):
		said = Story.error_text(str(take.refused))
		Sfx.play(self, "buzz")
		queue_redraw()
		return
	laid = take
	busy = true
	_inspect_clock = 0.0
	takes += 1
	said = ""
	Sfx.play(self, "stamp")
	queue_redraw()


func _process(delta: float) -> void:
	_clock += delta
	if busy and not _won:
		_inspect_clock += delta
		if instant or _inspect_clock >= INSPECT:
			_finish()
	queue_redraw()


func _finish() -> void:
	var won := bool(laid.get("won", false))
	if won:
		_won = true
		Sfx.play(self, "applause")
	else:
		busy = false
		fails += 1
		said = feedback()
		note = "Hint: %s" % scene.hint if fails >= 2 else ""
		Sfx.play(self, "miss")
	sent.emit(won)


## What Hugh says about an inspection that failed.
func feedback() -> String:
	var lines := Story.stock(str(laid.get("why", "")))
	if lines.is_empty():
		return ""
	return Judge.fill(str(lines[(fails - 1) % lines.size()]), laid)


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
			"chip":
				focus = int(item.index)
				toggle(str(scene.chips[int(item.index)]))
			"line":
				if not busy:
					chips.erase(str(item.chip))
					Sfx.play(self, "erase")
					_changed()
			"button":
				focus = (scene.chips as Array).size() + int(item.index)
				_press(int(item.index))
		accept_event()


func _unhandled_input(event: InputEvent) -> void:
	if not is_visible_in_tree() or busy:
		return
	var count := (scene.get("chips", []) as Array).size()
	if event.is_action_pressed(&"move_right", true):
		focus = (focus + 1) % (count + BUTTONS.size())
	elif event.is_action_pressed(&"move_left", true):
		focus = (focus - 1 + count + BUTTONS.size()) % (count + BUTTONS.size())
	elif event.is_action_pressed(&"move_up"):
		focus = count + 2 if focus < count else focus
	elif event.is_action_pressed(&"move_down"):
		focus = 0 if focus >= count else focus
	elif event.is_action_pressed(&"confirm"):
		if focus < count:
			toggle(str(scene.chips[focus]))
		else:
			_press(focus - count)
	elif event.is_action_pressed(&"erase", true):
		back()
	elif event.is_action_pressed(&"send"):
		sign_off()
	else:
		return
	_hover = {}
	get_viewport().set_input_as_handled()
	queue_redraw()


func _press(button: int) -> void:
	match BUTTONS[button]:
		"back":
			back()
		"clear":
			clear()
		"sign":
			sign_off()


func _item_at(at: Vector2) -> Dictionary:
	for i in _chip_rects.size():
		if (_chip_rects[i] as Rect2).grow(2).has_point(at):
			return {"kind": "chip", "index": i}
	for i in BUTTON_RECTS.size():
		if (BUTTON_RECTS[i] as Rect2).grow(1).has_point(at):
			return {"kind": "button", "index": i}
	for row: Array in _card_rows:
		if (row[0] as Rect2).has_point(at) and str(row[1]) != "":
			return {"kind": "line", "chip": str(row[1])}
	return {}


# --- Drawing -----------------------------------------------------------------

func _draw() -> void:
	Fit.frame(self)
	_draw_top()
	_draw_brief()
	_draw_card()
	_draw_plan()
	_draw_desk()


func _draw_top() -> void:
	var font := Palette.pixel()
	draw_rect(TOP, Color(Palette.SLATE_DARK, 0.95))
	Fit.begin(TOP, "the top bar")
	Fit.text(self, font, Vector2(8, 11), header, 10, Palette.ORANGE_LIGHT)
	var right_words := "Inspections %d   Chips %d of %d" % [takes, chips.size(), par()]
	Fit.text(self, font, Vector2(472 - Fit.width(font, right_words, 10), 11), right_words, 10, Palette.CREAM)
	var left_end := 8.0 + Fit.width(font, header, 10)
	var right_start := 472.0 - Fit.width(font, right_words, 10)
	Fit.centred(self, font, (left_end + right_start) / 2.0, 11, index_text, 10, Palette.CREAM)
	Fit.end()


func _draw_brief() -> void:
	Ui.panel(self, BRIEF)
	var who := "hugh" if said != "" or (busy and not _won) else str(scene.brief.who)
	var face := Ui.portrait(who)
	if face != null:
		draw_texture_rect(face, Rect2(BRIEF.position.x + 3, BRIEF.position.y + 3, 34, 34), false)
	Fit.begin(BRIEF, "the brief")
	var font := Palette.mono()
	var at := Vector2(BRIEF.position.x + 42, BRIEF.position.y + 11)
	var wide := WANT.position.x - at.x - 6
	var words := said if said != "" else str(scene.brief.text)
	if busy and not _won:
		words = "The inspector looks it over..."
	# Three lines fit. If the hint won't go under the words, it goes instead.
	var hint_lines := Fit.wrap_text(font, note, 16, wide).size() if note != "" else 0
	if hint_lines > 0 and Fit.wrap_text(font, words, 16, wide).size() + hint_lines > 3:
		words = ""
	var used := Fit.para(self, font, at, words, 16, Palette.CREAM, wide, 12) if words != "" else 0
	if note != "" and not busy:
		Fit.para(self, font, at + Vector2(0, used * 12), note, 16, Palette.ORANGE_LIGHT, wide, 12)
	Fit.end()
	# The budget: what the card costs, against what the fewest chips cost.
	var over := spent() > budget()
	draw_rect(WANT, Palette.SLATE_DARK)
	draw_rect(WANT.grow(-1), Palette.RED if over else Palette.BLUE)
	Fit.cover(WANT)
	Fit.begin(WANT, "the budget")
	Fit.centred(self, Palette.pixel(), WANT.get_center().x, WANT.position.y + 11, "BUDGET %s" % Story.money(budget()), 10, Palette.CREAM)
	Fit.centred(self, Palette.mono(), WANT.get_center().x, WANT.position.y + 23, "spent %s" % Story.money(spent()), 16, Palette.ORANGE_LIGHT if not over else Palette.CREAM)
	Fit.centred(self, Palette.pixel(), WANT.get_center().x, WANT.position.y + 32, "OVER BUDGET" if over else "%s a chip" % Story.money(Story.PRICE), 10, Palette.CREAM)
	Fit.end()


## The stylesheet as it stands, as rows: [text, colour, chip it's from
## (or ""), struck through]. The room's rule always shows, with what the
## room was given in grey (struck through where a chip overrides it); each
## piece of furniture's rule shows once a chip is on it, on one line if it
## has one declaration. Every piece's own size is on the plan, not here.
func card_lines() -> Array:
	var room: Dictionary = scene.room
	var lines: Array = []
	var room_chips: Array = []
	var by_class := {}
	var classes: Array = []
	for chip: String in chips:
		var sel := str(Css.chip(chip).sel)
		if sel == "":
			room_chips.append(chip)
		else:
			if not by_class.has(sel):
				by_class[sel] = []
			by_class[sel].append(chip)
	for name: String in Css.classes(room, scene.items):
		if by_class.has(name):
			classes.append(name)
	lines.append([".%s {  /* %d by %d */" % [room.name, int(room.w), int(room.h)], Palette.INK, "", false])
	var given: Dictionary = room.get("style", {})
	for prop: String in given:
		var decl := "%s: %s" % [prop, given[prop]]
		var struck := false
		for chip: String in room_chips:
			if Css.same_slot(decl, chip):
				struck = true
		lines.append(["  %s;" % decl, Palette.DIM, "", struck])
	for chip: String in room_chips:
		lines.append(["  %s;" % Css.declaration(chip), Palette.GREEN if Css.chip(chip).prop != "display" else Palette.RED, chip, false])
	lines.append(["}", Palette.INK, "", false])
	for name: String in classes:
		var mine: Array = by_class[name]
		var color := Palette.piece(name).darkened(0.35)
		if mine.size() == 1:
			lines.append([".%s { %s; }" % [name, Css.declaration(mine[0])], color, mine[0], false])
			continue
		lines.append([".%s {" % name, color, "", false])
		for chip: String in mine:
			lines.append(["  %s;" % Css.declaration(chip), color, chip, false])
		lines.append(["}", color, "", false])
	return lines


## A panel's lines, wrapped to its width, from the first row down. Returns
## the rows as drawn: [Rect2, the chip it's from].
func _rows(rect: Rect2, lines: Array) -> Array:
	var font := Palette.mono()
	var wide := rect.size.x - 12
	var rows: Array = []
	for line: Array in lines:
		var rest := str(line[0])
		var first := true
		while rest != "":
			var cut := rest.length()
			while cut > 1 and Fit.width(font, rest.left(cut), 16) > wide:
				cut -= 1
			# Break at a space, where there is one.
			if cut < rest.length() and rest.left(cut).rfind(" ") > 2:
				cut = rest.left(cut).rfind(" ") + 1
			rows.append([rest.left(cut) if first else "    " + rest.left(cut).strip_edges(), line[1], line[2], line[3]])
			rest = rest.substr(cut)
			first = false
	var drawn: Array = []
	for i in rows.size():
		var y := FIRST_ROW + i * Ui.ROW
		if i == ROWS - 1 and rows.size() > ROWS:
			Fit.text(self, font, Vector2(rect.position.x + 6, y), "+ %d more lines" % (rows.size() - i), 16, Palette.DIM)
			break
		var w := Fit.text(self, font, Vector2(rect.position.x + 6, y), str(rows[i][0]), 16, rows[i][1])
		if bool(rows[i][3]):
			var indent := Fit.width(font, "  ", 16)
			draw_rect(Rect2(rect.position.x + 6 + indent, y - 4, w - indent - 4, 1), Palette.RED)
		drawn.append([Rect2(rect.position.x + 2, y - 9, rect.size.x - 4, Ui.ROW), str(rows[i][2])])
	return drawn


## The stylesheet, as it stands.
func _draw_card() -> void:
	Ui.paper(self, CARD)
	Fit.begin(CARD, "the stylesheet")
	Ui.head(self, CARD, "STYLESHEET", Palette.RED, "tap a line to take it off" if TouchControls.active and not chips.is_empty() else "")
	_card_rows = _rows(CARD, card_lines())
	if chips.is_empty():
		Fit.para(self, Palette.mono(), Vector2(CARD.position.x + 6, FIRST_ROW + Ui.ROW * _card_rows.size() + 6), "Put chips on: rules for the room, and for the furniture in it.", 16, Palette.DIM, CARD.size.x - 12, Ui.ROW)
	Fit.end()


## The plan: the room, the drawing, and the furniture where the card puts it.
func _draw_plan() -> void:
	Ui.board(self, PLAN)
	Fit.begin(PLAN, "the plan")
	Ui.head(self, PLAN, "THE PLAN", Palette.BLUE_DARK, "dashed: the drawing")
	Fit.end()
	var rects: Array = laid.get("rects", [])
	# Which pieces match shows only once the room's signed off: until then,
	# the player holds the plan up to the drawing by eye.
	Plan.draw(self, PLAN_AREA, scene.room, scene.items, rects, Judge.goal(scene), laid.get("matched", []) if _won else [], "the plan", not (busy and not _won))
	if busy and not _won:
		# The inspector's stamp, coming down.
		var t := clampf(_inspect_clock / INSPECT, 0.0, 1.0) if not Fit.audit else 1.0
		var stamp := Rect2(PLAN.get_center() - Vector2(40, 12), Vector2(80, 24))
		draw_rect(stamp, Color(Palette.RED, 0.85 * t), false, 2.0)
		Fit.begin(stamp, "the inspector's stamp")
		Fit.centred(self, Palette.titles(), stamp.get_center().x, stamp.end.y - 7, "INSPECTING", 11, Color(Palette.RED, t))
		Fit.end()


func _draw_desk() -> void:
	Ui.panel(self, DESK)
	Fit.begin(DESK, "the chips")
	Fit.text(self, Palette.titles(), Vector2(14, 212), "CHIPS", 11, Palette.ORANGE_LIGHT)
	_draw_meaning()
	var count := (scene.get("chips", []) as Array).size()
	var keys := not TouchControls.active
	for i in BUTTON_RECTS.size():
		var rect: Rect2 = BUTTON_RECTS[i]
		var hot: bool = (keys and focus == count + i) or (_hover.get("kind", "") == "button" and int(_hover.index) == i)
		var ready: bool = BUTTONS[i] == "sign" and not busy and not chips.is_empty()
		draw_rect(rect, Palette.ORANGE_LIGHT if hot else Palette.SLATE_DARK)
		draw_rect(rect.grow(-1), Palette.ORANGE if ready else Palette.SLATE_DARK.lightened(0.12))
		Fit.centred(self, Palette.pixel(), rect.position.x + rect.size.x / 2.0, rect.end.y - 3, str(BUTTON_WORDS[i]), 10, Palette.INK if ready else (Palette.CREAM if hot else Palette.SLATE_LIGHT))
	for i in _chip_rects.size():
		var chip := str(scene.chips[i])
		var hot: bool = (keys and focus == i) or (_hover.get("kind", "") == "chip" and int(_hover.index) == i)
		Ui.chip(self, _chip_rects[i], chip, hot and not busy, chips.has(chip))
	if not _chip_rects.is_empty() and (_chip_rects[-1] as Rect2).end.y < 250:
		Fit.text(self, Palette.pixel(), Vector2(14, 262), help_text(), 10, Palette.SLATE_LIGHT)
	Fit.end()


static func help_text() -> String:
	if TouchControls.active:
		return "Tap a chip to put it on the card, a line to take it off. Then Sign off."
	return "Arrows pick a chip. Enter puts it on. Backspace: back. S signs it off."


## Beside CHIPS: what the chip under the pointer (or the keys) means.
func _draw_meaning() -> void:
	var count := (scene.get("chips", []) as Array).size()
	var chip := -1
	if _hover.get("kind", "") == "chip":
		chip = int(_hover.index)
	elif not TouchControls.active and focus < count:
		chip = focus
	if chip < 0 or chip >= count:
		return
	Fit.text(self, Palette.pixel(), Vector2(56, 211), Story.meaning(str(scene.chips[chip])), 10, Palette.CREAM)
