extends SceneTree

## Holds data/episodes.json to the game's Docker, without opening a window:
##
## - every scene's written solution gets what the scene wants, with its last
##   command and not before, using only cards on its table;
## - nothing shorter does: every line the scene's cards can make is run from
##   every state fewer commands can reach (and for a Dockerfile, every file
##   the cards can make with fewer lines is built), so "par" on screen is
##   the true fewest;
## - every command that doesn't finish a scene has something said about it,
##   every card has a meaning in plain words, every lesson card's demo runs,
##   and every scene has a brief, a hint and what it wants in words.
##
## Then it writes tests/out/plan.json: every scene's solution, every line
## its cards can make from where it starts, every lesson card's demo and a
## spread of Dockerfiles, each with what the game's Docker printed and the
## dock it left. tests/verify_docker.ts does the same to a real Docker
## daemon and demands the same.
##
## godot --headless --path . --script res://tests/replay.gd

const PAGE := "res://data/page.json"
const OUT := "res://tests/out/plan.json"

var _problems: PackedStringArray = []
var _lines_run: int = 0
var _builds: int = 0


func _init() -> void:
	var sessions: Array = []
	var builds: Array = []
	var scenes := 0
	for line: Dictionary in Story.spoken_lines():
		_expect(Story.data().cast.has(str(line.who)), "nobody in the cast is called %s" % line.who)
	for e: Dictionary in Story.episodes():
		for key: String in ["title", "lesson", "place", "music", "hold", "intro", "scenes", "outro"]:
			_expect(e.has(key), "episode %s has no %s" % [e.get("id", "?"), key])
		for image: String in e.get("hold", []):
			_expect(Story.data().images.has(image), "episode %s: no image called %s" % [e.id, image])
		for scene: Dictionary in e.get("scenes", []):
			scenes += 1
			for key: String in ["id", "brief", "cards", "solution", "want", "goal", "hint"]:
				_expect(scene.has(key), "%s has no %s" % [scene.get("id", "?"), key])
			if scene.has("card"):
				_expect(Story.data().cards.has(str(scene.card)), "%s: no card called %s" % [scene.id, scene.card])
			for card: String in scene.cards:
				_expect(Story.meaning(card) != "", "%s: the card %s has no meaning" % [scene.id, card])
			for need: String in scene.goal:
				_expect(Story.data().need.has(need), "%s: nothing to say about a goal of %s" % [scene.id, need])
			if Story.is_build(scene):
				builds.append_array(_build_scene(scene))
			else:
				sessions.append_array(_run_scene(scene))
	for id: String in Story.data().get("cards", {}):
		var card := Story.card(id)
		for key: String in ["title", "text"]:
			_expect(card.has(key), "card %s has no %s" % [id, key])
		if card.has("demo"):
			sessions.append(_demo(id, card.demo))
		if card.has("build"):
			var fake: Dictionary = (card.build as Dictionary).duplicate(true)
			fake["id"] = "card " + id
			fake["goal"] = {}
			fake["hold"] = (Story.data().images as Dictionary).keys()
			var taken := Judge.build(fake, fake.file)
			_expect(not taken.has("refused"), "card %s: its Dockerfile can't be built" % id)
			if not taken.has("refused"):
				builds.append(_build_entry(fake, fake.file, taken))
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://tests/out"))
	var file := FileAccess.open(OUT, FileAccess.WRITE)
	file.store_string(JSON.stringify({"images": Story.data().images, "sessions": sessions, "builds": builds}, " "))
	file.close()
	# What the game's page on the site shows: data/page.json, which must be
	# what the game makes of its own cards and solutions today.
	var page := JSON.stringify(page_data(), " ")
	if OS.get_cmdline_user_args().has("--write-page"):
		var out := FileAccess.open(PAGE, FileAccess.WRITE)
		out.store_string(page + "\n")
		out.close()
	_expect(FileAccess.get_file_as_string(PAGE).strip_edges() == page, "data/page.json is out of date: run tests/replay.gd with -- --write-page")
	for problem in _problems:
		print("PROBLEM ", problem)
	print("REPLAY scenes=%d lines=%d builds=%d sessions=%d result=%s" % [scenes, _lines_run, _builds, sessions.size(), "ok" if _problems.is_empty() else "FAILED"])
	quit(0 if _problems.is_empty() else 1)


## The consoles the site's page shows: each manual page's, and each scene's
## solution as the console has it afterwards, with the dock it leaves.
static func page_data() -> Dictionary:
	var cards := {}
	for id: String in Story.data().get("cards", {}):
		var rows := Judge.demo(Story.card(id))
		if not rows.is_empty():
			cards[id] = rows
	var scenes := {}
	for e: Dictionary in Story.episodes():
		for scene: Dictionary in e.scenes:
			var rows: Array = []
			var w: Dictionary
			if Story.is_build(scene):
				var built := Judge.build(scene, scene.solution)
				w = built.world
				for step: Dictionary in built.script:
					if step.has("changed"):
						rows.append(["# %s changes. Build it again:" % ", ".join(PackedStringArray(step.changed)), "note"])
					Judge.log_rows(rows, "$ " + str(step.line), step.result, false)
			else:
				w = Judge.start(scene)
				var was := w.duplicate(true)
				for cards_on: Array in scene.solution:
					var taken := Judge.take(scene, w, was, cards_on)
					Judge.log_rows(rows, "$ " + str(taken.line), taken.result, false)
			var boxes: Array = []
			for c: Dictionary in w.containers:
				boxes.append([str(c.name), str(c.state), Judge.particulars(c)])
			scenes[str(scene.id)] = {"console": rows, "boxes": boxes, "volumes": (w.volumes as Dictionary).keys(), "networks": w.networks}
	return {"cards": cards, "scenes": scenes}


func _expect(ok: bool, what: String) -> void:
	if not ok:
		_problems.append(what)


# --- Scenes of commands -------------------------------------------------------------

## Every line a scene's cards can make: one command (or none), any flags
## that can sit together, one thing to aim at (or none), one command to run
## inside (or none).
static func lines_of(scene: Dictionary) -> Array:
	var verbs: Array = []
	var flags: Array = []
	var targets: Array = [""]
	var commands: Array = [""]
	for card: String in scene.cards:
		match Judge.kind(card):
			"verb":
				verbs.append(card)
			"flag":
				flags.append(card)
			"target":
				targets.append(card)
			"command":
				commands.append(card)
	var sets: Array = [[]]
	for flag: String in flags:
		var more: Array = []
		for chosen: Array in sets:
			var clash := false
			for other: String in chosen:
				clash = clash or Judge.slot(other) == Judge.slot(flag)
			if not clash:
				more.append(chosen + [flag])
		sets.append_array(more)
	var out: Array = []
	for verb: String in verbs:
		for chosen: Array in sets:
			for target: String in targets:
				for command: String in commands:
					var cards: Array = [verb] + chosen
					if target != "":
						cards.append(target)
					if command != "":
						cards.append(command)
					out.append(cards)
	return out


func _run_scene(scene: Dictionary) -> Array:
	var id := str(scene.id)
	var sessions: Array = []
	var ports := _ports(scene)
	var files: Array = (scene.goal.get("file", {}) as Dictionary).keys()
	var was := Judge.start(scene)
	_expect(Judge.unmet(scene.goal, was, was, {}, []).size() > 0, "%s: it's won before anything is done" % id)
	# The solution, command by command.
	var w := was.duplicate(true)
	var steps: Array = []
	var solution: Array = scene.solution
	for i in solution.size():
		var cards: Array = solution[i]
		for card: String in cards:
			_expect((scene.cards as Array).has(card), "%s: the solution uses %s, which isn't on the table" % [id, card])
		var taken := Judge.take(scene, w, was, cards)
		_expect(not taken.has("refused"), "%s: the solution's line \"%s\" is refused" % [id, taken.line])
		if taken.has("refused"):
			return sessions
		_expect(bool(taken.won) == (i == solution.size() - 1), "%s: after \"%s\" the scene is %s" % [id, taken.line, "won early" if taken.won else "not won: " + Judge.need_text(taken.need[0])])
		if not bool(taken.won):
			_expect(Judge.feedback(taken, 0) != "", "%s: nothing to say after \"%s\"" % [id, taken.line])
		steps.append(_step(taken.argv, taken.result, w, ports, files))
	sessions.append({"name": "%s solution" % id, "hold": Story.hold_of(scene), "setup": scene.get("setup", []), "steps": steps, "ports": ports, "files": files})
	# Nothing shorter wins: every line, from every state fewer commands reach.
	var lines := lines_of(scene)
	var frontier: Array = [was]
	var seen := {JSON.stringify(was): true}
	var probes: Array = []
	for depth in range(maxi(solution.size() - 1, 1)):
		var next: Array = []
		for state: Dictionary in frontier:
			for cards: Array in lines:
				var trial: Dictionary = state.duplicate(true)
				var taken := Judge.take(scene, trial, was, cards)
				_lines_run += 1
				if depth == 0 and _worth(cards, solution):
					probes.append(_probe(cards, taken, state, trial, ports, files))
				if taken.has("refused"):
					_expect(Judge.refusal(taken) != "", "%s: nothing to say about refusing \"%s\"" % [id, taken.line])
					continue
				if depth < solution.size() - 1:
					_expect(not bool(taken.won), "%s: won in %d, under par %d, by ... \"%s\"" % [id, depth + 1, solution.size(), taken.line])
				if not bool(taken.won):
					_expect(Judge.feedback(taken, 0) != "", "%s: nothing to say after \"%s\"" % [id, taken.line])
				var key := JSON.stringify(trial)
				if not seen.has(key):
					seen[key] = true
					next.append(trial)
		frontier = next
	sessions.append({"name": "%s lines" % id, "hold": Story.hold_of(scene), "setup": scene.get("setup", []), "probes": probes, "ports": ports, "files": files})
	return sessions


## Whether a line goes to the real Docker too: every line with one flag or
## none does, and every line that is one of the solution's with a card
## taken off or put on. (All of them are run by the game's own Docker,
## above; there are too many to start a real container for each.)
static func _worth(cards: Array, solution: Array) -> bool:
	var flags := 0
	for card: String in cards:
		if Judge.kind(card) == "flag":
			flags += 1
	if flags <= 1:
		return true
	for step: Array in solution:
		var off := 0
		for card: String in step:
			if not cards.has(card):
				off += 1
		var on := 0
		for card: String in cards:
			if not step.has(card):
				on += 1
		if off + on <= 1:
			return true
	return false


## The dock's ports a scene's cards and setup mention, to knock on.
static func _ports(scene: Dictionary) -> Array:
	var found := {}
	var texts: Array = (scene.get("cards", []) as Array) + (scene.get("setup", []) as Array) + (scene.get("lines", []) as Array)
	for text: String in texts:
		var words := text.split(" ")
		for i in words.size():
			if words[i] == "-p" and i + 1 < words.size():
				found[int(words[i + 1].get_slice(":", 0))] = true
			if words[i].begins_with("localhost:"):
				found[int(words[i].get_slice(":", 1))] = true
	var out: Array = found.keys()
	out.sort()
	return out


## What can be seen of a world from outside: Docker's snapshot, what answers
## on each port, and the files the scene's goal reads.
static func _seen(w: Dictionary, ports: Array, files: Array) -> Dictionary:
	var snap := Docker.snapshot(w)
	var http := {}
	for port: int in ports:
		http[str(port)] = Docker.serves(w, port)
	snap["http"] = http
	var read := {}
	for key: String in files:
		var name := key.get_slice(":", 0)
		var c := Docker.find(w, name)
		read[key] = Docker.read(w, c, key.substr(name.length() + 1)) if not c.is_empty() and str(c.state) == "running" else null
	snap["files"] = read
	return snap


static func _said(result: Dictionary) -> Dictionary:
	var out: Array = []
	var err: Array = []
	for row: Array in result.get("lines", []):
		if str(row[0]) == "out":
			out.append(str(row[1]))
		else:
			err.append(str(row[1]))
	var said := {"out": out, "err": err, "code": int(result.get("code", 0))}
	if result.has("registry"):
		said["registry"] = true
	return said


static func _step(argv: Array, result: Dictionary, after: Dictionary, ports: Array, files: Array) -> Dictionary:
	return {"argv": argv, "said": _said(result), "dock": _seen(after, ports, files)}


static func _probe(cards: Array, taken: Dictionary, before: Dictionary, after: Dictionary, ports: Array, files: Array) -> Dictionary:
	if taken.has("refused"):
		return {"argv": taken.argv, "refused": str(taken.refused), "token": str(taken.get("token", ""))}
	var step := _step(taken.argv, taken.result, after, ports, files)
	step["changed"] = JSON.stringify(before) != JSON.stringify(after)
	return step


func _demo(id: String, demo: Dictionary) -> Dictionary:
	var fake := {"id": "card " + id, "hold": (Story.data().images as Dictionary).keys(), "setup": demo.get("setup", []), "cards": [], "lines": demo.lines, "goal": {}}
	var ports := _ports(fake)
	var w := Judge.start(fake)
	var steps: Array = []
	for text: String in demo.lines:
		var argv := Docker.words(text)
		var result := Docker.run(w, argv)
		_expect(not result.has("refused"), "card %s: its demo's line \"%s\" is refused" % [id, text])
		if result.has("refused"):
			break
		steps.append(_step(argv, result, w, ports, []))
	return {"name": "card %s" % id, "hold": fake.hold, "setup": fake.setup, "steps": steps, "ports": ports, "files": []}


# --- Scenes of Dockerfiles ----------------------------------------------------------

## Every Dockerfile a scene's cards can make: each card once at most, in
## any order.
static func files_of(cards: Array, most: int) -> Array:
	var out: Array = []
	_arrange([], cards, most, out)
	return out


static func _arrange(have: Array, left: Array, most: int, out: Array) -> void:
	if not have.is_empty():
		out.append(have)
	if have.size() >= most:
		return
	for card: String in left:
		var rest := left.duplicate()
		rest.erase(card)
		_arrange(have + [card], rest, most, out)


func _build_scene(scene: Dictionary) -> Array:
	var id := str(scene.id)
	var entries: Array = []
	var solution: Array = scene.solution
	for card: String in solution:
		_expect((scene.cards as Array).has(card), "%s: the solution uses %s, which isn't on the table" % [id, card])
	var solved := Judge.build(scene, solution)
	_expect(not solved.has("refused") and bool(solved.get("won", false)), "%s: its solution doesn't win" % id)
	var kept := {}
	for file: Array in files_of(scene.cards, (scene.cards as Array).size()):
		var taken := Judge.build(scene, file)
		_builds += 1
		if taken.has("refused"):
			_expect(Judge.refusal(taken) != "", "%s: nothing to say about refusing %s" % [id, file])
			continue
		if file.size() < solution.size():
			_expect(not bool(taken.won), "%s: won in %d lines, under par %d, by %s" % [id, file.size(), solution.size(), file])
		if not bool(taken.won):
			_expect(Judge.feedback(taken, 0, true) != "", "%s: nothing to say after building %s" % [id, file])
		# For the real Docker: the solution, every file of one or two lines,
		# every file with the solution's lines in another order, and the
		# solution with one line left out.
		var same := file.size() == solution.size()
		for card: String in file:
			same = same and solution.has(card)
		var inside := file.size() == solution.size() - 1
		var at := 0
		for card: String in file:
			var found := solution.find(card, at)
			inside = inside and found >= 0
			at = found + 1
		if file.size() <= 2 or same or inside:
			kept[JSON.stringify(file)] = _build_entry(scene, file, taken)
	entries.append_array(kept.values())
	return entries


static func _build_entry(scene: Dictionary, file: Array, taken: Dictionary) -> Dictionary:
	var script: Array = []
	for entry: Dictionary in taken.script:
		var step := {"line": entry.line, "said": _said(entry.result)}
		if entry.has("build"):
			step["build"] = entry.build
			var steps: Array = []
			for s: Dictionary in entry.result.get("steps", []):
				steps.append({"text": s.text, "cached": s.cached})
			step["steps"] = steps
		script.append(step)
	return {"name": "%s %s" % [scene.id, " | ".join(PackedStringArray(file))], "hold": scene.get("hold", Story.hold_of(scene)), "setup": scene.get("setup", []), "script": script, "images": Docker.snapshot(taken.world).images}
