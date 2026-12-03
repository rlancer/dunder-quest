extends Node

## Looks at every screen the game can put up and checks that no text
## reaches past the panel it's drawn in, runs over other text, or has to be
## cut short. Every piece of text is drawn through Fit (ui/fit.gd), which
## writes down any that breaks out while `Fit.audit` is on.
##
## It goes further than a play-through does: the title and the manifest in
## every state, each page of the prologue, every line of talk, every page
## of the manual, and every scene at the console as briefed, with each card
## under the cursor, every line its cards can make and what Docker says to
## it (on the console and on the dock), the solution a command at a time, a
## dock with more boxes on it than fit, every Dockerfile a build scene's
## cards can make, and everything the Docker can say about a command or a
## line that can't run; then each episode's title card, every scene-done
## banner and each end card. All of it by keys and by touch.
##
## godot --headless --path . res://tests/layout.tscn

var _problems: PackedStringArray = []
var _screens: int = 0

const Replay := preload("res://tests/replay.gd")


func _ready() -> void:
	Progress.persist = false
	Voice.muted = true
	StageAudio.web_audio_unlocked = true
	process_mode = Node.PROCESS_MODE_ALWAYS
	_run.call_deferred()


func _run() -> void:
	var tree := get_tree()
	reparent(tree.root)
	tree.current_scene = null
	Fit.audit = true
	for touch: bool in [false, true]:
		TouchControls.active = touch
		await _title()
		await _board()
		await _prologue()
		await _talk()
		await _cards()
		await _desks(touch)
		await _overlays()
	TouchControls.active = false
	for key: String in Fit.breaks:
		_problems.append("%s (%s)" % [key, Fit.breaks[key]])
	_problems.sort()
	for line in _problems:
		print("BREAK ", line)
	print("LAYOUT result=%s screens=%d" % ["ok" if _problems.is_empty() else "FAIL %d" % _problems.size(), _screens])
	tree.quit(0 if _problems.is_empty() else 1)


func _look(frames: int = 2) -> void:
	_screens += 1
	for _i in frames:
		await get_tree().process_frame


func _clear() -> void:
	var scene := get_tree().current_scene
	if scene != null:
		scene.queue_free()
		get_tree().current_scene = null
	await get_tree().process_frame


func _stage(node: Node) -> void:
	await _clear()
	get_tree().root.add_child(node)
	get_tree().current_scene = node


func _progress(cleared: int) -> void:
	Progress.reset()
	for id in range(1, cleared + 1):
		Progress.mark_cleared(id, 99, 0)


# --- The title and the manifest ---------------------------------------------

func _title() -> void:
	for cleared: int in [0, 3]:
		_progress(cleared)
		await _clear()
		get_tree().change_scene_to_file("res://ui/boot.tscn")
		await _look(4)
		var title := get_tree().current_scene
		if cleared > 0:
			title._on_new()
			await _look()


func _board() -> void:
	for cleared: int in [0, 2, Story.count()]:
		_progress(cleared)
		Progress.just_cleared = cleared
		await _clear()
		get_tree().change_scene_to_file(Main.BOARD)
		await _look(4)
		var board := get_tree().current_scene
		for id in range(1, Story.count() + 1):
			board._selected = id
			if not Progress.is_open(id):
				board._take(id)
			await _look()


# --- The prologue --------------------------------------------------------------

func _prologue() -> void:
	await _clear()
	Main.play_intro(get_tree(), 0)
	for _i in 6:
		await get_tree().process_frame
		if get_tree().current_scene is Intro:
			break
	var intro := get_tree().current_scene as Intro
	if intro == null:
		_problems.append("the prologue didn't open")
		return
	intro.driven = true
	for index in intro.beat_count():
		intro._go(index)
		# Half written, then all there.
		intro._t = 1.0
		await _look()
		intro._t = 60.0
		await _look()


# --- Talk and cards --------------------------------------------------------------

func _talk() -> void:
	var holder := Control.new()
	holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	await _stage(holder)
	var dialogue := Dialogue.new()
	holder.add_child(dialogue)
	var lines: Array = Story.spoken_lines()
	for who: String in Story.data().cast:
		lines.append({"who": who, "text": "A."})
	for line: Dictionary in lines:
		dialogue.say(line)
		dialogue._shown = 9999.0
		await _look()
		dialogue.advanced.emit()


func _cards() -> void:
	var holder := Control.new()
	holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	await _stage(holder)
	var card := LessonCard.new()
	holder.add_child(card)
	for id: String in Story.data().cards:
		card.show_card(Story.card(id))
		await _look()
		card.settle()
		await _look()
		card._clock = 600.0
		await _look()
		card.closed.emit()


# --- The console ------------------------------------------------------------------

func _desks(touch: bool) -> void:
	var holder := Control.new()
	holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	await _stage(holder)
	var b := Builder.new()
	b.instant = true
	holder.add_child(b)
	var longest_header := ""
	for e: Dictionary in Story.episodes():
		var header := "Episode %d: %s" % [e.id, e.title]
		if header.length() > longest_header.length():
			longest_header = header
	# The longest thing a scene can still want, to fill the blanks with.
	var longest_need := ""
	for e: Dictionary in Story.episodes():
		for s: Dictionary in e.scenes:
			for w: Dictionary in [Judge.hold([]), Judge.start(s)]:
				for need: Array in Judge.unmet(s.goal, w, w, {}, []):
					if Judge.need_text(need).length() > longest_need.length():
						longest_need = Judge.need_text(need)
			for name: String in (s.goal as Dictionary).get("gone", []) + (s.goal as Dictionary).get("no_volumes", []):
				for kind: String in ["gone", "no_volumes"]:
					if Judge.need_text([kind, name]).length() > longest_need.length():
						longest_need = Judge.need_text([kind, name])
	for e: Dictionary in Story.episodes():
		var scenes: Array = e.scenes
		for i in scenes.size():
			var s: Dictionary = scenes[i]
			var which := "Scene %d of %d" % [i + 1, scenes.size()]
			# As briefed, with commands in three figures.
			b.setup(s, longest_header, which, 188)
			await _look()
			# Every card under the cursor, and every button.
			for at in (s.cards as Array).size() + b.buttons().size():
				b.focus = at
				b.queue_redraw()
				await _look(1)
			if Story.is_build(s):
				# Every Dockerfile the lines make, written and built. (By
				# touch, the ones a line or two long, and the solution.)
				for file: Array in Replay.files_of(s.cards, (s.cards as Array).size()) + [s.solution]:
					if touch and file.size() > 2 and file != s.solution:
						continue
					b.setup(s, longest_header, which, 188)
					b.cards = file.duplicate()
					b.queue_redraw()
					await _look(1)
					b.send()
					await _look(2)
			else:
				# Every line the cards can make, from the scene's start, and
				# what's on the console and the dock afterwards. (By touch,
				# the solution's own.)
				var lines: Array = (s.solution as Array).duplicate() if touch else Replay.lines_of(s)
				for cards: Array in lines:
					b.setup(s, longest_header, which, 188)
					b.cards = cards.duplicate()
					b.queue_redraw()
					await _look(1)
					b.send()
					await _look(2)
				# The solution, a command at a time, on one console.
				b.setup(s, longest_header, which, 188)
				for cards: Array in s.solution:
					b._won = false
					b.busy = false
					b.cards = cards.duplicate()
					b.send()
					await _look(2)
				# A dock with more on it than fits, and a console full of it.
				b.setup(s, longest_header, which, 188)
				for n in 14:
					for text: String in ["docker run postcard", "docker run -d beacon", "docker ps -a"]:
						var result := Docker.run(b.world, Docker.words(text))
						b._log("$ " + text, result)
					b.arrived = b.transcript.size()
					b.queue_redraw()
					await _look(1)
				b.since = 3
				b.rewind()
				await _look(1)
			# A line partway through arriving.
			b.setup(s, longest_header, which, 188)
			b.cards = (s.solution if Story.is_build(s) else s.solution[0] as Array).duplicate()
			b.instant = false
			b.send()
			await _look(1)
			b.instant = true
			b.busy = false
			# Everything the Docker can say about a command, at its longest,
			# with the hint under it, and the hint on its own.
			var stock: Dictionary = Story.data().stock
			for why: String in stock:
				if why in ["par", "over"]:
					continue
				for template: String in stock[why]:
					b.said = template.replace("{token}", "docker network create").replace("{need}", longest_need)
					for note: String in ["", "Hint: %s" % s.hint]:
						b.note = note
						b.queue_redraw()
						await _look(1)
			# And about a line that can't run.
			b.note = ""
			for key: String in Story.data().errors:
				b.said = Story.error_text(key).replace("{token}", "--network")
				b.queue_redraw()
				await _look(1)
			b.said = ""
			b.note = "Hint: %s" % s.hint
			b.queue_redraw()
			await _look()


# --- Title cards, order-up banners, end cards --------------------------------------

func _overlays() -> void:
	EpisodeScene.still = true
	for e: Dictionary in Story.episodes():
		for best: int in [0, 7]:
			_progress(0)
			if best > 0:
				Progress.mark_cleared(int(e.id), best, 1)
			var scene := EpisodeScene.new()
			scene.episode_id = int(e.id)
			await _stage(scene)
			scene.state = "title"
			scene._show_overlay(true)
			await _look()
			scene._esc_armed = 2.0
			await _look()
			scene._esc_armed = 0.0
			var scenes: Array = e.scenes
			scene.builder.visible = true
			for i in scenes.size():
				scene.scene = scenes[i]
				scene.scene_index = i
				scene.builder.setup(scenes[i], "Episode", "Scene", 0)
				for extra: int in [0, 1, 11]:
					scene._score = Story.par(scenes[i]) + extra
					for quip: String in Story.stock("par") + Story.stock("over"):
						scene._quip = quip
						scene.state = "won"
						scene._show_overlay(true)
						await _look(1)
			scene.builder.visible = false
			scene.takes = 188
			scene.stars = scenes.size()
			scene.state = "end"
			scene._show_overlay(true)
			await _look()
	EpisodeScene.still = false
	await _clear()
