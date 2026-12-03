class_name Css
extends RefCounted

## The game's CSS: a stylesheet made from chips, and the layout a browser
## gives it. Every room is a box (the container, `.hall`), and the furniture
## are boxes in it (`.coats`, `.bench`): empty elements with a width and a
## height, or without, and nothing else (no margins, padding, borders or
## text), so where each one lands is decided by layout alone.
##
## It lays out the part of CSS the game teaches, the way the CSS
## specifications say and Chrome does:
##
## - `display: block` (the default): boxes stack down the page, each as wide
##   as the room unless it has a width;
## - `display: flex` (CSS Flexbox): `flex-direction`, `flex-wrap`,
##   `justify-content`, `align-items` and `align-self`, `gap`, `order`, and
##   `flex-grow`, `flex-shrink`, `flex-basis` and the `flex` shorthand, with
##   the flexible-lengths algorithm, freezing and all;
## - `display: grid` (CSS Grid): `grid-template-columns` and
##   `grid-template-rows` in px, fr, auto and `repeat()`, `gap`, and
##   `grid-column` and `grid-row` by line number (negative ones too) and by
##   span, with the auto-placement algorithm and implicit tracks, and auto
##   tracks sized to the boxes in them that have a size of their own.
##
## Two things it doesn't model, and says so in `unsupported` rather than
## guess: a grid line before the first (a negative line past the start,
## which makes tracks ahead of the grid), and a box with a size spanning
## several tracks that are sized to their contents. tests/fuzz.gd skips
## them, and tests/replay.gd fails if any room ever asks for one.
##
## tests/verify_css.ts puts every stylesheet the game can make into a real
## browser (headless Chrome) and demands the same box for every piece of
## furniture, to within a tenth of a pixel (Chrome lays out in 64ths).

## The properties the chips may set, and the values each takes ("px": a length).
const PROPS := {
	"display": ["block", "flex", "grid"],
	"flex-direction": ["row", "row-reverse", "column", "column-reverse"],
	"flex-wrap": ["nowrap", "wrap"],
	"justify-content": ["flex-start", "flex-end", "center", "space-between", "space-around", "space-evenly"],
	"align-items": ["stretch", "flex-start", "flex-end", "center"],
	"align-self": ["auto", "stretch", "flex-start", "flex-end", "center"],
	"gap": "px",
	"row-gap": "px",
	"column-gap": "px",
	"order": "int",
	"flex-grow": "number",
	"flex-shrink": "number",
	"flex-basis": "px",
	"flex": "flex",
	"width": "px",
	"height": "px",
	"grid-template-columns": "tracks",
	"grid-template-rows": "tracks",
	"grid-column": "place",
	"grid-row": "place",
}


## Set when a layout asks for something the game doesn't lay out (a
## negative grid line that reaches before the grid's first line, which
## would add tracks at the start). Nothing the game offers does that, and
## tests/replay.gd makes sure of it.
static var unsupported: String = ""


# --- Chips and stylesheets -------------------------------------------------------

## A chip, as {"sel", "prop", "value"}. A chip for the room is just its
## declaration (`display: flex`); one for a piece of furniture starts with
## its class (`.rug flex-grow: 1`). `sel` is "" for the room.
static func chip(text: String) -> Dictionary:
	var sel := ""
	var rest := text
	if text.begins_with("."):
		var space := text.find(" ")
		sel = text.substr(1, space - 1)
		rest = text.substr(space + 1)
	var colon := rest.find(":")
	if colon < 0:
		return {"sel": sel, "prop": "", "value": ""}
	return {"sel": sel, "prop": rest.left(colon).strip_edges(), "value": rest.substr(colon + 1).strip_edges()}


## The declaration a chip writes, as it reads on the card: `flex-grow: 1`.
static func declaration(text: String) -> String:
	var c := chip(text)
	return "%s: %s" % [c.prop, c.value]


## Whether a chip says something CSS understands, with a value the game lays out.
static func valid(text: String) -> bool:
	var c := chip(text)
	if not PROPS.has(c.prop):
		return false
	var kind: Variant = PROPS[c.prop]
	var v := str(c.value)
	if kind is Array:
		return (kind as Array).has(v)
	match str(kind):
		"px":
			return _length(v) != null or (c.prop == "flex-basis" and v == "auto") or (c.prop in ["gap"] and v.split(" ").size() == 2 and _length(v.split(" ")[0]) != null and _length(v.split(" ")[1]) != null)
		"int":
			return v.is_valid_int()
		"number":
			return v.is_valid_float() and float(v) >= 0.0
		"flex":
			return v in ["none", "auto"] or (v.is_valid_float() and float(v) >= 0.0)
		"tracks":
			return not _tracks(v).is_empty()
		"place":
			return not _placement(v).is_empty()
	return false


## Two chips set the same thing (the same property of the same box): a
## second one on the card takes the first one's place, as the later of two
## declarations wins in CSS.
## A shorthand and its own longhands count as one thing (`flex` and
## `flex-grow`, `gap` and `row-gap`), so the card never depends on which
## went on first.
static func same_slot(a: String, b: String) -> bool:
	var x := chip(a)
	var y := chip(b)
	return x.sel == y.sel and _family(str(x.prop)) == _family(str(y.prop))


static func _family(prop: String) -> String:
	if prop in ["flex", "flex-grow", "flex-shrink", "flex-basis"]:
		return "flex"
	if prop in ["gap", "row-gap", "column-gap"]:
		return "gap"
	return prop


## The room's class and every piece of furniture's, as they appear.
static func classes(room: Dictionary, items: Array) -> Array:
	var out: Array = [str(room.name)]
	for item: Dictionary in items:
		if not out.has(str(item.name)):
			out.append(str(item.name))
	return out


## What the room and every class of furniture are given before any chip:
## their size, and any declarations the scene starts them with.
static func given(room: Dictionary, items: Array) -> Dictionary:
	var out := {}
	var r := {}
	r["width"] = "%dpx" % int(room.w)
	r["height"] = "%dpx" % int(room.h)
	for prop: String in (room.get("style", {}) as Dictionary):
		r[prop] = str(room.style[prop])
	out[str(room.name)] = r
	for item: Dictionary in items:
		var name := str(item.name)
		if out.has(name):
			continue
		var s := {}
		if item.has("w"):
			s["width"] = "%dpx" % int(item.w)
		if item.has("h"):
			s["height"] = "%dpx" % int(item.h)
		for prop: String in (item.get("style", {}) as Dictionary):
			s[prop] = str(item.style[prop])
		out[name] = s
	return out


## The declarations the chips add, class by class, in the order they went on.
static func added(room: Dictionary, chips: Array) -> Dictionary:
	var out := {}
	for text: String in chips:
		var c := chip(text)
		var sel := str(room.name) if c.sel == "" else str(c.sel)
		if not out.has(sel):
			out[sel] = {}
		out[sel][c.prop] = c.value
	return out


## The whole stylesheet, as a browser gets it: every class's given
## declarations, then the chips' (a later declaration of the same property
## wins, so a chip can override what a box was given).
static func stylesheet(room: Dictionary, items: Array, chips: Array) -> String:
	var g := given(room, items)
	var a := added(room, chips)
	var out := PackedStringArray()
	for name: String in classes(room, items):
		var lines := PackedStringArray()
		for prop: String in (g.get(name, {}) as Dictionary):
			lines.append("  %s: %s;" % [prop, g[name][prop]])
		for prop: String in (a.get(name, {}) as Dictionary):
			lines.append("  %s: %s;" % [prop, a[name][prop]])
		out.append(".%s {\n%s\n}" % [name, "\n".join(lines)])
	return "\n".join(out)


## Each box's computed declarations: the given ones, then the chips'.
static func styles(room: Dictionary, items: Array, chips: Array) -> Dictionary:
	var g := given(room, items)
	var a := added(room, chips)
	var out := {}
	for name: String in classes(room, items):
		var s: Dictionary = (g.get(name, {}) as Dictionary).duplicate()
		for prop: String in (a.get(name, {}) as Dictionary):
			s[prop] = a[name][prop]
		out[name] = _expand(s)
	return out


## Shorthands into their longhands, in the order they were written.
static func _expand(s: Dictionary) -> Dictionary:
	var out := {}
	for prop: String in s:
		var v := str(s[prop])
		match prop:
			"gap":
				var parts := v.split(" ")
				out["row-gap"] = parts[0]
				out["column-gap"] = parts[1] if parts.size() > 1 else parts[0]
			"flex":
				match v:
					"none":
						out["flex-grow"] = "0"; out["flex-shrink"] = "0"; out["flex-basis"] = "auto"
					"auto":
						out["flex-grow"] = "1"; out["flex-shrink"] = "1"; out["flex-basis"] = "auto"
					_:
						out["flex-grow"] = v; out["flex-shrink"] = "1"; out["flex-basis"] = "0%"
			_:
				out[prop] = v
	return out


# --- Layout ---------------------------------------------------------------------

## Where every piece of furniture lands, in the order they're listed: a
## Rect2 each, from the room's top-left corner, in CSS pixels.
static func layout(room: Dictionary, items: Array, chips: Array) -> Array:
	unsupported = ""
	var all := styles(room, items, chips)
	var rs: Dictionary = all[str(room.name)]
	var list: Array = []
	for item: Dictionary in items:
		list.append(all[str(item.name)])
	var w := float(room.w)
	var h := float(room.h)
	match str(rs.get("display", "block")):
		"flex":
			return _flex(w, h, rs, list)
		"grid":
			return _grid(w, h, rs, list)
	return _block(w, h, list)


static func _length(v: String) -> Variant:
	if v == "0":
		return 0.0
	if v.ends_with("px") and v.trim_suffix("px").is_valid_float():
		return float(v.trim_suffix("px"))
	return null


static func _px(s: Dictionary, prop: String, fallback: float = 0.0) -> float:
	if not s.has(prop):
		return fallback
	var v: Variant = _length(str(s[prop]))
	return fallback if v == null else float(v)


## Normal flow: each box on a line of its own, down the room, as wide as
## the room unless it has a width, as tall as its height (or nothing).
static func _block(w: float, _h: float, list: Array) -> Array:
	var out: Array = []
	var y := 0.0
	for s: Dictionary in list:
		var bw := _px(s, "width", w)
		var bh := _px(s, "height", 0.0)
		out.append(Rect2(0, y, bw, bh))
		y += bh
	return out


## CSS Flexbox, section 9, for boxes with nothing in them: their automatic
## minimum size is 0, and none has a maximum.
static func _flex(w: float, h: float, rs: Dictionary, list: Array) -> Array:
	var dir := str(rs.get("flex-direction", "row"))
	var row := dir.begins_with("row")
	var reverse := dir.ends_with("reverse")
	var wrap := str(rs.get("flex-wrap", "nowrap")) == "wrap"
	var main_size := w if row else h
	var cross_size := h if row else w
	var main_prop := "width" if row else "height"
	var cross_prop := "height" if row else "width"
	var gap_main := _px(rs, "column-gap" if row else "row-gap")
	var gap_cross := _px(rs, "row-gap" if row else "column-gap")
	var n := list.size()
	var base: Array = []
	var grow: Array = []
	var shrink: Array = []
	for s: Dictionary in list:
		var basis := str(s.get("flex-basis", "auto"))
		var b := 0.0
		if basis == "auto":
			b = _px(s, main_prop, 0.0)
		elif basis.ends_with("%"):
			b = main_size * float(basis.trim_suffix("%")) / 100.0
		else:
			b = _px(s, "flex-basis", 0.0)
		base.append(b)
		grow.append(float(str(s.get("flex-grow", "0"))))
		shrink.append(float(str(s.get("flex-shrink", "1"))))
	# `order`, then the order they're written in.
	var ordered: Array = range(n)
	ordered.sort_custom(func(a: int, b: int) -> bool:
		var oa := int(str(list[a].get("order", "0")))
		var ob := int(str(list[b].get("order", "0")))
		return oa < ob or (oa == ob and a < b))
	# Into lines. The automatic minimum is 0, so the hypothetical size is the base size.
	var lines: Array = []
	var line: Array = []
	var used := 0.0
	for i: int in ordered:
		var size: float = base[i]
		if wrap and not line.is_empty() and used + gap_main + size > main_size:
			lines.append(line)
			line = []
			used = 0.0
		used += (gap_main if not line.is_empty() else 0.0) + size
		line.append(i)
	if not line.is_empty():
		lines.append(line)
	var main_len: Array = []
	main_len.resize(n)
	var main_pos: Array = []
	main_pos.resize(n)
	for l: Array in lines:
		var sizes := _flexible(l, base, grow, shrink, main_size, gap_main)
		for i: int in l:
			main_len[i] = sizes[i]
		_justify(l, main_len, main_pos, main_size, gap_main, str(rs.get("justify-content", "flex-start")), reverse)
	# The cross axis: how thick each line is, then each box in its line.
	var hyp_cross: Array = []
	for s: Dictionary in list:
		hyp_cross.append(_px(s, cross_prop, 0.0))
	var line_cross: Array = []
	if not wrap:
		line_cross.append(cross_size)
	else:
		for l: Array in lines:
			var most := 0.0
			for i: int in l:
				most = maxf(most, hyp_cross[i])
			line_cross.append(most)
		# `align-content: normal` stretches the lines to fill the room.
		var total := gap_cross * (lines.size() - 1)
		for c: float in line_cross:
			total += c
		var spare := cross_size - total
		if spare > 0.0 and not lines.is_empty():
			for k in line_cross.size():
				line_cross[k] = float(line_cross[k]) + spare / lines.size()
	var out: Array = []
	out.resize(n)
	var at := 0.0
	for k in lines.size():
		var lc: float = line_cross[k]
		for i: int in lines[k]:
			var s: Dictionary = list[i]
			var align := str(s.get("align-self", "auto"))
			if align == "auto":
				align = str(rs.get("align-items", "stretch"))
			var size: float = hyp_cross[i]
			if align == "stretch" and not s.has(cross_prop):
				size = lc
			var off := 0.0
			match align:
				"flex-end":
					off = lc - size
				"center":
					off = (lc - size) / 2.0
			var cross_at := at + off
			if row:
				out[i] = Rect2(main_pos[i], cross_at, main_len[i], size)
			else:
				out[i] = Rect2(cross_at, main_pos[i], size, main_len[i])
		at += lc + gap_cross
	return out


## Resolving flexible lengths (CSS Flexbox 9.7) for one line: each box's
## main size, by index.
static func _flexible(line: Array, base: Array, grow: Array, shrink: Array, avail: float, gap: float) -> Dictionary:
	var gaps := gap * (line.size() - 1)
	var sum := gaps
	for i: int in line:
		sum += float(base[i])
	var growing := sum < avail
	var target := {}
	var frozen := {}
	for i: int in line:
		var factor: float = grow[i] if growing else shrink[i]
		target[i] = float(base[i])
		if factor == 0.0:
			frozen[i] = true
	var initial := avail - gaps
	for i: int in line:
		initial -= float(target[i]) if frozen.has(i) else float(base[i])
	while frozen.size() < line.size():
		var free := avail - gaps
		var factors := 0.0
		var scaled := 0.0
		for i: int in line:
			if frozen.has(i):
				free -= float(target[i])
			else:
				free -= float(base[i])
				factors += float(grow[i]) if growing else float(shrink[i])
				scaled += float(shrink[i]) * float(base[i])
		if factors < 1.0 and absf(initial * factors) < absf(free):
			free = initial * factors
		for i: int in line:
			if frozen.has(i):
				continue
			if free == 0.0:
				target[i] = float(base[i])
			elif growing:
				target[i] = float(base[i]) + free * float(grow[i]) / factors
			elif scaled > 0.0:
				target[i] = float(base[i]) - absf(free) * float(shrink[i]) * float(base[i]) / scaled
			else:
				target[i] = float(base[i])
		# Nothing may go below its minimum, which is 0.
		var violation := 0.0
		var low := {}
		for i: int in line:
			if frozen.has(i):
				continue
			if float(target[i]) < 0.0:
				violation -= float(target[i])
				low[i] = true
				target[i] = 0.0
		if violation == 0.0:
			for i: int in line:
				frozen[i] = true
		else:
			for i: int in low:
				frozen[i] = true
	return target


## `justify-content` along one line: each box's main-axis position.
static func _justify(line: Array, size: Array, pos: Array, avail: float, gap: float, how: String, reverse: bool) -> void:
	var count := line.size()
	var free := avail - gap * (count - 1)
	for i: int in line:
		free -= float(size[i])
	var start := 0.0
	var between := 0.0
	match how:
		"flex-end":
			start = free
		"center":
			start = free / 2.0
		"space-between":
			if free > 0.0 and count > 1:
				between = free / (count - 1)
		"space-around":
			if free > 0.0:
				between = free / count
				start = between / 2.0
		"space-evenly":
			if free > 0.0:
				between = free / (count + 1)
				start = between
	# space-around and space-evenly fall back to a safe start when there's no
	# room: the boxes overflow at the far end, whichever way they run.
	if free < 0.0 and reverse and how in ["space-around", "space-evenly"]:
		start = free
	var at := start
	for i: int in line:
		pos[i] = avail - at - float(size[i]) if reverse else at
		at += float(size[i]) + gap + between


## A track list (`100px 1fr`, `repeat(3, 1fr)`) as [{"kind": "px", "fr" or
## "auto", "v"}], or [] if it isn't one.
static func _tracks(v: String) -> Array:
	var text := v.strip_edges()
	var rx := RegEx.create_from_string("repeat\\(\\s*(\\d+)\\s*,\\s*([^)]*)\\)")
	var m := rx.search(text)
	while m != null:
		var times := int(m.get_string(1))
		if times < 1:
			return []
		var inner := PackedStringArray()
		for _i in times:
			inner.append(m.get_string(2).strip_edges())
		text = text.left(m.get_start()) + " ".join(inner) + text.substr(m.get_end())
		m = rx.search(text)
	var out: Array = []
	for token: String in text.split(" ", false):
		if token == "auto":
			out.append({"kind": "auto", "v": 0.0})
		elif token.ends_with("fr") and token.trim_suffix("fr").is_valid_float() and float(token.trim_suffix("fr")) >= 0.0:
			out.append({"kind": "fr", "v": float(token.trim_suffix("fr"))})
		elif _length(token) != null and float(_length(token)) >= 0.0:
			out.append({"kind": "px", "v": float(_length(token))})
		else:
			return []
	return out


## `grid-column` or `grid-row`: {"start": line or null, "end": line or null,
## "span": n}, or {} if it isn't one the game knows.
static func _placement(v: String) -> Dictionary:
	var parts := v.split("/")
	if parts.size() > 2:
		return {}
	var start := _line(parts[0].strip_edges())
	if start.is_empty():
		return {}
	var out := {"start": start.get("line"), "end": null, "span": int(start.get("span", 1))}
	if parts.size() == 2:
		if start.has("span"):
			return {}
		var end := _line(parts[1].strip_edges())
		if end.is_empty():
			return {}
		if end.has("span"):
			out["span"] = int(end.span)
		else:
			out["end"] = end.get("line")
	return out


static func _line(v: String) -> Dictionary:
	if v == "auto":
		return {"line": null}
	if v.begins_with("span "):
		var n := v.substr(5).strip_edges()
		return {"line": null, "span": int(n)} if n.is_valid_int() and int(n) > 0 else {}
	if v.is_valid_int() and int(v) != 0:
		return {"line": int(v)}
	return {}


## A placement on one axis, against `explicit` tracks: [start index, end
## index] (0-based, end exclusive) if it's definite, or [null, span].
static func _resolve(p: Dictionary, explicit: int) -> Array:
	var to_index := func(l: int) -> int:
		return l - 1 if l > 0 else explicit + 1 + l
	if p.start == null:
		if p.end != null:
			# Only an end line: the span reaches back from it.
			var e: int = to_index.call(int(p.end))
			return [e - int(p.span), e]
		return [null, int(p.span)]
	var s: int = to_index.call(int(p.start))
	if s < 0:
		unsupported = "a grid line before the first"
	if p.end == null:
		return [s, s + int(p.span)]
	var e: int = to_index.call(int(p.end))
	if e < s:
		var t := s
		s = e
		e = t
	if e == s:
		e = s + 1
	return [s, e]


## CSS Grid, for boxes with nothing in them: placement (8.5, row by row,
## sparse) and track sizing (12), where every track's intrinsic size is 0,
## so fixed tracks take their size, fr tracks share what's left, and auto
## tracks share whatever is left after that.
static func _grid(w: float, h: float, rs: Dictionary, list: Array) -> Array:
	var cols := _tracks(str(rs.get("grid-template-columns", "")))
	var rows := _tracks(str(rs.get("grid-template-rows", "")))
	var col_gap := _px(rs, "column-gap")
	var row_gap := _px(rs, "row-gap")
	var n := list.size()
	var ordered: Array = range(n)
	ordered.sort_custom(func(a: int, b: int) -> bool:
		var oa := int(str(list[a].get("order", "0")))
		var ob := int(str(list[b].get("order", "0")))
		return oa < ob or (oa == ob and a < b))
	var cplace: Array = []
	var rplace: Array = []
	for s: Dictionary in list:
		var c := _placement(str(s.get("grid-column", "auto")))
		var r := _placement(str(s.get("grid-row", "auto")))
		cplace.append(_resolve(c if not c.is_empty() else {"start": null, "end": null, "span": 1}, cols.size()))
		rplace.append(_resolve(r if not r.is_empty() else {"start": null, "end": null, "span": 1}, rows.size()))
	var area: Array = []
	area.resize(n)
	var taken := {}
	var mark := func(i: int, r0: int, c0: int) -> void:
		var r1: int = r0 + _span(rplace[i])
		var c1: int = c0 + _span(cplace[i])
		area[i] = [r0, r1, c0, c1]
		for r in range(r0, r1):
			for c in range(c0, c1):
				taken[Vector2i(r, c)] = true
	var fits := func(i: int, r0: int, c0: int) -> bool:
		for r in range(r0, r0 + _span(rplace[i])):
			for c in range(c0, c0 + _span(cplace[i])):
				if taken.has(Vector2i(r, c)):
					return false
		return true
	# 1. Boxes with both lines given.
	for i: int in ordered:
		if rplace[i][0] != null and cplace[i][0] != null:
			mark.call(i, int(rplace[i][0]), int(cplace[i][0]))
	# 2. Boxes with only their row given: the first column in that row that's free.
	var row_cursor := {}
	for i: int in ordered:
		if rplace[i][0] != null and cplace[i][0] == null:
			var r0 := int(rplace[i][0])
			var c0 := int(row_cursor.get(r0, 0))
			while not fits.call(i, r0, c0):
				c0 += 1
			mark.call(i, r0, c0)
			row_cursor[r0] = c0 + _span(cplace[i])
	# 3. How many columns there are.
	var columns := cols.size()
	for i: int in ordered:
		if cplace[i][0] != null:
			columns = maxi(columns, int(cplace[i][1]))
		else:
			columns = maxi(columns, int(cplace[i][1]))
	for i: int in ordered:
		if area[i] != null:
			columns = maxi(columns, int(area[i][3]))
	# 4. Everything else, with the cursor.
	var cur_r := 0
	var cur_c := 0
	for i: int in ordered:
		if area[i] != null:
			continue
		if cplace[i][0] != null:
			var c0 := int(cplace[i][0])
			if c0 < cur_c:
				cur_r += 1
			cur_c = c0
			while not fits.call(i, cur_r, c0):
				cur_r += 1
			mark.call(i, cur_r, c0)
		else:
			var span := _span(cplace[i])
			while true:
				while cur_c + span <= columns and not fits.call(i, cur_r, cur_c):
					cur_c += 1
				if cur_c + span <= columns:
					break
				cur_r += 1
				cur_c = 0
			mark.call(i, cur_r, cur_c)
			cur_c += span
	var row_count := rows.size()
	for i: int in ordered:
		row_count = maxi(row_count, int(area[i][1]))
	var col_items: Array = []
	var row_items: Array = []
	for i in n:
		var s: Dictionary = list[i]
		col_items.append([int(area[i][2]), int(area[i][3]), _px(s, "width", 0.0)])
		row_items.append([int(area[i][0]), int(area[i][1]), _px(s, "height", 0.0)])
	var col_sizes := _size_tracks(cols, columns, w, col_gap, col_items)
	var row_sizes := _size_tracks(rows, row_count, h, row_gap, row_items)
	var out: Array = []
	for i in n:
		var a: Array = area[i]
		var x := _offset(col_sizes, int(a[2]), col_gap)
		var y := _offset(row_sizes, int(a[0]), row_gap)
		var aw := _offset(col_sizes, int(a[3]), col_gap) - x - col_gap
		var ah := _offset(row_sizes, int(a[1]), row_gap) - y - row_gap
		var s: Dictionary = list[i]
		out.append(Rect2(x, y, _px(s, "width", aw), _px(s, "height", ah)))
	return out


static func _span(p: Array) -> int:
	return int(p[1]) - int(p[0]) if p[0] != null else int(p[1])


static func _offset(sizes: Array, index: int, gap: float) -> float:
	var at := 0.0
	for k in index:
		at += float(sizes[k]) + gap
	return at


## Track sizes along one axis (CSS Grid 12.3 to 12.7): the template's
## tracks, then implicit `auto` ones up to `count`. `items` is each box's
## [first track, end track, size along this axis], its size being 0 if it
## has none: an empty box contributes nothing, and one with a size
## contributes exactly that, at its smallest and at its largest.
static func _size_tracks(template: Array, count: int, avail: float, gap: float, items: Array) -> Array:
	var tracks: Array = template.duplicate()
	while tracks.size() < count:
		tracks.append({"kind": "auto", "v": 0.0})
	var n := tracks.size()
	var base: Array = []
	for t: Dictionary in tracks:
		base.append(float(t.v) if str(t.kind) == "px" else 0.0)
	# Intrinsic sizes: an auto or fr track is at least as big as the biggest
	# box in it alone (fr's minimum is auto). A box with a size spanning
	# several such tracks isn't something the game lays out.
	for item: Array in items:
		var size: float = item[2]
		if size <= 0.0:
			continue
		var sized := 0
		for k in range(int(item[0]), int(item[1])):
			if str(tracks[k].kind) != "px":
				sized += 1
		if int(item[1]) - int(item[0]) == 1:
			if sized == 1:
				base[int(item[0])] = maxf(float(base[int(item[0])]), size)
		elif sized > 0:
			unsupported = "a box with a size across several tracks"
	var gaps := gap * maxi(n - 1, 0)
	var used := gaps
	for b: float in base:
		used += b
	var sizes: Array = base.duplicate()
	# Flexible tracks: find the size of an fr, setting aside any fr track
	# whose share would come out smaller than its own minimum.
	if avail - used > 0.0:
		var flexible := {}
		for k in n:
			if str(tracks[k].kind) == "fr":
				flexible[k] = true
		var fr := 0.0
		while not flexible.is_empty():
			var left := avail - gaps
			var factors := 0.0
			for k in n:
				if flexible.has(k):
					factors += float(tracks[k].v)
				else:
					left -= float(base[k])
			fr = left / maxf(factors, 1.0)
			var dropped := false
			for k: int in flexible.keys():
				if fr * float(tracks[k].v) < float(base[k]):
					flexible.erase(k)
					dropped = true
			if not dropped:
				break
		for k in n:
			if str(tracks[k].kind) == "fr":
				sizes[k] = maxf(float(base[k]), fr * float(tracks[k].v))
	# Stretch the auto tracks into whatever is still free, equally.
	var spare := avail - gaps
	for v: float in sizes:
		spare -= v
	var autos := 0
	for t: Dictionary in tracks:
		if str(t.kind) == "auto":
			autos += 1
	if spare > 0.0 and autos > 0:
		for k in n:
			if str(tracks[k].kind) == "auto":
				sizes[k] = float(sizes[k]) + spare / autos
	return sizes
