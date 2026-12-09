class_name Prince
extends Node2D

## The Prince: runs, jumps, dies. He moves on the room's tile grid with his
## own box collision (no physics engine), so every run plays out the same
## and the bot's jumps land where a player's would.

const SHEET := preload("res://assets/sprites/prince.png")
const SHARP := preload("res://world/sharp_pixels.gdshader")
## A frame of the sheet is 64x64 texels, painted at twice the room's pixel
## density, and drawn into 32x32 room pixels (tools/paint.py). On the floor
## his feet are on the frame's bottom row; in the air his hips are where they
## are when he stands, so his body keeps its place when the frame changes.
const TEXELS := Vector2(64, 64)
const FRAME := Vector2(32, 32)
## Frames on the sheet, in tools/paint.py's PRINCE_FRAMES order.
const F_IDLE := 0
const F_RUN := 2
const RUN_FRAMES := 10
const F_JUMP := 12
const F_APEX := 13
const F_FALL := 14
const F_LAND := 15
const F_DEAD := 16
const F_DAGGER := 17
## Room pixels run per ten-frame stride, so his feet keep pace with the floor.
const STRIDE := 56.0
const LAND_TIME := 0.1
const WIDTH := 10.0
const HEIGHT := 26.0
const RUN := 96.0
const ACCEL := 900.0
const GRAVITY := 980.0
const JUMP := 290.0
const MAX_FALL := 420.0
## A jump still counts this long after walking off a ledge, or before landing.
const COYOTE := 0.09
const BUFFER := 0.12

var room: Room
## His feet, centre.
var pos: Vector2 = Vector2.ZERO
var vel: Vector2 = Vector2.ZERO
var on_floor: bool = false
var alive: bool = true
var facing: float = 1.0
## Holding the dagger up (while its console is open, or the sands rewind).
var dagger_up: bool = false
var landed: bool = false
var jumped: bool = false

var _coyote: float = 0.0
var _buffer: float = 0.0
var _clock: float = 0.0
var _stride: float = 0.0
var _land: float = 0.0
## In the air because he jumped, not because he walked off a ledge.
var _leapt: bool = false
## Where he stood a step ago and where he stands now: he's drawn between them.
var _was: Vector2 = Vector2.ZERO
var _now: Vector2 = Vector2.ZERO


func _ready() -> void:
	# Two texels to a room pixel, kept even squares at any window scale.
	var sharp := ShaderMaterial.new()
	sharp.shader = SHARP
	material = sharp


func place(at: Vector2) -> void:
	pos = at
	vel = Vector2.ZERO
	alive = true
	on_floor = true
	_coyote = 0.0
	_buffer = 0.0
	_leapt = false
	_land = 0.0
	_was = pos
	_now = pos
	position = _on_screen(pos)
	queue_redraw()


func die() -> void:
	alive = false
	vel.x = 0.0


func box() -> Rect2:
	return Rect2(pos.x - WIDTH / 2.0, pos.y - HEIGHT, WIDTH, HEIGHT)


## One step of play. `dir` is -1, 0 or 1.
func step(delta: float, dir: float, jump_pressed: bool, jump_held: bool) -> void:
	_clock += delta
	landed = false
	jumped = false
	if not alive:
		dir = 0.0
		jump_pressed = false
	else:
		_shove_out()
	vel.x = move_toward(vel.x, dir * RUN, ACCEL * delta)
	if dir != 0.0:
		facing = signf(dir)
	_coyote = COYOTE if on_floor else maxf(0.0, _coyote - delta)
	_buffer = BUFFER if jump_pressed else maxf(0.0, _buffer - delta)
	if _buffer > 0.0 and _coyote > 0.0:
		vel.y = -JUMP
		_buffer = 0.0
		_coyote = 0.0
		on_floor = false
		jumped = true
		_leapt = true
	elif vel.y < 0.0 and not jump_held:
		# A short hop for a tap.
		vel.y = maxf(vel.y, -JUMP * 0.45)
	vel.y = minf(vel.y + GRAVITY * delta, MAX_FALL)
	_move_x(vel.x * delta)
	var was_on_floor := on_floor
	_move_y(vel.y * delta)
	landed = on_floor and not was_on_floor
	if on_floor:
		_leapt = false
	_stride = fmod(_stride + absf(vel.x) * delta, STRIDE) if on_floor else 0.0
	_land = LAND_TIME if landed else maxf(0.0, _land - delta)
	queue_redraw()


## Runs after the room's step (a parent goes first), so `_was` and `_now` are
## his last two places, and the same place twice when he hasn't been moved.
func _physics_process(_delta: float) -> void:
	_was = _now
	_now = pos


## Play steps sixty times a second and the screen is drawn at its own rate
## (144 a second, say, or a browser's uneven frames), so some frames would
## show two steps and some none, and he'd stutter. He's drawn between his
## last two places instead, by how far this frame is into the step.
func _process(_delta: float) -> void:
	position = _on_screen(_was.lerp(_now, Engine.get_physics_interpolation_fraction()))


## The nearest whole screen pixel. Whole room pixels are several screen
## pixels each, and at 1.6 room pixels a step a run came out as steps of two,
## one, two: a shudder.
func _on_screen(at: Vector2) -> Vector2:
	var zoom := get_viewport().get_stretch_transform().get_scale() if is_inside_tree() else Vector2.ONE
	if zoom.x <= 0.0 or zoom.y <= 0.0:
		return at.round()
	return (at * zoom).round() / zoom


## The columns of anything solid his box is in, with his feet at `at`.
func _solid_columns(at: Vector2) -> Array[int]:
	var found: Array[int] = []
	for col in range(floori((at.x - WIDTH / 2.0) / Room.T), floori((at.x + WIDTH / 2.0 - 0.001) / Room.T) + 1):
		for row in range(floori((at.y - HEIGHT) / Room.T), floori((at.y - 0.001) / Room.T) + 1):
			if room.is_solid(col, row):
				found.append(col)
				break
	return found


## Whether his box, with his feet at `at`, is in something solid.
func inside_solid(at: Vector2 = pos) -> bool:
	return not _solid_columns(at).is_empty()


## A gate can shut where he stands (a revert, a merge, the Vizier's seal). It
## shoulders him out to its nearer side: left inside it, a jump would knock
## him down through the floor.
func _shove_out() -> void:
	var columns := _solid_columns(pos)
	if columns.is_empty():
		return
	var left := Vector2(columns[0] * Room.T - WIDTH / 2.0, pos.y)
	var right := Vector2((columns[-1] + 1) * Room.T + WIDTH / 2.0, pos.y)
	var sides := [left, right] if pos.x - left.x <= right.x - pos.x else [right, left]
	for side: Vector2 in sides:
		if not inside_solid(side):
			pos.x = side.x
			vel.x = 0.0
			return


func _move_x(amount: float) -> void:
	if amount == 0.0:
		return
	pos.x += amount
	var rect := box()
	var edge := rect.end.x if amount > 0.0 else rect.position.x
	var col := floori((edge - (0.001 if amount > 0.0 else 0.0)) / Room.T)
	for row in range(floori(rect.position.y / Room.T), floori((rect.end.y - 0.001) / Room.T) + 1):
		if room.is_solid(col, row):
			pos.x = col * Room.T - WIDTH / 2.0 if amount > 0.0 else (col + 1) * Room.T + WIDTH / 2.0
			vel.x = 0.0
			return


func _move_y(amount: float) -> void:
	pos.y += amount
	on_floor = false
	var rect := box()
	var first := floori(rect.position.x / Room.T)
	var last := floori((rect.end.x - 0.001) / Room.T)
	if amount >= 0.0:
		var row := floori(rect.end.y / Room.T)
		for col in range(first, last + 1):
			# Only a floor he was above, so he never snaps up through a wall's side.
			if room.is_solid(col, row) and rect.end.y - amount <= row * Room.T + 0.01:
				pos.y = row * Room.T
				vel.y = 0.0
				on_floor = true
				return
	else:
		var row := floori(rect.position.y / Room.T)
		for col in range(first, last + 1):
			if room.is_solid(col, row):
				pos.y = (row + 1) * Room.T + HEIGHT
				vel.y = 0.0
				return


func _frame() -> int:
	if not alive:
		return F_DEAD
	if dagger_up:
		return F_DAGGER
	if not on_floor:
		# Off a ledge he just drops; the tucked legs are for a jump.
		if not _leapt:
			return F_FALL
		if vel.y < -90.0:
			return F_JUMP
		return F_APEX if vel.y < 90.0 else F_FALL
	if absf(vel.x) > 8.0:
		return F_RUN + int(_stride / STRIDE * RUN_FRAMES) % RUN_FRAMES
	if _land > 0.0:
		return F_LAND
	return F_IDLE + int(_clock * 1.2) % 2


func _draw() -> void:
	var source := Rect2(_frame() * TEXELS.x, 0, TEXELS.x, TEXELS.y)
	var dest := Rect2(-FRAME.x / 2.0, -FRAME.y, FRAME.x, FRAME.y)
	if facing < 0.0:
		dest = Rect2(FRAME.x / 2.0, -FRAME.y, -FRAME.x, FRAME.y)
	draw_texture_rect_region(SHEET, dest, source)
