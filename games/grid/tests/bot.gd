extends Node

## Plays the whole game the way a player does, without a window: the title,
## every page of the prologue (checking that each room on it ends up where
## its rule puts it), then every build from the series board. In each room
## it first signs off a card that doesn't match the drawing, and checks that
## Hugh has something to say about it; then tries to sign off an empty card,
## which can't be signed and must cost nothing; then puts the solution's
## chips on and signs it off. At the end every build must be done, with a
## star for every room, and no text anywhere may have left its panel (Fit).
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
		await _until(func() -> bool: return tree.current_scene != null and tree.current_scene.has_method("_take"), "the series board didn't come back after build %d" % id)
		await _frames_pass(4)
		await moment("board_%d" % id)
		_expect(Progress.is_cleared(id), "build %d isn't marked done" % id)
		var scenes := (Story.episode(id).scenes as Array).size()
		_expect(Progress.stars(id) == scenes, "build %d: %d stars for %d rooms done at par" % [id, Progress.stars(id), scenes])
		_expect(Progress.best_tries(id) == scenes * 2, "build %d: %d inspections counted, not %d" % [id, Progress.best_tries(id), scenes * 2])
		if id < Story.count():
			_expect(Progress.is_open(id + 1), "build %d didn't open after build %d" % [id + 1, id])
			tree.current_scene._take(id + 1)
	_expect(Progress.cleared_count() == Story.count(), "%d of %d builds done" % [Progress.cleared_count(), Story.count()])
	for key: String in Fit.breaks:
		_problems.append("%s (%s)" % [key, Fit.breaks[key]])
	for line in _problems:
		print("PROBLEM ", line)
	print("BOT result=%s builds=%d rooms=%d" % ["ok" if _problems.is_empty() else "FAIL %d" % _problems.size(), Progress.cleared_count(), _scenes])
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
			_expect(intro.demo_moved() == 1.0, "prologue page %d: its room didn't finish moving" % index)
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
						await _wrong_take(scene)
					else:
						_scenes += 1
						var id := str(b.scene.id)
						b.clear()
						for chip: String in b.scene.solution:
							b.toggle(chip)
						_expect(b.chips == b.scene.solution, "%s: its own solution didn't go on the card as written" % id)
						_expect(b.right() == (b.scene.items as Array).size(), "%s: its solution doesn't show as matching the drawing" % id)
						await _frames_pass(1 + linger)
						await moment("%s_card" % id)
						b.sign_off()
						if linger > 0:
							await _frames_pass(linger)
							await moment("%s_inspecting" % id)
						await _until(func() -> bool: return scene.state != "build", "%s: the solution wasn't signed off" % id)
						await _frames_pass(linger)
						await moment("%s_signed" % id)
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


## A card that doesn't match the drawing: the first the chips can make.
## Hugh must say what went wrong. Then an empty card, which can't be signed
## and costs nothing.
func _wrong_take(scene: EpisodeScene) -> void:
	var b := scene.builder
	var id := str(b.scene.id)
	await moment("%s_brief" % id)
	for card: Array in Judge.cards(b.scene.chips):
		var take := Judge.judge(b.scene, card)
		if take.has("refused") or bool(take.won):
			continue
		for chip: String in card:
			b.toggle(chip)
		var before := b.takes
		b.sign_off()
		await _until(func() -> bool: return not b.busy, "%s: signing off %s never finished" % [id, card])
		_expect(b.takes == before + 1, "%s: a failed inspection wasn't counted" % id)
		_expect(b.fails == 1 and b.said != "", "%s: Hugh said nothing about %s" % [id, card])
		_expect(not b.said.contains("{"), "%s: an unfilled blank in \"%s\"" % [id, b.said])
		await _frames_pass(1 + linger)
		await moment("%s_missed" % id)
		# Twice wrong brings the hint; look at that too.
		b.fails = 2
		b.note = "Hint: %s" % b.scene.hint
		await _frames_pass(2)
		b.fails = 1
		b.note = ""
		# An empty card can't be signed, and costs nothing.
		b.clear()
		b.sign_off()
		_expect(b.takes == before + 1 and not b.busy and b.said != "", "%s: an empty card cost an inspection" % id)
		await _frames_pass(2)
		await moment("%s_refused" % id)
		# One chip past par goes over budget, and Hugh says so at once.
		for spare: String in b.scene.chips:
			if (b.scene.solution as Array).has(spare) or (b.scene.solution as Array).any(func(c: String) -> bool: return Css.same_slot(c, spare)):
				continue
			for chip: String in b.scene.solution:
				b.toggle(chip)
			_expect(b.spent() == b.budget() and b.said == "", "%s: the solution doesn't cost the budget exactly" % id)
			b.toggle(spare)
			_expect(b.spent() > b.budget() and Story.stock("budget").has(b.said), "%s: going over budget said nothing" % id)
			await _frames_pass(1 + linger)
			await moment("%s_over" % id)
			b.clear()
			break
		return
	_expect(false, "%s: every card the chips make matches the drawing" % id)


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
