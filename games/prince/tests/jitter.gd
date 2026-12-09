extends Node

## Everything that could make the Prince shift about when he shouldn't.
##
## Mashes the controls in every room and reports any frame where he moves
## further than running, jumping or falling can carry him while play carries
## on (no rewind, no death), where the floor flickers out from under him,
## where he's inside something solid, or where he tucks his legs without
## having jumped. Also pulls levers and commits at random, so gates and
## bridges change under him.
##
## Before that, three things on their own: his head is at the same height in
## the sheet's air frames as in the ones on his feet (so his body doesn't
## drop when he jumps and spring up as he falls), a gate that shuts on him
## puts him beside it, and he stands still after the dagger is put away.
##
##     godot --headless --fixed-fps 60 --path . res://tests/jitter.tscn    # JITTER result=ok

const FRAMES := 60 * 40
## Most he can move in one frame: a run step across, the fastest fall down.
const MAX_STEP := Vector2(Prince.RUN / 60.0 + 0.6, Prince.MAX_FALL / 60.0 + 0.6)

var _fails: PackedStringArray = []


func _ready() -> void:
	Progress.persist = false
	Room.test_fast = true
	StageAudio.web_audio_unlocked = true
	_run.call_deferred()


func _run() -> void:
	var tree := get_tree()
	reparent(tree.root)
	tree.current_scene = null
	_sheet()
	await _shut_in()
	await _sheathed()
	var rng := RandomNumberGenerator.new()
	for id in range(1, Story.count() + 1):
		for seed_value in 4:
			rng.seed = id * 100 + seed_value
			await _mash(id, rng)
	for action in [&"move_left", &"move_right", &"jump", &"dagger"]:
		Input.action_release(action)
	print("JITTER result=%s" % ("ok" if _fails.is_empty() else "FAIL (%d)\n  " % _fails.size() + "\n  ".join(_fails.slice(0, 25))))
	tree.quit(0 if _fails.is_empty() else 1)


## The row his hair is on, frame by frame: the middle of every texel in the
## darkest of his colours (tools/paint.py's HAIR, which nothing else wears).
func _sheet() -> void:
	var image := Prince.SHEET.get_image()
	var hair := Color("2a1c1a")
	var rows := PackedFloat32Array()
	for frame in Prince.F_DAGGER + 1:
		var sum := 0.0
		var count := 0
		for y in int(Prince.TEXELS.y):
			for x in int(Prince.TEXELS.x):
				if image.get_pixel(frame * int(Prince.TEXELS.x) + x, y).is_equal_approx(hair):
					sum += y
					count += 1
		rows.append(sum / maxf(count, 1.0))
	# Texels, two to a room pixel.
	var low := rows[Prince.F_IDLE]
	var high := rows[Prince.F_IDLE]
	for frame in range(Prince.F_IDLE, Prince.F_RUN + Prince.RUN_FRAMES):
		low = minf(low, rows[frame])
		high = maxf(high, rows[frame])
	for frame: int in [Prince.F_JUMP, Prince.F_APEX, Prince.F_FALL, Prince.F_DAGGER]:
		if rows[frame] < low - 1.0 or rows[frame] > high + 1.0:
			_fails.append("sheet frame %d: his head is on row %.1f, and on his feet it's on rows %.1f to %.1f" % [frame, rows[frame], low, high])
	if rows[Prince.F_LAND] > high + 4.0:
		_fails.append("sheet frame %d: landing drops his head to row %.1f, from %.1f" % [Prince.F_LAND, rows[Prince.F_LAND], high])


## A fresh room, past its title card.
func _enter(id: int) -> Room:
	var tree := get_tree()
	Main.play(tree, id)
	for _i in 30:
		await tree.physics_frame
	return tree.current_scene as Room


## Room 3's portcullis, opened and sealed, then that seal reverted while he
## stands in the gateway (in the middle of it, and half in at either side):
## the gate shuts on him, and puts him out no further than it has to.
func _shut_in() -> void:
	for lean: float in [0.0, -10.0, 10.0]:
		await _shut_on(lean)


func _shut_on(lean: float) -> void:
	var tree := get_tree()
	var room := await _enter(3)
	var gate := Vector2i(-1, -1)
	for row in Room.ROWS:
		for col in Room.COLS:
			if String(room.thing(col, row).get("file", "")) == "portcullis":
				gate = Vector2i(col, row)
	Steps.run(room.repo, room.level, ["set", "portcullis", "open"])
	Steps.run(room.repo, room.level, ["commit"])
	var sealed := room.repo.head_sha()
	var floor_y := float(gate.y + 1) * Room.T
	var stood := Vector2((gate.x + 0.5) * Room.T + lean, floor_y)
	room.prince.place(stood)
	room.draw_dagger()
	room.console.press("menu:revert")
	await tree.process_frame
	await tree.process_frame
	room.console.press("pick:" + sealed)
	await tree.process_frame
	if room.value("portcullis") == "open" or room.state != "play":
		_fails.append("room 3: the revert didn't shut the portcullis (state %s)" % room.state)
		return
	Input.action_press(&"jump")
	for frame in 60:
		await tree.physics_frame
		var prince := room.prince
		var shoved := absf(prince.pos.x - stood.x)
		if prince.inside_solid() or prince.pos.y > floor_y + 0.01 or not prince.alive or shoved > (Room.T + Prince.WIDTH) / 2.0 - absf(lean) + 0.01:
			_fails.append("room 3 frame %d: the gate shut on him at %s and left him at %s (alive %s)" % [frame, stood, prince.pos, prince.alive])
			break
	Input.action_release(&"jump")


## Running when the dagger is drawn, keys let go while it's out: he's where
## he stopped when it's put away.
func _sheathed() -> void:
	var tree := get_tree()
	var room := await _enter(1)
	Input.action_press(&"move_right")
	for _i in 30:
		await tree.physics_frame
	room.draw_dagger()
	Input.action_release(&"move_right")
	var at := room.prince.pos
	for _i in 5:
		await tree.physics_frame
	room.sheathe()
	for _i in 30:
		await tree.physics_frame
	if not room.prince.pos.is_equal_approx(at):
		_fails.append("room 1: drew the dagger at %s, and was at %s after putting it away" % [at, room.prince.pos])


func _mash(id: int, rng: RandomNumberGenerator) -> void:
	var tree := get_tree()
	var room := await _enter(id)
	var last := room.prince.pos
	var last_state := room.state
	var last_cmds := room.commands_run
	var hold := 0
	var was_floor := true
	var leapt := false
	for frame in FRAMES:
		if not is_instance_valid(room) or tree.current_scene != room:
			return
		if hold <= 0:
			hold = rng.randi_range(4, 50)
			for action in [&"move_left", &"move_right", &"jump"]:
				Input.action_release(action)
			var pick := rng.randi_range(0, 9)
			if pick < 5:
				Input.action_press(&"move_right")
			elif pick < 8:
				Input.action_press(&"move_left")
			if rng.randf() < 0.45:
				Input.action_press(&"jump")
		hold -= 1
		# Now and then, the dagger: any button that's there.
		if room.state == "play" and rng.randf() < 0.004:
			room.draw_dagger()
		if room.state == "dagger":
			var acts := room.console.acts()
			acts = Array(acts).filter(func(a: String) -> bool: return a != "restart")
			if acts.is_empty():
				return
			room.console.press(acts[rng.randi_range(0, acts.size() - 1)])
			await tree.process_frame
		await tree.physics_frame
		if not is_instance_valid(room) or tree.current_scene != room:
			return
		var now := room.prince.pos
		var moved := (now - last).abs()
		var steady := room.state == "play" and last_state == "play" and room.commands_run == last_cmds
		if steady and room.prince.alive and (moved.x > MAX_STEP.x or moved.y > MAX_STEP.y):
			_fails.append("room %d frame %d: %s -> %s (on_floor %s, vel %s)" % [id, frame, last, now, room.prince.on_floor, room.prince.vel])
		# And the floor never flickers out from under him.
		if steady and room.prince.alive:
			var fell := not room.prince.on_floor and was_floor and not room.prince.jumped and absf(now.y - last.y) < 1.0 and room.is_solid(floori(now.x / Room.T), floori((now.y + 1.0) / Room.T))
			if fell:
				_fails.append("room %d frame %d: %s %s -> %s vel %s" % [id, frame, "the floor flickered under him", last, now, room.prince.vel])
		if room.state == "play" and room.prince.alive:
			if room.prince.inside_solid():
				_fails.append("room %d frame %d: he's inside something solid at %s" % [id, frame, now])
			# Tucked legs are for a jump, not for walking off a ledge.
			leapt = not room.prince.on_floor and (leapt or room.prince.jumped)
			if not room.prince.on_floor and not leapt and room.prince._frame() != Prince.F_FALL:
				_fails.append("room %d frame %d: off a ledge at %s in frame %d of the sheet" % [id, frame, now, room.prince._frame()])
		was_floor = room.prince.on_floor
		last = now
		last_state = room.state
		last_cmds = room.commands_run
		if room.state == "clear" or room.state == "timeout":
			return
