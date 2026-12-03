class_name Story
extends RefCounted

## The script of every episode, from data/episodes.json: the cast, each
## build's talk, its rooms (a brief, the room and the furniture in it, the
## chips on the table, and the card that lays it out the way the client's
## drawing has it), Hugh's pieces to camera, what each chip means in plain
## words, and the stock lines for a card that misses. tests/replay.gd reads
## the same file, and tests/verify_css.ts holds every layout it can make to
## a real browser.

const PATH := "res://data/episodes.json"

static var _data: Dictionary = {}


static func data() -> Dictionary:
	if _data.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(PATH))
		if parsed is Dictionary:
			_data = parsed
		else:
			push_error("data/episodes.json is missing or malformed")
	return _data


static func episodes() -> Array:
	return data().get("episodes", [])


static func count() -> int:
	return episodes().size()


static func episode(id: int) -> Dictionary:
	for e: Dictionary in episodes():
		if int(e.id) == id:
			return e
	return {}


static func name_of(who: String) -> String:
	return str((data().get("cast", {}) as Dictionary).get(who, {}).get("name", who.capitalize()))


static func stock(section: String) -> Array:
	return (data().get("stock", {}) as Dictionary).get(section, [])


static func card(id: String) -> Dictionary:
	var c: Dictionary = (data().get("cards", {}) as Dictionary).get(id, {})
	if c.is_empty():
		return c
	var out := c.duplicate()
	out["id"] = id
	return out


## Why a card can't be signed off.
static func error_text(why: String) -> String:
	return str((data().get("errors", {}) as Dictionary).get(why, "That card can't be signed off."))


## What a chip means, in plain words: its own entry in the glossary, or its
## property's.
static func meaning(chip: String) -> String:
	var glossary: Dictionary = data().get("glossary", {})
	var decl := Css.declaration(chip)
	if glossary.has(decl):
		return str(glossary[decl])
	return str(glossary.get(str(Css.chip(chip).prop), ""))


## The fewest chips a room can be laid out with: its written solution's.
## tests/replay.gd proves nothing with fewer works.
static func par(scene: Dictionary) -> int:
	return (scene.get("solution", []) as Array).size()


## What a chip costs, in thousands of pounds.
const PRICE := 25


## A room's budget, in thousands of pounds: what its fewest chips cost.
static func budget(scene: Dictionary) -> int:
	return par(scene) * PRICE


## Thousands of pounds, as the programme says them: £75k.
static func money(thousands: int) -> String:
	return "£%dk" % thousands


## Every line of dialogue in the episodes, in order: {"who", "text"}.
static func spoken_lines() -> Array:
	var out: Array = []
	for e: Dictionary in episodes():
		for line: Dictionary in e.get("intro", []):
			out.append(line)
		for s: Dictionary in e.get("scenes", []):
			out.append(s.brief)
			if s.has("after"):
				out.append(s.after)
		for line: Dictionary in e.get("outro", []):
			out.append(line)
	return out
