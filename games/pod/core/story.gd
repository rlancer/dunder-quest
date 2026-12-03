class_name Story
extends RefCounted

## The script of every episode, from data/episodes.json: the cast, the
## images there are and the ship's decks, each episode's talk, its scenes (a
## brief, the ship as it starts, the clipboard's documents, the chips on the
## desk, what the scene wants, and the manifest that gets it), the lesson
## cards, what each chip means in plain words, and Coral's stock lines for a
## manifest that misses. tests/replay.gd reads the same file, and
## tests/verify_k8s.ts holds every manifest it can make to a real cluster.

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


## What a chip on the desk means, in plain words.
static func meaning(face: String) -> String:
	var glossary: Dictionary = data().get("glossary", {})
	var c := Kube.chip(face)
	var text := str(glossary.get(str(c[0]), ""))
	if text.contains("%s"):
		text = text % flatten(c[1])
	return text


static func flatten(value: Variant) -> String:
	return Kube.flow(value)


## The fewest applies a scene can be done in: its written solution's.
## tests/replay.gd proves nothing shorter works.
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
