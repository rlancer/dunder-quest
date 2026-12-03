class_name Judge
extends RefCounted

## Holds what the player did up against its scene: the words the cards on
## the line make, what Docker made of them, and whether the dock is now as
## the scene wants it.
##
## A scene in "run" mode (most of them) keeps one world from its first
## command to its last: every command changes it, and Rewind puts it back.
## A scene in "build" mode is a Dockerfile: every build starts from the
## scene's own world, builds the image (twice, if the scene changes a file
## in between), then runs what the scene says to run.


# --- Cards ------------------------------------------------------------------------

## What a card is: "verb" (docker run, curl), "flag" (-d, --name lamp),
## "command" (what runs inside a box: cat /www/index.html) or "target" (an
## image, a box, a volume, a network, an address).
static func kind(card: String) -> String:
	if card.begins_with("docker ") or card == "curl":
		return "verb"
	if card.begins_with("-"):
		return "flag"
	if Story.programs().has(card.get_slice(" ", 0)):
		return "command"
	return "target"


## Two flags with the same slot can't both be on a line: a second --name, a
## second value for the same variable, a second door on the same port.
static func slot(card: String) -> String:
	var k := kind(card)
	if k != "flag":
		return k
	var flag := card.get_slice(" ", 0)
	var value := card.substr(flag.length()).strip_edges()
	match flag:
		"-e":
			return "-e " + value.get_slice("=", 0)
		"-p":
			return "-p " + value.get_slice(":", 0)
		"-v":
			return "-v " + value.get_slice(":", 1)
	return flag


## The words the cards make, in the order Docker wants them whatever order
## they were put down in: the command, its flags, what it's aimed at, and
## what to run inside.
static func argv(cards: Array) -> Array:
	var verb: Array = []
	var flags: Array = []
	var target: Array = []
	var command: Array = []
	for card: String in cards:
		match kind(card):
			"verb":
				verb = Docker.words(card)
			"flag":
				flags.append_array(Docker.words(card))
			"target":
				target = [card]
			"command":
				command = Docker.words(card)
	return verb + flags + target + command


## The cards as one line of text.
static func line(cards: Array) -> String:
	return " ".join(PackedStringArray(argv(cards)))


static func has_verb(cards: Array) -> bool:
	for card: String in cards:
		if kind(card) == "verb":
			return true
	return false


# --- Worlds -----------------------------------------------------------------------

## A world with the episode's images in the hold.
static func hold(names: Array) -> Dictionary:
	var all: Dictionary = Story.data().get("images", {})
	var images := {}
	for name: String in names:
		images[name] = all[name]
	return Docker.world(images)


## A scene's world as it starts: the hold, then its setup, command by command.
static func start(scene: Dictionary) -> Dictionary:
	var w := hold(scene.get("hold", Story.hold_of(scene)))
	for text: String in scene.get("setup", []):
		Docker.run(w, Docker.words(text))
	return w


# --- A command (run mode) ----------------------------------------------------------

## Runs the cards' line in `w`. Returns {"line", "argv"} and either
## "refused" (and "token"), or "result" (Docker.run's), "need" (what the
## scene still wants: a list of [kind, ...]) and "won".
static func take(scene: Dictionary, w: Dictionary, was: Dictionary, cards: Array) -> Dictionary:
	var words := argv(cards)
	var out := {"line": " ".join(PackedStringArray(words)), "argv": words}
	if not has_verb(cards):
		out["refused"] = "empty" if cards.is_empty() else "noverb"
		return out
	var result := Docker.run(w, words)
	if result.has("refused"):
		out["refused"] = str(result.refused)
		out["token"] = str(result.get("token", ""))
		return out
	out["result"] = result
	out["need"] = unmet(scene.goal, w, was, result, [])
	out["won"] = (out.need as Array).is_empty()
	return out


# --- A build (build mode) ------------------------------------------------------------

## Builds the Dockerfile the cards make, from the scene's own start.
## Returns {"refused", "token"}, or {"script": [{"line", "result"}, ...]
## (each command run and what Docker said), "steps" (the last build's),
## "need", "won", "world"}.
static func build(scene: Dictionary, cards: Array) -> Dictionary:
	if cards.is_empty():
		return {"refused": "nobuild"}
	var w := start(scene)
	var was := w.duplicate(true)
	var tag := str(scene.tag)
	var context: Dictionary = (scene.get("context", {}) as Dictionary).duplicate(true)
	var command := "docker build -t %s ." % tag
	var script: Array = []
	var built := Docker.build(w, tag, cards, context)
	if built.has("refused"):
		return {"refused": str(built.refused), "token": str(built.get("token", ""))}
	script.append({"line": command, "result": built, "build": {"tag": tag, "file": cards.duplicate(), "context": context.duplicate(true)}})
	var last := built
	if int(built.code) == 0 and scene.has("rebuild"):
		for file: String in scene.rebuild:
			context[file] = scene.rebuild[file]
		var again := Docker.build(w, tag, cards, context)
		script.append({"line": command, "result": again, "changed": (scene.rebuild as Dictionary).keys(), "build": {"tag": tag, "file": cards.duplicate(), "context": context.duplicate(true)}})
		last = again
	var said := last
	if int(last.code) == 0:
		for text: String in scene.get("then", []):
			var ran := Docker.run(w, Docker.words(text))
			if ran.has("refused"):
				return {"refused": str(ran.refused), "token": str(ran.get("token", ""))}
			script.append({"line": text, "result": ran})
			said = ran
	var need := unmet(scene.goal, w, was, said, last.get("steps", [])) if int(last.code) == 0 else [["build"]]
	return {"script": script, "steps": last.get("steps", []), "need": need, "won": need.is_empty(), "world": w, "result": last if int(last.code) != 0 else said}


# --- The goal -------------------------------------------------------------------------

## What `goal` still wants of the world `w` (which started the scene as
## `was`), given the last command's `result` and the last build's `steps`:
## a list of [kind, ...], empty when the scene is won.
static func unmet(goal: Dictionary, w: Dictionary, was: Dictionary, result: Dictionary, steps: Array) -> Array:
	var need: Array = []
	for name: String in goal.get("gone", []):
		if not Docker.find(w, name).is_empty():
			need.append(["gone", name])
	for name: String in goal.get("no_volumes", []):
		if (w.volumes as Dictionary).has(name):
			need.append(["no_volumes", name])
	for name: String in goal.get("volumes", []):
		if not (w.volumes as Dictionary).has(name):
			need.append(["volumes", name])
	for name: String in goal.get("networks", []):
		if not (w.networks as Array).has(name):
			need.append(["networks", name])
	for name: String in goal.get("new", []):
		var c := Docker.find(w, name)
		var old := Docker.find(was, name)
		if c.is_empty() or (not old.is_empty() and str(old.id) == str(c.id)):
			need.append(["new", name])
	for name: String in goal.get("up", {}):
		var c := Docker.find(w, name)
		if c.is_empty() or str(c.state) != "running" or str(c.image) != str(goal.up[name]):
			need.append(["up", name, str(goal.up[name])])
	for name: String in goal.get("net", {}):
		var c := Docker.find(w, name)
		if c.is_empty() or str(c.network) != str(goal.net[name]):
			need.append(["net", name, str(goal.net[name])])
	for name: String in goal.get("door", {}):
		var c := Docker.find(w, name)
		var found := false
		for port: Array in (c.get("ports", []) as Array):
			found = found or "%d:%d" % [int(port[0]), int(port[1])] == str(goal.door[name])
		if not found or str(c.state) != "running":
			need.append(["door", name, str(goal.door[name])])
	for name: String in goal.get("mounts", {}):
		var c := Docker.find(w, name)
		for want: String in goal.mounts[name]:
			var found := false
			for mount: Array in (c.get("mounts", []) as Array):
				found = found or "%s:%s" % [mount[0], mount[1]] == want
			if not found:
				need.append(["mounts", name, want])
	for key: String in goal.get("file", {}):
		var name := key.get_slice(":", 0)
		var path := key.substr(name.length() + 1)
		var c := Docker.find(w, name)
		var had: Variant = Docker.read(w, c, path) if not c.is_empty() and str(c.state) == "running" else null
		if had == null or JSON.stringify(had) != JSON.stringify(goal.file[key]):
			need.append(["file", key, " / ".join(PackedStringArray(goal.file[key]))])
	for port: String in goal.get("get", {}):
		var body: Variant = Docker.serves(w, int(port))
		if body == null or JSON.stringify(body) != JSON.stringify(goal.get[port]):
			need.append(["get", port, " ".join(PackedStringArray(goal.get[port]))])
	for word: String in goal.get("cached", []):
		var cached := false
		for step: Dictionary in steps:
			cached = cached or (str(step.word) == word and bool(step.cached))
		if not cached:
			need.append(["cached", word])
	for text: String in goal.get("says", []):
		var said := false
		for row: Array in result.get("lines", []):
			said = said or (str(row[0]) == "out" and str(row[1]).contains(text))
		if not said:
			need.append(["says", text])
	return need


## A need in the Docker's words: "lamp should be Up, made from beacon."
static func need_text(need: Array) -> String:
	if need.is_empty():
		return ""
	var template := str((Story.data().get("need", {}) as Dictionary).get(str(need[0]), ""))
	for i in range(1, need.size()):
		template = template.replace("{%d}" % (i - 1), str(need[i]))
	return template


## What the Docker says about a command that didn't finish the scene: about
## the error, if Docker gave one, and otherwise what's still to do. `n` picks
## among the ways of saying it.
static func feedback(taken: Dictionary, n: int, built: bool = false) -> String:
	var result: Dictionary = taken.get("result", {})
	var why := str(result.get("why", ""))
	var lines := Story.stock(why) if why != "" else []
	if lines.is_empty():
		lines = Story.stock("built" if built else "progress")
	if lines.is_empty():
		return ""
	var need: Array = taken.get("need", [])
	var first: Array = need[0] if not need.is_empty() else []
	return str(lines[n % lines.size()]).replace("{token}", str(result.get("token", ""))).replace("{need}", need_text(first))


## Why a line was refused, in the Docker's words.
static func refusal(taken: Dictionary) -> String:
	return Story.error_text(str(taken.get("refused", ""))).replace("{token}", str(taken.get("token", "")))


# --- The console's lines ----------------------------------------------------------------

## What a manual page's console shows: [text, kind] for each line, from running
## its demonstration through the game's Docker. A `demo` runs its setup
## unseen, then its lines (all of them, or only the ones `show` lists, the
## rest still being run). A `build` builds its Dockerfile (twice, if a file
## changes in between) and runs what it says to run; of the build's own
## output it shows the steps.
static func demo(c: Dictionary) -> Array:
	var out: Array = []
	if c.has("demo"):
		var demo: Dictionary = c.demo
		var w := Judge.start({"hold": (Story.data().get("images", {}) as Dictionary).keys(), "setup": demo.get("setup", [])})
		var lines: Array = demo.get("lines", [])
		for i in lines.size():
			var result := Docker.run(w, Docker.words(str(lines[i])))
			if demo.has("show") and not (demo.show as Array).has(float(i)):
				continue
			log_rows(out, "$ " + str(lines[i]), result, false)
	elif c.has("build"):
		var plan: Dictionary = c.build
		var scene := {"hold": (Story.data().get("images", {}) as Dictionary).keys(), "setup": [], "mode": "build", "tag": plan.tag,
			"context": plan.get("context", {}), "then": plan.get("then", []), "goal": {}}
		if plan.has("rebuild"):
			scene["rebuild"] = plan.rebuild
		var built := Judge.build(scene, plan.file)
		var script: Array = built.get("script", [])
		for i in script.size():
			var step: Dictionary = script[i]
			if plan.has("show") and not (plan.show as Array).has(float(i)):
				continue
			if step.has("changed"):
				out.append(["# %s changes. Build it again:" % ", ".join(PackedStringArray(step.changed)), "note"])
			log_rows(out, "$ " + str(step.line), step.result, step.has("build"))
	return out


static func log_rows(out: Array, prompt: String, result: Dictionary, steps_only: bool) -> void:
	out.append([prompt, "prompt"])
	var bad := int(result.get("code", 0)) != 0
	for row: Array in result.get("lines", []):
		var text := str(row[1])
		if steps_only and not bad and not (text.begins_with(" => [") or text.begins_with(" => CACHED")):
			continue
		out.append([text, "cached" if text.contains("CACHED") else ("bad" if bad and str(row[0]) == "err" else "out")])


## A box's particulars in a line: how it is, what it's made from, its doors,
## its network, its volumes.
static func particulars(c: Dictionary) -> String:
	var parts := PackedStringArray([Docker.status(c), str(c.get("image", ""))])
	for port: Array in c.get("ports", []):
		parts.append("%d:%d" % [int(port[0]), int(port[1])])
	if str(c.get("network", "")) not in ["", "bridge"]:
		parts.append("net %s" % c.network)
	for mount: Array in c.get("mounts", []):
		parts.append("%s:%s" % [mount[0], mount[1]])
	return ", ".join(parts)
