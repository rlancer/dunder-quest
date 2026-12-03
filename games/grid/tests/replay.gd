extends SceneTree

## Holds data/episodes.json to the game's CSS, without opening a window:
##
## - every room's written solution lays it out the way the drawing has it
##   (the drawing is that solution's layout), using only chips on its table,
##   every one of which is real CSS the game lays out;
## - nothing with fewer chips does: every card the room's chips can make is
##   laid out, so "par" on screen is the true fewest;
## - the drawing keeps every piece inside the room, and no chip asks for a
##   layout the game doesn't model;
## - every miss has something said about it, every chip has a meaning in
##   plain words, every room has a brief and a hint, and every one of
##   Hugh's pieces to camera has a demonstration.
##
## Then it writes tests/out/layouts.json: every one of those layouts (and
## every demonstration's, the prologue's too), each with its stylesheet as
## the game writes it and where the game puts every box. tests/verify_css.ts
## opens each in a real browser and demands the same.
##
##     godot --headless --path . --script res://tests/replay.gd

const OUT := "res://tests/out/layouts.json"

var _problems: PackedStringArray = []
var _laid: int = 0


func _init() -> void:
	var dump: Array = []
	var scenes := 0
	for line: Dictionary in Story.spoken_lines():
		_expect(Story.data().cast.has(str(line.who)), "nobody in the cast is called %s" % line.who)
	for e: Dictionary in Story.episodes():
		for key: String in ["title", "lesson", "place", "music", "intro", "scenes", "outro"]:
			_expect(e.has(key), "episode %s has no %s" % [e.get("id", "?"), key])
		for scene: Dictionary in e.get("scenes", []):
			scenes += 1
			if scene.has("card"):
				_expect(Story.data().cards.has(str(scene.card)), "%s: no card called %s" % [scene.id, scene.card])
			dump.append_array(_scene(scene))
	for id: String in Story.data().get("cards", {}):
		var card := Story.card(id)
		for key: String in ["title", "text", "demo"]:
			_expect(card.has(key), "card %s has no %s" % [id, key])
		var demo: Dictionary = card.demo
		_expect(float(demo.room.w) <= Plan.DEMO.x and float(demo.room.h) <= Plan.DEMO.y, "card %s: its room is too big to draw on the card" % id)
		for chip: String in demo.chips:
			_expect(Css.valid(chip), "card %s: %s isn't CSS the game lays out" % [id, chip])
		dump.append(_entry("card " + id, demo.room, demo.items, demo.chips))
	for beat: Dictionary in Prologue.beats():
		if beat.has("demo"):
			var demo: Dictionary = beat.demo
			dump.append(_entry("prologue", demo.room, demo.items, demo.chips))
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT.get_base_dir()))
	FileAccess.open(OUT.get_base_dir() + "/.gdignore", FileAccess.WRITE).close()
	var file := FileAccess.open(OUT, FileAccess.WRITE)
	file.store_string(JSON.stringify(dump, "", false))
	file.close()
	for line in _problems:
		print("PROBLEM ", line)
	print("REPLAY result=%s rooms=%d layouts=%d" % ["ok" if _problems.is_empty() else "FAIL %d" % _problems.size(), scenes, _laid])
	quit(0 if _problems.is_empty() else 1)


func _expect(ok: bool, what: String) -> void:
	if not ok and not _problems.has(what):
		_problems.append(what)


func _entry(id: String, room: Dictionary, items: Array, chips: Array) -> Dictionary:
	_laid += 1
	var rects: Array = []
	for r: Rect2 in Css.layout(room, items, chips):
		rects.append([r.position.x, r.position.y, r.size.x, r.size.y])
	_expect(Css.unsupported == "", "%s: %s asks for %s" % [id, chips, Css.unsupported])
	return {"id": id, "room": room, "items": items, "chips": chips, "css": Css.stylesheet(room, items, chips), "rects": rects}


func _scene(scene: Dictionary) -> Array:
	var id := str(scene.id)
	for key: String in ["brief", "hint", "room", "items", "chips", "solution"]:
		_expect(scene.has(key), "%s has no %s" % [id, key])
	_expect(float(scene.room.w) <= Plan.ROOM.x and float(scene.room.h) <= Plan.ROOM.y, "%s: the room is too big for the plan" % id)
	var names := Css.classes(scene.room, scene.items)
	for chip: String in scene.chips:
		_expect(Css.valid(chip), "%s: %s isn't CSS the game lays out" % [id, chip])
		_expect(Story.meaning(chip) != "", "%s: the chip %s means nothing in the glossary" % [id, chip])
		var sel := str(Css.chip(chip).sel)
		_expect(sel == "" or names.has(sel), "%s: the chip %s is for a box that isn't in the room" % [id, chip])
	for chip: String in scene.solution:
		_expect((scene.chips as Array).has(chip), "%s: its solution uses %s, which isn't on the table" % [id, chip])
	for i in scene.solution.size():
		for j in range(i + 1, scene.solution.size()):
			_expect(not Css.same_slot(scene.solution[i], scene.solution[j]), "%s: its solution sets the same thing twice" % id)
	for r: Rect2 in Judge.goal(scene):
		_expect(not Judge.outside(scene.room, r), "%s: the drawing has a piece outside the room" % id)
	var won := Judge.judge(scene, scene.solution)
	_expect(bool(won.get("won", false)), "%s: its own solution doesn't match the drawing" % id)
	var par := Story.par(scene)
	var out: Array = []
	var misses := 0
	for card: Array in Judge.cards(scene.chips):
		out.append(_entry(id, scene.room, scene.items, card))
		var take := Judge.judge(scene, card)
		if take.has("refused"):
			continue
		if bool(take.won):
			_expect(card.size() >= par, "%s: %s matches the drawing with fewer chips than its solution" % [id, card])
			continue
		misses += 1
		var said := Story.stock(str(take.why))
		_expect(not said.is_empty(), "%s: nothing to say about a miss of the kind \"%s\"" % [id, take.why])
		for template: String in said:
			_expect(not Judge.fill(template, take).contains("{"), "%s: an unfilled blank in \"%s\"" % [id, template])
	_expect(misses > 0, "%s: every card its chips make matches the drawing" % id)
	return out
