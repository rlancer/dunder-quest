extends SceneTree

## Holds data/episodes.json to the game's Kubernetes, without opening a window:
##
## - every scene's written solution gets what the scene wants, with its last
##   apply and not before, using only chips on its desk;
## - nothing shorter does: every clipboard the scene's chips can make is
##   handed in from every state fewer applies can reach, so "par" on screen
##   is the true fewest;
## - nothing the chips can make comes to an answer the model doesn't give
##   word for word ("unmodelled"), or to Services whose pods disagree;
## - every apply that doesn't finish a scene has something said about it,
##   every chip has a meaning in plain words, every lesson card's demo runs,
##   and every scene has a brief, a hint and what it wants in words.
##
## Then it writes tests/out/plan.json: for every scene, every clipboard its
## chips can make handed in from where it starts (and, for each that
## doesn't win, the solution handed in after it), and every lesson card's
## demo, each step with what the game's Kubernetes printed and the pods and
## ReplicaSets it left. tests/verify_k8s.ts does the same to a real cluster
## and demands the same. It also writes data/page.json, the consoles the
## site's page shows, and fails if that's out of date.
##
## godot --headless --path . --script res://tests/replay.gd

const PAGE := "res://data/page.json"
const OUT := "res://tests/out/plan.json"

var _problems: PackedStringArray = []
var _applies: int = 0
var _seen: Dictionary = {}


func _init() -> void:
	var sessions: Array = []
	var scenes := 0
	for line: Dictionary in Story.spoken_lines():
		_expect(Story.data().cast.has(str(line.who)), "nobody in the cast is called %s" % line.who)
	for e: Dictionary in Story.episodes():
		for key: String in ["title", "lesson", "place", "music", "intro", "scenes", "outro"]:
			_expect(e.has(key), "episode %s has no %s" % [e.get("id", "?"), key])
		for scene: Dictionary in e.get("scenes", []):
			scenes += 1
			for key: String in ["id", "brief", "docs", "cards", "solution", "want", "goal", "hint"]:
				_expect(scene.has(key), "%s has no %s" % [scene.get("id", "?"), key])
			if scene.has("card"):
				_expect(Story.data().cards.has(str(scene.card)), "%s: no card called %s" % [scene.id, scene.card])
			for face: String in scene.cards:
				_expect(Story.meaning(face) != "", "%s: the chip %s has no meaning" % [scene.id, face])
			for face: String in scene.get("start", []):
				_expect((scene.cards as Array).has(face), "%s: it starts with %s, which isn't on the desk" % [scene.id, face])
			for need: String in scene.goal:
				_expect(Story.data().need.has(need) or need == "pods", "%s: nothing to say about a goal of %s" % [scene.id, need])
			sessions.append_array(_scene(scene))
	for id: String in Story.data().get("cards", {}):
		var card := Story.card(id)
		for key: String in ["title", "text"]:
			_expect(card.has(key), "card %s has no %s" % [id, key])
		if card.has("demo"):
			sessions.append(_demo(id, card.demo))
	sessions = sessions.filter(func(s: Dictionary) -> bool:
		var key := JSON.stringify(s.steps)
		if _seen.has(key):
			return false
		_seen[key] = true
		return true)
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://tests/out"))
	var file := FileAccess.open(OUT, FileAccess.WRITE)
	file.store_string(JSON.stringify({"images": Story.data().images, "nodes": Story.data().nodes, "sessions": sessions}, " "))
	file.close()
	var page := JSON.stringify(page_data(), " ")
	if OS.get_cmdline_user_args().has("--write-page"):
		var out := FileAccess.open(PAGE, FileAccess.WRITE)
		out.store_string(page + "\n")
		out.close()
	_expect(FileAccess.file_exists(PAGE) and FileAccess.get_file_as_string(PAGE).strip_edges() == page, "data/page.json is out of date: run tests/replay.gd with -- --write-page")
	for problem in _problems:
		print("PROBLEM ", problem)
	print("REPLAY scenes=%d applies=%d sessions=%d result=%s" % [scenes, _applies, sessions.size(), "ok" if _problems.is_empty() else "FAILED"])
	quit(0 if _problems.is_empty() else 1)


## The consoles the site's page shows: each lesson card's, and each scene's
## solution as the console has it afterwards, with the YAML handed in.
static func page_data() -> Dictionary:
	var cards := {}
	for id: String in Story.data().get("cards", {}):
		var c := Story.card(id)
		var rows := Judge.demo(c)
		if not rows.is_empty():
			cards[id] = {"console": rows, "yaml": Judge.demo_yaml(c)}
	var scenes := {}
	for e: Dictionary in Story.episodes():
		for scene: Dictionary in e.scenes:
			var w := Judge.start(scene)
			var rows: Array = []
			var yaml := ""
			for chips: Array in scene.solution:
				var taken := Judge.take(scene, w, chips)
				yaml = str(taken.yaml)
				for step: Array in taken.script:
					Judge.log_rows(rows, str(step[0]), step[1])
			scenes[str(scene.id)] = {"console": rows, "yaml": yaml}
	return {"cards": cards, "scenes": scenes}


func _expect(ok: bool, what: String) -> void:
	if not ok:
		_problems.append(what)


## Every clipboard a scene's chips can make: for each slot, none of its
## chips or one of them.
static func clipboards(scene: Dictionary) -> Array:
	var slots := {}
	var order: Array = []
	for face: String in scene.cards:
		var s := Judge.slot(face)
		if not slots.has(s):
			slots[s] = []
			order.append(s)
		slots[s].append(face)
	var out: Array = [[]]
	for s: String in order:
		var next: Array = []
		for partial: Array in out:
			next.append(partial)
			for face: String in slots[s]:
				next.append(partial + [face])
		out = next
	return out


func _scene(scene: Dictionary) -> Array:
	var id := str(scene.id)
	var par := Story.par(scene)
	for chips: Array in scene.solution:
		for face: String in chips:
			_expect((scene.cards as Array).has(face), "%s: its solution uses %s, which isn't on the desk" % [id, face])
	_expect(Judge.unmet(scene, Judge.start(scene)).size() > 0, "%s is won before anything's handed in" % id)
	# The solution wins, with its last apply.
	var w := Judge.start(scene)
	for i in par:
		var taken := Judge.take(scene, w, scene.solution[i])
		_check(scene, taken, "the solution's apply %d" % (i + 1))
		_expect(bool(taken.won) == (i == par - 1), "%s: the solution %s after apply %d" % [id, "wins" if taken.won else "doesn't win", i + 1])
	# Nothing shorter: every clipboard from every state fewer applies reach.
	var all := clipboards(scene)
	var states: Array = [Judge.start(scene)]
	for depth in par - 1 + 1:
		var next: Array = []
		for state: Dictionary in states:
			for chips: Array in all:
				var copy: Dictionary = state.duplicate(true)
				var taken := Judge.take(scene, copy, chips)
				_applies += 1
				_check(scene, taken, ", ".join(PackedStringArray(chips)))
				if depth < par - 1:
					_expect(not taken.won, "%s can be won in %d applies, and par is %d" % [id, depth + 1, par])
					next.append(copy)
		states = next
		if depth >= par - 2:
			break
	# What the real cluster is asked: every clipboard from the start, and
	# after each that doesn't win, the solution.
	var out: Array = []
	for chips: Array in all:
		var steps: Array = []
		var won := _session(scene, [chips], steps)
		out.append({"id": "%s %s" % [id, JSON.stringify(chips)], "scene": id, "serial": bool(scene.get("serial", false)), "steps": steps})
		if not won and par == 1:
			var more: Array = []
			_session(scene, [chips, scene.solution[0]], more)
			out.append({"id": "%s %s then the solution" % [id, JSON.stringify(chips)], "scene": id, "serial": bool(scene.get("serial", false)), "steps": more})
	return out


## Every apply that comes back gets something said about it, and is
## something the model answers word for word.
func _check(scene: Dictionary, taken: Dictionary, what: String) -> void:
	var id := str(scene.id)
	for step: Array in taken.script:
		var result: Dictionary = step[1]
		_expect(not result.has("unmodelled"), "%s, %s: %s comes to something the game can't answer word for word (%s)" % [id, what, step[0], result.get("unmodelled", "")])
	if not bool(taken.won):
		_expect(Judge.feedback(taken, 0) != "", "%s, %s: Coral has nothing to say" % [id, what])


## Runs a session through the model, writing down each step and what came
## of it. Returns whether the last apply won.
func _session(scene: Dictionary, applies: Array, steps: Array) -> bool:
	var w := Judge.empty()
	for step: Variant in scene.get("setup", []):
		steps.append_array(_record(w, step))
	var won := false
	for chips: Array in applies:
		var docs := Judge.docs(scene, chips)
		var applied := Kube.apply(w, docs)
		steps.append({"op": "apply", "yaml": Kube.yaml_text(docs), "expect": applied})
		_expect(not applied.has("unmodelled"), "%s: %s comes to something unmodelled" % [scene.id, JSON.stringify(chips)])
		steps.append(_state(w))
		for line: String in scene.get("watch", []):
			steps.append_array(_record(w, line))
		won = Judge.unmet(scene, w).is_empty()
	return won


func _demo(id: String, demo: Dictionary) -> Dictionary:
	var w := Judge.empty()
	var steps: Array = []
	for step: Variant in demo.get("setup", []):
		steps.append_array(_record(w, step))
	for step: Variant in demo.get("lines", []):
		steps.append_array(_record(w, step))
	return {"id": "card %s" % id, "scene": "", "serial": false, "steps": steps}


## One op through the model, as steps of a session: the op, and (if it
## changed anything) the state it left.
func _record(w: Dictionary, step: Variant) -> Array:
	var out := {}
	if step is String:
		out = {"op": "run", "command": step, "expect": Kube.run(w, step)}
	else:
		var o: Dictionary = step
		if o.has("apply"):
			var docs: Array = []
			for spec: Dictionary in o.apply:
				docs.append(Kube.doc(spec.kind, spec.chips))
			out = {"op": "apply", "yaml": Kube.yaml_text(docs), "expect": Kube.apply(w, docs)}
		elif o.has("delete"):
			var ran := Kube.op(w, o)
			out = {"op": "delete", "owner": str(o.delete), "expect": ran[1]}
		elif o.has("storm"):
			Kube.op(w, o)
			out = {"op": "storm", "deck": str(o.storm)}
		elif o.has("run"):
			out = {"op": "run", "command": str(o.run), "expect": Kube.run(w, str(o.run))}
	var result: Dictionary = out.get("expect", {})
	_expect(not result.has("unmodelled"), "%s comes to something unmodelled: %s" % [JSON.stringify(step), result.get("unmodelled", "")])
	if out.op in ["apply", "delete", "storm"]:
		return [out, _state(w)]
	return [out]


## What the ship looks like now: the pods and ReplicaSets tables (all of
## their columns the game shows), and the deck of every pod a nodeSelector
## pins down.
static func _state(w: Dictionary) -> Dictionary:
	var decks := {}
	for p: Dictionary in w.pods:
		var deck := Judge.deck_of(w, p)
		if not (p.template.nodeSelector as Dictionary).is_empty():
			decks[p.name] = deck
	return {"op": "check", "pods": Kube.run(w, "kubectl get pods"), "replicasets": Kube.run(w, "kubectl get replicasets"), "decks": decks}
