class_name Story
extends RefCounted

## The script of every episode, from data/episodes.json: the cast, the
## images in the Crate's hold (each one's files, settings and programs),
## each episode's talk, its scenes (a brief, the dock as it starts, the cards
## on the table, what the scene wants, and the commands that get it), the
## Docker's lesson cards, what each card means in plain words, and the stock
## lines for a command that misses. tests/replay.gd reads the same file, and
## tests/verify_docker.ts holds every command it can make to a real Docker.

const PATH := "res://data/episodes.json"

static var _data: Dictionary = {}
static var _programs: Dictionary = {}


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


## The images in the hold for a scene: its episode's.
static func hold_of(scene: Dictionary) -> Array:
	for e: Dictionary in episodes():
		if (e.get("scenes", []) as Array).has(scene):
			return e.get("hold", [])
	return (data().get("images", {}) as Dictionary).keys()


## Every program a box can run: busybox's, and each image's own.
static func programs() -> Dictionary:
	if _programs.is_empty():
		for name: String in Docker.BUILTINS:
			_programs[name] = true
		var images: Dictionary = data().get("images", {})
		for image: String in images:
			for name: String in (images[image].get("programs", {}) as Dictionary):
				_programs[name] = true
	return _programs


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


## Why a line can't be run.
static func error_text(why: String) -> String:
	return str((data().get("errors", {}) as Dictionary).get(why, "That line can't go."))


## What a card on the table means, in plain words.
static func meaning(card: String) -> String:
	var glossary: Dictionary = data().get("glossary", {})
	if glossary.has(card):
		return str(glossary[card])
	var first := card.get_slice(" ", 0)
	if glossary.has(first):
		return str(glossary[first])
	if card.begins_with("localhost"):
		return str(glossary.get("address", "")) % card.get_slice(":", 1)
	var images: Dictionary = data().get("images", {})
	if images.has(card):
		return str(glossary.get("image", "%s")) % images[card].get("about", "")
	return str(glossary.get("name", ""))


static func is_build(scene: Dictionary) -> bool:
	return str(scene.get("mode", "run")) == "build"


## The fewest commands a scene can be done in (or, for a Dockerfile, the
## fewest lines): its written solution's. tests/replay.gd proves nothing
## shorter works.
static func par(scene: Dictionary) -> int:
	return (scene.get("solution", []) as Array).size()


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
