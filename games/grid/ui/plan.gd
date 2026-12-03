class_name Plan
extends RefCounted

## A room drawn as an architect's plan, one CSS pixel to one screen pixel:
## the room on blueprint paper, the client's drawing in dashed pencil, and
## the furniture where the stylesheet puts it, each piece in its class's
## colour with its name on it if the name fits. A piece with no width or no
## height is still drawn, as a line, so it can be found.

## The biggest room the builder's plan can hold, and one of Hugh's cards.
const ROOM := Vector2(210, 108)
const DEMO := Vector2(150, 66)


## The room's top-left corner, centred in `area`.
static func origin(area: Rect2, room: Dictionary) -> Vector2:
	return (area.position + (area.size - Vector2(float(room.w), float(room.h))) / 2.0).floor()


## Draws `room` in `area`: walls, the drawing (`goal`, may be empty), and the
## furniture at `rects`. `matched` (a bool a piece, may be empty) ticks off the
## pieces that are where the drawing has them. With `names` false, the
## pieces go unlabelled (the inspector's stamp is over them).
static func draw(canvas: CanvasItem, area: Rect2, room: Dictionary, items: Array, rects: Array, goal: Array = [], matched: Array = [], name: String = "the plan", names: bool = true) -> void:
	var at := origin(area, room)
	var inside := Rect2(at, Vector2(float(room.w), float(room.h)))
	# The walls, then the floor: blueprint paper with a faint grid every 10px.
	canvas.draw_rect(inside.grow(3), Palette.INK)
	canvas.draw_rect(inside.grow(2), Palette.CONCRETE)
	canvas.draw_rect(inside, Palette.BLUE_PALE)
	var x := 10.0
	while x < inside.size.x:
		canvas.draw_rect(Rect2(inside.position.x + x, inside.position.y, 1, inside.size.y), Color(Palette.BLUE_LIGHT, 0.35))
		x += 10.0
	var y := 10.0
	while y < inside.size.y:
		canvas.draw_rect(Rect2(inside.position.x, inside.position.y + y, inside.size.x, 1), Color(Palette.BLUE_LIGHT, 0.35))
		y += 10.0
	# The furniture, clipped to the area it's drawn in.
	for i in rects.size():
		var r: Rect2 = rects[i]
		var box := Rect2(at + r.position, r.size)
		var color := Palette.piece(str(items[i].name))
		var ok: bool = i < matched.size() and bool(matched[i])
		_piece(canvas, area, box, color, ok)
	# The client's drawing, over the top, in dashed pencil.
	for i in goal.size():
		var g: Rect2 = goal[i]
		if i < matched.size() and bool(matched[i]):
			continue
		_dashed(canvas, area, Rect2(at + g.position, g.size), Palette.RED)
	# Names last, so no piece covers another's.
	Fit.begin(area, name)
	var font := Palette.pixel()
	for i in rects.size():
		var r: Rect2 = rects[i]
		var box := Rect2(at + r.position, r.size).intersection(area)
		var words := str(items[i].name)
		var wide := Fit.width(font, words, 10)
		if names and box.size.x >= wide + 4 and box.size.y >= 9 and _alone(rects, i):
			Fit.text(canvas, font, Vector2(roundf(box.get_center().x - wide / 2.0), roundf(box.get_center().y + 3.5)), words, 10, Palette.INK)
	Fit.end()


## Whether piece `i` overlaps no other, so its name can go on it.
static func _alone(rects: Array, i: int) -> bool:
	var mine: Rect2 = rects[i]
	for j in rects.size():
		var other: Rect2 = rects[j]
		if j == i or other.size.x < 1.0 or other.size.y < 1.0:
			continue
		if minf(mine.end.x, other.end.x) - maxf(mine.position.x, other.position.x) > 0.5 \
				and minf(mine.end.y, other.end.y) - maxf(mine.position.y, other.position.y) > 0.5:
			return false
	return true


static func _piece(canvas: CanvasItem, area: Rect2, box: Rect2, color: Color, ok: bool) -> void:
	if box.size.x < 1.0 or box.size.y < 1.0:
		# Nothing to it: a line where it is.
		var line := Rect2(box.position, Vector2(maxf(box.size.x, 1.0), maxf(box.size.y, 1.0)))
		var shown := line.intersection(area)
		if shown.has_area():
			canvas.draw_rect(shown, color.darkened(0.3))
		return
	var shown := box.intersection(area)
	if not shown.has_area():
		return
	canvas.draw_rect(shown, color.darkened(0.45))
	var inner := box.grow(-1).intersection(area)
	if inner.has_area():
		canvas.draw_rect(inner, color.lightened(0.15) if ok else color)
	var top := Rect2(box.position.x + 1, box.position.y + 1, box.size.x - 2, 1).intersection(area)
	if top.has_area():
		canvas.draw_rect(top, color.lightened(0.35))


static func _dashed(canvas: CanvasItem, area: Rect2, box: Rect2, color: Color) -> void:
	var edges := [
		[box.position, Vector2(1, 0), box.size.x], [Vector2(box.position.x, box.end.y - 1), Vector2(1, 0), box.size.x],
		[box.position, Vector2(0, 1), box.size.y], [Vector2(box.end.x - 1, box.position.y), Vector2(0, 1), box.size.y],
	]
	for edge: Array in edges:
		var start: Vector2 = edge[0]
		var step: Vector2 = edge[1]
		var length: float = maxf(float(edge[2]), 1.0)
		var d := 0.0
		while d < length:
			var dash := Rect2(start + step * d, step * minf(3.0, length - d) + Vector2(1, 1) - step)
			var shown := dash.intersection(area)
			if shown.has_area():
				canvas.draw_rect(shown, color)
			d += 5.0
