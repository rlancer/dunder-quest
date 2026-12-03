extends "res://tests/bot.gd"

## The bot's run, for the trailer's camera. Recording at 1920x1080 is slow
## (a few frames a second), so it only takes its time over what the trailer
## cuts to (`PAGES` and `WANT`) and hurries through everything else: a
## wanted line of talk is held for as long as its voice takes to read it, a
## wanted piece to camera until its room has moved and Hugh has read it, a
## wanted room's card is made a chip at a time and signed off at the game's
## own speed, and its SIGNED OFF banner is left up long enough to read. A
## room's `steps` can sign off a wrong card first, on purpose, or put on a
## chip too many, to get the inspector's verdict, what Hugh says about it,
## and the budget going red, on camera. The music and the voices are muted
## (the trailer has its own cue, and lays the voice clips in itself); the
## effects are recorded. Logs a MARK line, keyed by movie frame, for every
## moment worth cutting to:
##
##   MARK <frame> title                      the title screen
##   MARK <frame> page <n> <seconds>         a page of the prologue, and its voice's length
##   MARK <frame> titlecard <build>          a build's title card
##   MARK <frame> say <build> <who> <seconds>| <text>   a line of talk
##   MARK <frame> card <id> <seconds>        one of Hugh's pieces to camera
##   MARK <frame> brief <room>               the drawing board, with an empty card
##   MARK <frame> chip <room> <n> <chip>     a chip goes on (or comes off) the card
##   MARK <frame> over <room>                the card has just gone over budget
##   MARK <frame> sign <room> <n>            the n-th sign-off: the stamp comes down
##   MARK <frame> missed <room> <n>| <what Hugh says>   the inspection failed
##   MARK <frame> won <room>                 the SIGNED OFF banner
##   MARK <frame> end <build>                the build's reveal
##   MARK <frame> end-of-run
##
## Only wanted lines, pieces to camera and rooms are marked.
##
## bash trailer/capture.sh   (records at 1920x1080, so the text is sharp)
## Run with `-- prologue` for the title and the prologue's pages, or
## `-- episode=3` for one build.

## Frames between one chip going on the card and the next.
const CHIP_FRAMES := 30
## Frames a finished card sits before it's signed off.
const WRITTEN_FRAMES := 40
## Frames a failed inspection, and what Hugh says about it, stay up.
const MISSED_FRAMES := 170
## Frames a card over budget stays up, with Hugh's word on it.
const OVER_FRAMES := 240
## Frames a SIGNED OFF banner stays up.
const WON_FRAMES := 150
## Frames a build's title card, and its reveal, stay up.
const CARD_HOLD := 110
## Frames the title screen is held.
const TITLE_FRAMES := 120
## The pages of the prologue the trailer uses: the muddy field, Hugh, the
## boxes that stack, one rule, a change of rule, and Big Al.
const PAGES := [0, 1, 3, 4, 5, 6, 7]
## What the trailer uses of each build. `say`: lines of talk, by how they
## start. `cards`: Hugh's pieces to camera, by id. `rooms`: by id, each with
## its `steps` (a chip toggles on or off the card, "SIGN" signs it off; the
## solution, then "SIGN", if there are none). `end`: hold the reveal.
const WANT := {
	1: {
		"say": ["We bought it", "I've drawn exactly", "They've hired an architect", "Three coats, one brolly"],
		"cards": ["flex"],
		"rooms": {"1a": {}, "1b": {}},
	},
	2: {
		"say": ["In a kitchen, everything", "Big Al, site foreman", "The same gap above"],
		"rooms": {
			"2d": {"steps": ["flex-direction: column", "justify-content: space-around", "SIGN", "justify-content: space-evenly", "SIGN"]},
		},
	},
	3: {
		"say": ["It's cosy", "For thirty years", "Biscuit stole"],
		"rooms": {
			"3a": {},
			"3b": {"steps": ["align-items: flex-end", "gap: 20px", "SIGN", "gap: 10px", "SIGN"]},
		},
	},
	4: {
		"say": ["I've got a Gantt chart", "He's had me take", "That sofa's longer"],
		"rooms": {
			"4a": {"steps": ["align-items: flex-end", ".sofa flex-grow: 1", "justify-content: center", "OVER", "justify-content: center", "SIGN"]},
			"4c": {},
		},
	},
	5: {
		"say": ["Julian wanted glass", "The glass arrives", "I did not carry it", "Every room in its place", "I moved the sofa.", "Flexbox for a row"],
		"cards": ["grid"],
		"rooms": {"5a": {}, "5c": {}, "5d": {}},
		"end": true,
	},
}

var _start_frame := 0
var _line: Dictionary = {}
var _card: Dictionary = {}
var _want: Dictionary = {}
var _scene: EpisodeScene


func _ready() -> void:
	super()
	# The bot's audit draws every animation finished; the camera wants them playing.
	Fit.audit = false
	_start_frame = Engine.get_process_frames()
	AudioServer.set_bus_mute(AudioServer.get_bus_index(&"Music"), true)


func _run() -> void:
	var tree := get_tree()
	reparent(tree.root)
	tree.current_scene = null
	var episode := 0
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("episode="):
			episode = int(arg.get_slice("=", 1))
	if episode > 0:
		_want = WANT.get(episode, {})
		EpisodeScene.bot_frames = CARD_HOLD
		Main.play_episode(tree, episode)
		await _until(func() -> bool: return tree.current_scene is EpisodeScene, "build %d didn't open" % episode)
		await _film(tree.current_scene as EpisodeScene)
	else:
		tree.change_scene_to_file("res://ui/boot.tscn")
		await _frames_pass(20)
		_mark("title")
		await _frames_pass(TITLE_FRAMES)
		Main.play_intro(tree, 0)
		await _until(func() -> bool: return tree.current_scene is Intro, "the prologue didn't open")
		var intro := tree.current_scene as Intro
		intro.driven = true
		# Nobody's going to press it.
		intro._skip.visible = false
		for page: int in PAGES:
			intro._go(page)
			var b := intro.beat()
			var line := {"who": str(b.get("who", "narrator")), "text": str(b.text)}
			if b.has("say"):
				line["say"] = b.say
			var secs := _voice_length(line)
			_mark("page %d %.3f" % [page, secs])
			await _frames_pass(int((maxf(intro._done_at(), secs) + 0.8) * 60.0))
	_mark("end-of-run")
	for line in _problems:
		print("PROBLEM ", line)
	tree.quit(0 if _problems.is_empty() else 1)


func _film(scene: EpisodeScene) -> void:
	_scene = scene
	var seen := ""
	while is_instance_valid(scene) and scene.state != "leaving":
		if scene.state != seen:
			seen = scene.state
			if seen == "title":
				_mark("titlecard %d" % scene.episode_id)
			elif seen == "talk":
				EpisodeScene.bot_frames = 3
			elif seen == "end":
				_mark("end %d" % scene.episode_id)
		if scene.state == "build" and not scene.builder.busy:
			await _write(scene)
		await get_tree().process_frame
	_scene = null


## Every frame, ahead of the scene's own nodes: how long the line of talk or
## the piece to camera that has just come up stays. Between two of them the
## hold is left long, so the next can't turn its own page before it's seen.
func _process(_delta: float) -> void:
	var scene := _scene
	if scene == null or not is_instance_valid(scene) or scene.dialogue == null:
		return
	var talk := scene.dialogue
	if not talk.active:
		talk.auto_frames = 1 << 30
	elif not is_same(talk.line, _line):
		_line = talk.line
		var words := str(_line.get("text", ""))
		var frames := 1
		if _wanted_line(words):
			var secs := _voice_length(_line)
			frames = int(maxf(secs, words.length() / Dialogue.TYPE) * 60.0) + 30
			_mark("say %d %s %.3f| %s" % [scene.episode_id, _line.get("who", "narrator"), secs, words])
		talk.auto_frames = talk._frames + frames
	var card := scene.card
	if not card.active:
		card.auto_frames = 1 << 30
	elif not is_same(card.card, _card):
		_card = card.card
		var frames := 1
		var id := str(_card.get("id", ""))
		if (_want.get("cards", []) as Array).has(id):
			var secs := _voice_length(LessonCard.spoken(_card))
			frames = int(maxf(secs, LessonCard.ON + LessonCard.MOVE + 1.5) * 60.0) + 60
			_mark("card %s %.3f" % [id, secs])
		card.auto_frames = card._frames + frames


func _wanted_line(words: String) -> bool:
	for start: String in _want.get("say", []):
		if words.begins_with(start):
			return true
	return false


## The drawing board: the room's steps, a chip at a time, signed off at the
## game's own speed.
func _write(scene: EpisodeScene) -> void:
	var b := scene.builder
	var id := str(b.scene.id)
	var rooms: Dictionary = _want.get("rooms", {})
	var is_last := scene.scene_index == (scene.episode.scenes as Array).size() - 1
	var after := CARD_HOLD if is_last and bool(_want.get("end", false)) else 3
	if not rooms.has(id):
		# Not for the camera: straight to the answer.
		b.instant = true
		EpisodeScene.bot_frames = 3
		b.clear()
		for chip: String in b.scene.solution:
			b.toggle(chip)
		b.sign_off()
		await _until(func() -> bool: return scene.state != "build", "%s: the solution didn't win" % id)
		await _until(func() -> bool: return scene.state != "won", "%s: the banner never came down" % id)
		EpisodeScene.bot_frames = after
		return
	var steps: Array = (rooms[id] as Dictionary).get("steps", [])
	if steps.is_empty():
		steps = (b.scene.solution as Array).duplicate()
		steps.append("SIGN")
	b.instant = false
	_mark("brief %s" % id)
	await _frames_pass(40)
	var chip_n := 0
	var signs := 0
	for step: String in steps:
		if step == "OVER":
			_expect(b.spent() > b.budget(), "%s: the card isn't over budget" % id)
			_mark("over %s" % id)
			await _frames_pass(OVER_FRAMES)
			continue
		if step != "SIGN":
			await _frames_pass(CHIP_FRAMES)
			b.focus = (b.scene.chips as Array).find(step)
			b.toggle(step)
			_mark("chip %s %d %s" % [id, chip_n, step])
			chip_n += 1
			continue
		await _frames_pass(WRITTEN_FRAMES)
		b.focus = (b.scene.chips as Array).size() + 2
		await _frames_pass(12)
		_mark("sign %s %d" % [id, signs])
		signs += 1
		EpisodeScene.bot_frames = WON_FRAMES
		b.sign_off()
		await _until(func() -> bool: return not b.busy or scene.state != "build", "%s: the inspection never finished" % id)
		if scene.state != "build":
			_mark("won %s" % id)
			_expect(b.chips.size() <= b.par(), "%s: signed off over budget" % id)
			await _until(func() -> bool: return scene.state != "won", "%s: the banner never came down" % id)
			EpisodeScene.bot_frames = after
			return
		_mark("missed %s %d| %s" % [id, signs - 1, b.said])
		await _frames_pass(MISSED_FRAMES)
	_expect(false, "%s: the steps never signed it off" % id)


func _voice_length(line: Dictionary) -> float:
	var clip := Voice.stream(line)
	return clip.get_length() if clip != null else 0.0


func _mark(text: String) -> void:
	print("MARK %d %s" % [Engine.get_process_frames() - _start_frame, text])
