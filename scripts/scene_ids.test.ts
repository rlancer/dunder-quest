// bun test scripts
import { expect, test } from "bun:test";
import { withIds } from "./scene_ids.ts";

const SCENE = `[gd_scene format=3]

[ext_resource type="Script" path="res://ui/title.gd" id="1_title"]
[ext_resource type="PackedScene" path="res://ui/panel.tscn" id="2_panel"]

[node name="Title" type="Control"]
script = ExtResource("1_title")

[node name="Art" type="TextureRect" parent="."]

[node name="Panel" parent="." instance=ExtResource("2_panel")]

[node name="Label" type="Label" parent="Panel" groups=["text"]]
text = "[node this isn't one]"
`;

test("every node gets an id, where the editor would put it", () => {
  const made = withIds(SCENE, "res://ui/title.tscn");
  expect(made.added).toBe(4);
  expect(made.text).toMatch(/^\[node name="Title" type="Control" unique_id=\d+\]$/m);
  expect(made.text).toMatch(/^\[node name="Art" type="TextureRect" parent="\." unique_id=\d+\]$/m);
  expect(made.text).toMatch(/^\[node name="Panel" parent="\." unique_id=\d+ instance=ExtResource\("2_panel"\)\]$/m);
  expect(made.text).toMatch(/^\[node name="Label" type="Label" parent="Panel" unique_id=\d+ groups=\["text"\]\]$/m);
  expect(made.text).toContain(`text = "[node this isn't one]"`);
});

test("the ids are the same every time, different for every node, and never zero", () => {
  const once = withIds(SCENE, "res://ui/title.tscn").text;
  expect(withIds(SCENE, "res://ui/title.tscn").text).toBe(once);
  const ids = [...once.matchAll(/unique_id=(\d+)/g)].map((match) => Number(match[1]));
  expect(new Set(ids).size).toBe(4);
  expect(ids.every((id) => id > 0 && id <= 0x7fffffff)).toBe(true);
  // The same node in another scene gets another id.
  expect(withIds(SCENE, "res://ui/other.tscn").text).not.toBe(once);
});

test("a scene that has its ids is left alone", () => {
  const once = withIds(SCENE, "res://ui/title.tscn").text;
  expect(withIds(once, "res://ui/title.tscn")).toEqual({ text: once, added: 0 });
});

test("a new node in a scene that has ids doesn't take one in use", () => {
  const once = withIds(SCENE, "res://ui/title.tscn").text;
  const more = withIds(`${once}\n[node name="Late" type="Node" parent="."]\n`, "res://ui/title.tscn");
  expect(more.added).toBe(1);
  const ids = [...more.text.matchAll(/unique_id=(\d+)/g)].map((match) => match[1]);
  expect(new Set(ids).size).toBe(5);
});
