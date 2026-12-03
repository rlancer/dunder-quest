extends SceneTree

## Random rooms and random stylesheets, far more than the game's own cards
## can make, laid out by the game's CSS and written to tests/out/fuzz.json
## for tests/verify_css.ts to hold to a real browser:
##
##     godot --headless --path . --script res://tests/fuzz.gd
##     bun tests/verify_css.ts tests/out/fuzz.json

const COUNT := 3000
const OUT := "res://tests/out/fuzz.json"

const FLEX_ROOM := [
	"flex-direction: row", "flex-direction: row-reverse", "flex-direction: column", "flex-direction: column-reverse",
	"flex-wrap: wrap", "flex-wrap: nowrap",
	"justify-content: flex-end", "justify-content: center", "justify-content: space-between",
	"justify-content: space-around", "justify-content: space-evenly",
	"align-items: flex-start", "align-items: flex-end", "align-items: center", "align-items: stretch",
	"gap: 10px", "gap: 6px 14px", "gap: 40px",
]
const FLEX_ITEM := [
	"flex-grow: 1", "flex-grow: 2", "flex-grow: 0.5", "flex-shrink: 0", "flex-shrink: 3", "flex-basis: 30px", "flex-basis: auto",
	"flex: 1", "flex: 2", "flex: none", "flex: auto", "order: -1", "order: 2", "align-self: center", "align-self: flex-end", "align-self: stretch",
]
const GRID_ROOM := [
	"grid-template-columns: 1fr 1fr", "grid-template-columns: 60px 1fr", "grid-template-columns: repeat(3, 1fr)",
	"grid-template-columns: 1fr 2fr 40px", "grid-template-columns: auto 50px", "grid-template-columns: 0.5fr",
	"grid-template-rows: 30px 1fr", "grid-template-rows: repeat(2, 1fr)", "grid-template-rows: auto auto 20px",
	"gap: 10px", "gap: 4px 12px",
]
const GRID_ITEM := [
	"grid-column: span 2", "grid-column: 1 / -1", "grid-column: 2", "grid-column: 2 / 4", "grid-column: -2",
	"grid-row: span 2", "grid-row: 1 / 3", "grid-row: 2", "grid-column: 1 / span 2", "order: -1",
]


func _init() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(OS.get_environment("SEED")) if OS.get_environment("SEED") != "" else 20261203
	var out: Array = []
	for k in COUNT:
		var room := {"name": "room", "w": rng.randi_range(80, 240), "h": rng.randi_range(60, 140)}
		var items: Array = []
		var count := rng.randi_range(1, 5)
		var grid := rng.randf() < 0.35
		for i in count:
			var item := {"name": "i%d" % (i % 4)}
			if not grid or rng.randf() < 0.4:
				if rng.randf() < 0.8:
					item["w"] = rng.randi_range(5, 90)
				if rng.randf() < 0.7:
					item["h"] = rng.randi_range(5, 60)
			items.append(item)
		# Same class, same size.
		var sizes := {}
		for item: Dictionary in items:
			if sizes.has(item.name):
				for key: String in ["w", "h"]:
					item.erase(key)
					if sizes[item.name].has(key):
						item[key] = sizes[item.name][key]
			else:
				sizes[item.name] = item
		var chips: Array = []
		var display := "grid" if grid else ("flex" if rng.randf() < 0.9 else "block")
		chips.append("display: %s" % display)
		var room_pool: Array = GRID_ROOM if grid else FLEX_ROOM
		var item_pool: Array = GRID_ITEM if grid else FLEX_ITEM
		for _i in rng.randi_range(0, 4):
			_add(chips, str(room_pool[rng.randi() % room_pool.size()]))
		for _i in rng.randi_range(0, 4):
			var who := str(items[rng.randi() % items.size()].name)
			_add(chips, ".%s %s" % [who, item_pool[rng.randi() % item_pool.size()]])
		var laid := Css.layout(room, items, chips)
		if Css.unsupported != "":
			continue
		var rects: Array = []
		for r: Rect2 in laid:
			rects.append([r.position.x, r.position.y, r.size.x, r.size.y])
		out.append({"id": "fuzz %d" % k, "room": room, "items": items, "chips": chips, "css": Css.stylesheet(room, items, chips), "rects": rects})
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT.get_base_dir()))
	FileAccess.open(OUT.get_base_dir() + "/.gdignore", FileAccess.WRITE).close()
	var file := FileAccess.open(OUT, FileAccess.WRITE)
	file.store_string(JSON.stringify(out))
	file.close()
	print("FUZZ result=ok layouts=%d" % out.size())
	quit(0)


## A chip, in place of any that sets the same thing (the flex shorthand and its longhands too).
func _add(chips: Array, text: String) -> void:
	var c := Css.chip(text)
	for other: String in chips.duplicate():
		var o := Css.chip(other)
		var family := func(p: String) -> String: return "flex" if p.begins_with("flex-") and p != "flex-direction" and p != "flex-wrap" else p
		if o.sel == c.sel and (o.prop == c.prop or (family.call(o.prop) == family.call(c.prop) and (o.prop == "flex" or c.prop == "flex"))):
			chips.erase(other)
	chips.append(text)
