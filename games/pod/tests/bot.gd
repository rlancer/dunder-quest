extends Node

## Plays the whole game the way a player does, without a window: the title,
## every page of the prologue (checking that the manifest it hands in
## prints something), then every episode from the itinerary. On each scene
## it first applies a clipboard that doesn't finish the scene, and checks
## that Coral has something to say about it, turns the clipboard over to
## the console and back; then rewinds, and applies the solution, a
## clipboard at a time. At the end every episode must be done, with a star
## for every scene, and no text anywhere may have left its panel (Fit).
##
## godot --headless --path . res://tests/bot.tscn

## Frames a talking page and a won banner stay up; tests/shots.gd slows these.
var linger: int = 0

var _problems: PackedStringArray = []
var _scenes: int = 0


func _ready() -> void:
	Progress.persist = false
	Progress.reset()
	Voice.muted = true
	StageAudio.web_audio_unlocked = true
	EpisodeScene.bot = true
	Fit.audit = true
	process_mode = Node.PROCESS_MODE_ALWAYS
	_run.call_deferred()


func _run() -> void:
	var tree := get_tree()
	reparent(tree.root)
	tree.current_scene = null
	tree.change_scene_to_file("res://ui/boot.tscn")
	await _frames_pass(6 + linger * 6)
	await moment("title")
	var title := tree.current_scene
	_expect(title != null and title.has_method("_on_start"), "the title didn't open")
	title._on_start()
	await _until(func() -> bool: return tree.current_scene is Intro, "the prologue didn't open")
	await _prologue(tree.current_scene as Intro)
	for id in range(1, Story.count() + 1):
		await _until(func() -> bool: return tree.current_scene is EpisodeScene and (tree.current_scene as EpisodeScene).episode_id == id, "episode %d didn't open" % id)
		await _episode(tree.current_scene as EpisodeScene)
		await _until(func() -> bool: return tree.current_scene != null and tree.current_scene.has_method("_take"), "the itinerary didn't come back after episode %d" % id)
		await _frames_pass(4)
		await moment("board_%d" % id)
		_expect(Progress.is_cleared(id), "episode %d isn't marked done" % id)
		var scenes: Array = Story.episode(id).scenes
		var tries := 0
		for s: Dictionary in scenes:
			tries += 1 + Story.par(s)
		_expect(Progress.stars(id) == scenes.size(), "episode %d: %d stars for %d scenes done at par" % [id, Progress.stars(id), scenes.size()])
		_expect(Progress.best_tries(id) == tries, "episode %d: %d applies counted, not %d" % [id, Progress.best_tries(id), tries])
		if id < Story.count():
			_expect(Progress.is_open(id + 1), "episode %d didn't open after episode %d" % [id + 1, id])
			tree.current_scene._take(id + 1)
	_expect(Progress.cleared_count() == Story.count(), "%d of %d episodes done" % [Progress.cleared_count(), Story.count()])
	for key: String in Fit.breaks:
		_problems.append("%s (%s)" % [key, Fit.breaks[key]])
	for line in _problems:
		print("PROBLEM ", line)
	print("BOT result=%s episodes=%d scenes=%d" % ["ok" if _problems.is_empty() else "FAIL %d" % _problems.size(), Progress.cleared_count(), _scenes])
	tree.quit(0 if _problems.is_empty() else 1)


func _prologue(intro: Intro) -> void:
	intro.driven = true
	for index in intro.beat_count():
		intro._go(index)
		intro._t = 60.0
		await _frames_pass(2 + linger)
		await moment("prologue_%d" % index)
		var demo: Dictionary = intro.beat().get("demo", {})
		if not demo.is_empty():
			var lines := Intro.demo_log(demo)
			_expect(lines.size() > 1, "prologue page %d: its manifest printed nothing" % index)
			_expect(intro.demo_lines() == lines.size(), "prologue page %d: its command didn't finish" % index)
	intro._go(intro.beat_count())


func _episode(scene: EpisodeScene) -> void:
	var seen := ""
	var tried_wrong := false
	var guard := 0
	while is_instance_valid(scene) and scene.state != "leaving":
		guard += 1
		if guard > 20000:
			_expect(false, "episode %d never finished (stuck in \"%s\")" % [scene.episode_id, scene.state])
			return
		if scene.state != seen:
			seen = scene.state
			if seen == "build":
				tried_wrong = false
		match scene.state:
			"build":
				var b := scene.builder
				if not b.busy:
					if not tried_wrong:
						tried_wrong = true
						await _wrong(scene)
					else:
						await _solve(scene)
			"talk":
				if linger > 0 and scene.dialogue._frames >= linger:
					await moment("%d_say_%s" % [scene.episode_id, Voice.key_of(scene.dialogue.line)])
			"card":
				if linger > 0:
					scene.card.settle()
					await _frames_pass(2)
					await moment("card_%s" % scene.card.card.get("id", ""))
			"title":
				await moment("%d_title" % scene.episode_id)
			"end":
				await moment("%d_end" % scene.episode_id)
		await get_tree().process_frame


## The scene's own solution: after a rewind, each clipboard in turn.
func _solve(scene: EpisodeScene) -> void:
	var b := scene.builder
	var id := str(b.scene.id)
	_scenes += 1
	b.rewind()
	_expect(b.since == 0 and JSON.stringify(b.world) == JSON.stringify(Judge.start(b.scene)), "%s: rewind didn't put the ship back" % id)
	_expect(b.cards == b.scene.get("start", []), "%s: rewind didn't put the clipboard back" % id)
	var steps: Array = b.scene.solution
	for i in steps.size():
		# Off with whatever the step doesn't have, then on with what it does.
		for card: String in b.cards.duplicate():
			if not (steps[i] as Array).has(card):
				b.toggle(card)
		for card: String in steps[i]:
			if not b.cards.has(card):
				b.toggle(card)
		_expect(JSON.stringify(b.docs()) == JSON.stringify(Judge.docs(b.scene, steps[i])), "%s: step %d didn't go on the clipboard as written" % [id, i + 1])
		await _frames_pass(1 + linger)
		await moment("%s_clipboard_%d" % [id, i + 1])
		b.send()
		_expect(b.view == "console", "%s: the console didn't come up after apply %d" % [id, i + 1])
		if i < steps.size() - 1:
			await _until(func() -> bool: return not b.busy, "%s: apply %d never finished" % [id, i + 1])
			_expect(scene.state == "build", "%s: won before its last apply" % id)
			await _frames_pass(1 + linger)
			await moment("%s_applied_%d" % [id, i + 1])
	await _until(func() -> bool: return scene.state != "build", "%s: the solution didn't get what the scene wants" % id)
	await _frames_pass(linger)
	await moment("%s_done" % id)


## A clipboard Kubernetes takes (or turns away) that doesn't finish the
## scene: the one the scene starts with, if it has chips to start with, or
## the first chip on the desk on its own that doesn't. Coral must say
## something about it, with no blanks left in it.
func _wrong(scene: EpisodeScene) -> void:
	var b := scene.builder
	var id := str(b.scene.id)
	await moment("%s_brief" % id)
	var before := b.commands
	var pick: Array = []
	var found := false
	for card: String in [""] + (b.scene.cards as Array):
		var chips: Array = (b.scene.get("start", []) as Array).duplicate()
		if card != "":
			for other: String in chips.duplicate():
				if Judge.slot(other) == Judge.slot(card):
					chips.erase(other)
			chips.append(card)
		var taken := Judge.take(b.scene, b.world.duplicate(true), chips)
		if not bool(taken.won):
			pick = [card] if card != "" else []
			found = true
			break
	_expect(found, "%s: every chip on its own wins" % id)
	if not found:
		return
	for card: String in pick:
		b.toggle(card)
	await _frames_pass(1 + linger)
	await moment("%s_wrong_clipboard" % id)
	b.send()
	await _until(func() -> bool: return not b.busy, "%s: the first apply never finished" % id)
	_expect(b.commands == before + 1, "%s: an apply that missed wasn't counted" % id)
	_expect(b.fails == 1 and b.said != "", "%s: Coral said nothing about an apply that missed" % id)
	_expect(not b.said.contains("{"), "%s: an unfilled blank in \"%s\"" % [id, b.said])
	await _frames_pass(1 + linger)
	await moment("%s_missed" % id)
	# Enough misses bring the hint; look at that too.
	b.note = "Hint: %s" % b.scene.hint
	await _frames_pass(2)
	b.note = ""
	# The clipboard turns over to the console and back.
	b.flip()
	_expect(b.view == "clipboard", "%s: the console didn't turn back to the clipboard" % id)
	await _frames_pass(2)
	b.flip()


## A named moment, for tests/shots.gd to photograph.
func moment(_name: String) -> void:
	pass


func _expect(ok: bool, what: String) -> void:
	if not ok and not _problems.has(what):
		_problems.append(what)


func _frames_pass(count: int) -> void:
	for _i in maxi(count, 1):
		await get_tree().process_frame


func _until(test: Callable, what: String) -> void:
	for _i in 3000:
		if test.call():
			return
		await get_tree().process_frame
	_expect(false, what)
