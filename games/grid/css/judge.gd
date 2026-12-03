class_name Judge
extends RefCounted

## Holds a card up against the client's drawing. The drawing is where the
## scene's own solution puts every piece of furniture; a card wins if the
## browser (Css) puts every piece in the same place at the same size. If it
## doesn't, the judge says which piece is out first, and how: through a
## wall, the wrong size, or in the wrong spot.

## How far a piece may be from the drawing, in CSS pixels.
const NEAR := 0.5

static var _goals: Dictionary = {}


## Where the drawing has every piece: the scene's solution, laid out.
static func goal(scene: Dictionary) -> Array:
	var key := str(scene.get("id", "")) + JSON.stringify(scene.get("solution", []))
	if not _goals.has(key):
		_goals[key] = Css.layout(scene.room, scene.items, scene.solution)
	return _goals[key]


static func same(a: Rect2, b: Rect2) -> bool:
	return absf(a.position.x - b.position.x) <= NEAR and absf(a.position.y - b.position.y) <= NEAR \
		and absf(a.size.x - b.size.x) <= NEAR and absf(a.size.y - b.size.y) <= NEAR


static func outside(room: Dictionary, r: Rect2) -> bool:
	return r.position.x < -NEAR or r.position.y < -NEAR or r.end.x > float(room.w) + NEAR or r.end.y > float(room.h) + NEAR


## {"rects", "goal", "matched" (a bool each), "right", "won"} and, for a
## miss, "why" ("overflow", "size" or "place"), "piece", "want" and "got";
## or {"refused": why} for a card that can't be signed off.
static func judge(scene: Dictionary, chips: Array) -> Dictionary:
	if chips.is_empty():
		return {"refused": "empty"}
	return look(scene, chips)


## The same, for any card, an empty one too (the browser's defaults).
static func look(scene: Dictionary, chips: Array) -> Dictionary:
	var got := Css.layout(scene.room, scene.items, chips)
	var want := goal(scene)
	var matched: Array = []
	var right := 0
	var first := -1
	for i in got.size():
		var ok := same(got[i], want[i])
		matched.append(ok)
		if ok:
			right += 1
		elif first < 0:
			first = i
	var out := {"rects": got, "goal": want, "matched": matched, "right": right, "total": got.size(), "won": first < 0}
	if first >= 0:
		var g: Rect2 = got[first]
		var w: Rect2 = want[first]
		out["piece"] = str(scene.items[first].name)
		out["got"] = size_text(g.size)
		out["want"] = size_text(w.size)
		if outside(scene.room, g):
			out["why"] = "overflow"
		elif absf(g.size.x - w.size.x) > NEAR or absf(g.size.y - w.size.y) > NEAR:
			out["why"] = "size"
		else:
			out["why"] = "place"
	return out


static func number(v: float) -> String:
	if absf(v - roundf(v)) < 0.05:
		return str(int(roundf(v)))
	return "%.1f" % v


static func size_text(s: Vector2) -> String:
	return "%s by %s" % [number(s.x), number(s.y)]


## A stock line with the take's blanks filled in.
static func fill(template: String, take: Dictionary) -> String:
	return template.replace("{piece}", str(take.get("piece", ""))).replace("{right}", str(take.get("right", 0))) \
		.replace("{total}", str(take.get("total", 0))).replace("{want}", str(take.get("want", ""))).replace("{got}", str(take.get("got", "")))


## Every card a table of chips can make: none or one chip for each thing
## the chips set (a second chip for the same thing replaces the first).
static func cards(chips: Array) -> Array:
	var slots: Array = []
	for text: String in chips:
		var placed := false
		for slot: Array in slots:
			if Css.same_slot(slot[0], text):
				slot.append(text)
				placed = true
				break
		if not placed:
			slots.append([text])
	var out: Array = [[]]
	for slot: Array in slots:
		var next: Array = []
		for card: Array in out:
			next.append(card)
			for text: String in slot:
				next.append(card + [text])
		out = next
	return out
