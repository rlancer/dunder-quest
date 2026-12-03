extends "res://tests/bot.gd"

## The bot's run, for the trailer's camera. Recording at 1920x1080 is slow
## (a few frames a second), so it only takes its time over what the trailer
## cuts to (`PAGES` and `WANT`) and hurries through everything else: a
## wanted line of talk is held for as long as its voice takes to read it, a
## wanted scene's commands are put on the line a card at a time and run at
## the game's own speed (a Dockerfile, a line at a time, then built), and
## its SHIPSHAPE banner is left up long enough to read. A command can be run
## wrong first, on purpose (`miss`), to get Docker's own error on camera;
## the dock is then rewound, as a player would, before the solution. The
## music and the voices are muted (the trailer has its own cue, and lays the
## voice clips in itself); the effects are recorded. Logs a MARK line, keyed
## by movie frame, for every moment worth cutting to:
##
##   MARK <frame> title                      the title screen
##   MARK <frame> page <n> <seconds>         a page of the prologue, and its voice's length
##   MARK <frame> titlecard <episode>        an episode's title card
##   MARK <frame> say <episode> <who> <seconds>| <text>   a line of talk
##   MARK <frame> card <id> <seconds>        a page of the Crate's manual
##   MARK <frame> brief <scene>              the console, with an empty line
##   MARK <frame> write <scene> <try> <step> the first card of a command is about to go on
##   MARK <frame> chip <scene> <try> <step> <n> <card>
##   MARK <frame> run <scene> <try> <step>   RUN (or BUILD) is pressed
##   MARK <frame> ran <scene> <try> <step> <exit code>   Docker has answered, and the scene isn't won yet
##   MARK <frame> missed <scene> <try> <exit code>       a command meant to miss has been answered
##   MARK <frame> rewound <scene>            the dock is put back after a miss
##   MARK <frame> won <scene>                the SHIPSHAPE banner
##   MARK <frame> end <episode>              the episode's end card
##   MARK <frame> end-of-run
##
## Only wanted lines, manual pages and scenes are marked.
##
## bash trailer/capture.sh   (records at 1920x1080, so the text is sharp)
## Run with `-- prologue` for the title and the prologue's pages, or
## `-- episode=3` for one episode.

## Frames between one card going on the line and the next.
const CARD_FRAMES := 22
## Frames a finished line sits before it's run.
const WRITTEN_FRAMES := 30
## Frames Docker's answer to a command that isn't the last stays up.
const RAN_FRAMES := 70
## Frames a missed command, and what the Docker says about it, stay up.
const MISSED_FRAMES := 170
## Frames a SHIPSHAPE banner stays up.
const WON_FRAMES := 130
## Frames an episode's title card, and its end card, stay up.
const CARD_HOLD := 110
## Frames the title screen is held.
const TITLE_FRAMES := 120
## The pages of the prologue the trailer uses: berth nine, the inside of the
## Crate, the Docker, "Docker who?", the Uptime Lord, and docker run.
const PAGES := [1, 2, 3, 4, 5, 6]
## What the trailer uses of each episode. `say`: lines of talk, by how they
## start (quote marks aside). `scenes`: by id; `miss` is commands (each a
## list of cards) to run first, wrong. `cards`: manual pages, by id. `end`:
## hold the end card.
const WANT := {
	1: {
		"say": ["Woof. I am process one", "STOPPED BOXES WILL BE PRUNED"],
		"scenes": {"1c": {}},
	},
	2: {
		"say": ["Far out in the dark"],
		"scenes": {"2c": {"miss": [["docker run", "-d", "--name lamp", "-p 8080:80", "beacon"]]}},
	},
	3: {
		"say": ["The Docker is dying", "An Uptime Lord doesn't die", "Kit is a friend. I've no idea"],
		"scenes": {"3c": {}},
	},
	4: {
		"say": ["STAND DOWN", "What changes least"],
		"scenes": {"4b": {}, "4d": {}},
	},
	5: {
		"say": ["Docker. Still asking permission", "That was MY port", "Woof. Exit code zero."],
		"scenes": {"5c": {}},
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
		await _until(func() -> bool: return tree.current_scene is EpisodeScene, "episode %d didn't open" % episode)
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
			await _work(scene)
		await get_tree().process_frame
	_scene = null


## Every frame, ahead of the scene's own nodes: how long the line of talk or
## the manual page that has just come up stays. Between two of them the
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
			frames = int(secs * 60.0) + 60
			_mark("card %s %.3f" % [id, secs])
		card.auto_frames = card._frames + frames


func _wanted_line(words: String) -> bool:
	var plain := words.replace("\"", "")
	for start: String in _want.get("say", []):
		if plain.begins_with(start):
			return true
	return false


## The console: any wrong commands, a rewind, then the solution.
func _work(scene: EpisodeScene) -> void:
	var b := scene.builder
	var id := str(b.scene.id)
	var scenes: Dictionary = _want.get("scenes", {})
	var is_last := scene.scene_index == (scene.episode.scenes as Array).size() - 1
	var after := CARD_HOLD if is_last and bool(_want.get("end", false)) else 3
	# A Dockerfile is one go of every line; anything else is a command a step.
	var steps: Array = [b.scene.solution] if b.building() else b.scene.solution
	if not scenes.has(id):
		# Not for the camera: straight to the answer.
		b.instant = true
		EpisodeScene.bot_frames = 3
		for i in steps.size():
			b.clear()
			for card: String in steps[i]:
				b.toggle(card)
			b.send()
			if i < steps.size() - 1:
				await _until(func() -> bool: return not b.busy, "%s: step %d never finished" % [id, i + 1])
		await _until(func() -> bool: return scene.state != "build", "%s: the solution didn't win" % id)
		await _until(func() -> bool: return scene.state != "won", "%s: the banner never came down" % id)
		EpisodeScene.bot_frames = after
		return
	var how: Dictionary = scenes[id]
	b.instant = false
	_mark("brief %s" % id)
	await _frames_pass(30)
	var misses: Array = how.get("miss", [])
	for t in misses.size():
		await _line_up(b, id, t, 0, misses[t])
		_mark("run %s %d 0" % [id, t])
		b.send()
		await _until(func() -> bool: return not b.busy, "%s: the miss never finished" % id)
		_expect(not bool(b.last.get("won", false)), "%s: a command meant to miss didn't" % id)
		_mark("missed %s %d %d" % [id, t, _code(b)])
		await _frames_pass(MISSED_FRAMES)
	if not misses.is_empty():
		b.clear()
		b.rewind()
		_mark("rewound %s" % id)
		await _frames_pass(40)
	var t := misses.size()
	for i in steps.size():
		await _line_up(b, id, t, i, steps[i])
		_mark("run %s %d %d" % [id, t, i])
		if i == steps.size() - 1:
			EpisodeScene.bot_frames = WON_FRAMES
		b.send()
		if i < steps.size() - 1:
			await _until(func() -> bool: return not b.busy, "%s: step %d never finished" % [id, i + 1])
			_mark("ran %s %d %d %d" % [id, t, i, _code(b)])
			await _frames_pass(RAN_FRAMES)
	await _until(func() -> bool: return scene.state != "build", "%s: the solution didn't win" % id)
	_mark("won %s" % id)
	await _until(func() -> bool: return scene.state != "won", "%s: the banner never came down" % id)
	EpisodeScene.bot_frames = after


## Puts one command's cards on the line (or a Dockerfile's lines), one at a
## time, with the keys' focus on each, then on RUN.
func _line_up(b: Builder, id: String, t: int, step: int, cards: Array) -> void:
	b.clear()
	await _frames_pass(16)
	_mark("write %s %d %d" % [id, t, step])
	for n in cards.size():
		await _frames_pass(CARD_FRAMES)
		var card := str(cards[n])
		b.focus = (b.scene.cards as Array).find(card)
		b.toggle(card)
		_expect(b.cards.has(card), "%s: %s didn't go on the line" % [id, card])
		_mark("chip %s %d %d %d %s" % [id, t, step, n, card])
	await _frames_pass(WRITTEN_FRAMES)
	b.focus = (b.scene.cards as Array).size() + b.buttons().size() - 1
	await _frames_pass(10)


func _code(b: Builder) -> int:
	return int((b.last.get("result", {}) as Dictionary).get("code", 0))


func _voice_length(line: Dictionary) -> float:
	var clip := Voice.stream(line)
	return clip.get_length() if clip != null else 0.0


func _mark(text: String) -> void:
	print("MARK %d %s" % [Engine.get_process_frames() - _start_frame, text])
