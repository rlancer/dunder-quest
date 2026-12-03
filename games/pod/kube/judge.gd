class_name Judge
extends RefCounted

## Holds what the player did up against its scene: the manifest the chips on
## the clipboard make, what Kubernetes made of it, and whether the ship is
## now as the scene wants it.
##
## A scene keeps one ship from its first apply to its last: every apply
## changes it, and Rewind puts it back as the scene found it.


## A ship with the decks and the images, and nothing on it.
static func empty() -> Dictionary:
	return Kube.world(Story.data().get("nodes", []), Story.data().get("images", {}))


## A scene's ship as it starts: its setup run, op by op. Returns the world;
## `seen` (if given) gets [command, result, note] for each op the scene
## shows on its console.
static func start(scene: Dictionary, seen: Array = []) -> Dictionary:
	var w := empty()
	for step: Variant in scene.get("setup", []):
		var ran := Kube.op(w, step)
		if step is Dictionary and bool((step as Dictionary).get("seen", false)):
			seen.append([ran[0], ran[1], str((step as Dictionary).get("note", ""))])
	return w


## The scene's documents with these chips on the clipboard.
static func docs(scene: Dictionary, chips: Array) -> Array:
	return Kube.docs_of(scene.get("docs", []), chips, scene.get("route", {}))


## Two chips for the same slot (two images, two replicas) can't both be on
## the clipboard: the second takes the first one's place.
static func slot(face: String) -> String:
	return str(Kube.chip(face)[0])


## Hands the clipboard in: applies its documents, then runs the commands the
## scene watches with. Returns {"script": [[command, result]], "apply" (the
## apply's result), "need", "won", "yaml"}.
static func take(scene: Dictionary, w: Dictionary, chips: Array) -> Dictionary:
	var d := docs(scene, chips)
	var applied := Kube.apply(w, d)
	var script: Array = [["kubectl apply -f %s" % Kube.FILE, applied]]
	for line: String in scene.get("watch", []):
		script.append([line, Kube.run(w, line)])
	var need := unmet(scene, w)
	return {"script": script, "apply": applied, "need": need, "won": need.is_empty(), "yaml": Kube.yaml_text(d)}


## The pods of `owner` (a Deployment, or a bare pod of that name).
static func pods(w: Dictionary, owner: String) -> Array:
	return Kube.pods_of(w, owner)


## Who asks a Service for its answer in this scene.
static func caller(scene: Dictionary) -> String:
	return str(scene.get("caller", "guest"))


## What the scene still wants of the ship: a list of [kind, ...], empty when
## it's won.
static func unmet(scene: Dictionary, w: Dictionary) -> Array:
	var goal: Dictionary = scene.get("goal", {})
	var need: Array = []
	for name: String in goal.get("deployments", {}):
		var d := Kube.object(w, "Deployment", name)
		if d.is_empty() or int(d.replicas) != int(goal.deployments[name]):
			need.append(["deployments", name, int(goal.deployments[name])])
	for name: String in goal.get("has", {}):
		var d := Kube.object(w, "Deployment", name)
		for face: String in goal.has[name]:
			var c := Kube.chip(face)
			if d.is_empty() or JSON.stringify((d.slots as Dictionary).get(c[0])) != JSON.stringify(c[1]):
				need.append(["has", name, face])
	for owner: String in goal.get("pods", {}):
		var want: Dictionary = goal.pods[owner]
		var mine := pods(w, owner)
		var count := int(want.get("count", 1))
		var wrong := mine.size() != count
		for p: Dictionary in mine:
			if want.has("image") and str(p.template.image) != str(want.image):
				wrong = true
			if want.has("status") and str(p.status) != str(want.status):
				wrong = true
			if bool(want.get("ready", false)) and not bool(p.ready):
				wrong = true
			if want.has("deck") and deck_of(w, p) != str(want.deck):
				wrong = true
		if wrong:
			if count == 0:
				need.append(["count", owner, 0])
			elif want.has("deck") and mine.size() == count:
				need.append(["deck", owner, str(want.deck)])
			elif bool(want.get("ready", false)) and mine.size() == count:
				need.append(["ready", owner])
			else:
				need.append(["pods", owner, describe(count, str(want.get("image", "")))])
	for name: String in goal.get("serves", {}):
		var got: Variant = Kube.serves(w, name)
		if got == null or str(got) != str(goal.serves[name]):
			need.append(["serves", name, str(goal.serves[name])])
	for name: String in goal.get("secrets", {}):
		var s := Kube.object(w, "Secret", name)
		var values := Kube._values(s) if not s.is_empty() else {}
		for k: String in goal.secrets[name]:
			if str(values.get(k, "")) != str(goal.secrets[name][k]):
				need.append(["secrets", name, "%s: %s" % [k, goal.secrets[name][k]]])
	for owner: String in goal.get("env", {}):
		for k: String in goal.env[owner]:
			var ok := false
			for p: Dictionary in pods(w, owner):
				ok = ok or (str(p.status) == "Running" and str((p.env as Dictionary).get(k, "")) == str(goal.env[owner][k]))
			if not ok:
				need.append(["env", owner, k, str(goal.env[owner][k])])
	return need


static func describe(count: int, image: String) -> String:
	var words := "%d %s" % [count, "pod" if count == 1 else "pods"]
	if image != "":
		words += " running %s" % image
	return words


## The deck a pod is on, by its label (empty if it's on none).
static func deck_of(w: Dictionary, p: Dictionary) -> String:
	for n: Dictionary in w.nodes:
		if str(n.name) == str(p.node):
			return str((n.labels as Dictionary).get("deck", ""))
	return ""


## A need in Coral's words.
static func need_text(need: Array) -> String:
	if need.is_empty():
		return ""
	var template := str((Story.data().get("need", {}) as Dictionary).get(str(need[0]), ""))
	for i in range(1, need.size()):
		template = template.replace("{%d}" % (i - 1), str(need[i]))
	return template


## What Coral says about an apply that didn't finish the scene: about the
## error, if Kubernetes gave one, and otherwise what's still to do. `n`
## picks among the ways of saying it.
static func feedback(taken: Dictionary, n: int) -> String:
	var applied: Dictionary = taken.get("apply", {})
	var why := str(applied.get("why", ""))
	var lines := Story.stock(why) if why != "" else []
	if lines.is_empty():
		lines = Story.stock("progress")
	if lines.is_empty():
		return ""
	var need: Array = taken.get("need", [])
	var first: Array = need[0] if not need.is_empty() else []
	return str(lines[n % lines.size()]).replace("{token}", str(applied.get("token", ""))).replace("{kind}", str(applied.get("kind", ""))).replace("{need}", need_text(first))


# --- The console's lines ----------------------------------------------------------------

## [text, kind] for a command and what came back.
static func log_rows(out: Array, command: String, result: Dictionary) -> void:
	if command != "":
		out.append(["$ " + command, "prompt"])
	var bad := int(result.get("code", 0)) != 0
	for row: Array in result.get("lines", []):
		out.append([str(row[1]), "bad" if bad and str(row[0]) == "err" else ("note" if str(row[0]) == "err" else "out")])


## What a scene's console shows before anything's been handed in: the ops
## its setup shows.
static func opening(scene: Dictionary) -> Array:
	var seen: Array = []
	start(scene, seen)
	var out: Array = []
	for s: Array in seen:
		if str(s[2]) != "":
			out.append(["# " + str(s[2]), "note"])
		log_rows(out, str(s[0]), s[1])
	return out


## What a lesson card's console shows: its demonstration, run through the
## game's Kubernetes. Its setup runs unseen; then each line: an apply (with
## the YAML handed in), or a command.
static func demo(c: Dictionary) -> Array:
	var out: Array = []
	if not c.has("demo"):
		return out
	var demo: Dictionary = c.demo
	var w := start({"setup": demo.get("setup", [])})
	for step: Variant in demo.get("lines", []):
		if step is Dictionary and (step as Dictionary).has("storm"):
			out.append(["# a storm: the %s deck closes" % step.storm, "note"])
		var ran := Kube.op(w, step)
		log_rows(out, str(ran[0]), ran[1])
	return out


## The YAML a lesson card hands in, if it hands any in: its first apply's.
static func demo_yaml(c: Dictionary) -> String:
	if not c.has("demo"):
		return ""
	for step: Variant in (c.demo as Dictionary).get("lines", []):
		if step is Dictionary and (step as Dictionary).has("apply"):
			var docs: Array = []
			for spec: Dictionary in step.apply:
				docs.append(Kube.doc(spec.kind, spec.chips))
			return Kube.yaml_text(docs)
	return ""
