class_name Prologue
extends RefCounted

## The prologue's pages, as data: ui/intro.gd plays them, tools/voice.py
## reads them aloud, and tests/replay.gd holds their rooms to a real browser.

## The prologue's pages: where it's set, who's there, the line (told by the
## narrator unless `who` says it), the word for it (`term`), and a room laid
## out by a rule (`demo`: the room, its furniture, the chips, and when they
## go on).
static func beats() -> Array:
	var counts := ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]
	var count: String = counts[Story.count()] if Story.count() < counts.size() else str(Story.count())
	var room := {"name": "hall", "w": 150, "h": 64}
	var post := [{"name": "post", "w": 40, "h": 16}, {"name": "parcel", "w": 50, "h": 26}, {"name": "card", "w": 30, "h": 12}]
	return [
		{"bg": "site", "music": "intro", "sound": "rain",
			"text": "Every year, somebody stands in a muddy field in the rain, looks at a drawing, and says: how hard can it be?"},
		{"bg": "site", "who": "hugh", "faces": ["hugh"],
			"text": "\"I'm Hugh Lintel. For twenty years I've watched people build the house of their dreams. And watched the budget, the weather and the glazing go wrong.\""},
		{"bg": "office", "who": "hugh", "faces": ["hugh"],
			"text": "\"Here's the secret of every house, and every web page: it's boxes. A room is a box. A sofa is a box. This page is boxes inside boxes.\"",
			"term": "every part of a web page is a box"},
		{"bg": "office", "who": "hugh", "faces": ["hugh"],
			"demo": {"room": room, "items": post, "chips": [], "at": 0.0},
			"text": "\"Left alone, boxes do what boxes do. They stack, one under another, like the post on the mat.\"",
			"term": "normal flow: boxes stack down the page"},
		{"bg": "office", "who": "hugh", "faces": ["hugh"],
			"demo": {"room": room, "items": post, "chips": ["display: flex"], "at": 2.0},
			"text": "\"Write one rule on the room, display: flex, and the room takes charge. Everything lines up along the wall.\"",
			"term": "CSS: the rules that say where the boxes go"},
		{"bg": "office", "who": "hugh", "faces": ["hugh"],
			"demo": {"room": room, "items": post, "chips": ["display: flex", "justify-content: center", "align-items: center"], "at": 2.0},
			"text": "\"Change the rule, and everything moves at once. Into the middle. Nobody carries a thing.\"",
			"term": "change the rule, and the layout follows"},
		{"bg": "site", "who": "al", "faces": ["al"],
			"text": "\"Big Al, site foreman. Hang on. Nobody carries anything? Then what am I for?\"",
			"say": "[suspicious] Big Al, site foreman. Hang on. Nobody carries anything? [indignant] Then what am I for?"},
		{"bg": "site", "who": "hugh", "faces": ["hugh", "al"],
			"text": "\"Tea, mostly. You never move the furniture, Al. You write the rule, and the house lays itself out.\""},
		{"bg": "title", "music": "title",
			"text": "%s builds, %s clients, and one architect fresh out of college, with a box of chips and no idea what they're in for. That's you." % [count, count.to_lower()]},
		{"bg": "title", "who": "hugh", "faces": ["hugh"],
			"text": "\"Read the client's drawing. Put the rules on the card. Then call the inspector, and sign it off.\"",
			"term": "put chips on the card · match the drawing · sign it off"},
	]


## Every page as it's read aloud, for tools/voice.py: {"who", "text", "say"?}.
static func lines() -> Array:
	var out: Array = []
	for beat: Dictionary in beats():
		var line := {"who": str(beat.get("who", "narrator")), "text": str(beat.text)}
		if beat.has("say"):
			line["say"] = beat.say
		out.append(line)
	return out
