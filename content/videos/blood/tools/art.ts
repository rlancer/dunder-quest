// Buffer the Vampire Slayer's cast and sets, from Google's image model (through OpenRouter: the proxy, or
// OPENROUTER_API_KEY), into art/raw/ (git-ignored); tools/cut.py turns those into art/. Each character is drawn once
// (<who>_ref) and every pose is drawn from that picture, so they stay the same person.
//   bun content/videos/blood/tools/art.ts              everything that's missing
//   bun content/videos/blood/tools/art.ts buffer_point just that, again
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RAW = join(import.meta.dir, "../art/raw");
mkdirSync(RAW, { recursive: true });
const STYLE = "Bold modern comic-book ink illustration: thick confident black outlines, flat cel colours, a few halftone dots in the shadows, limited palette of midnight blue, blood red, bone white and a little gold. Funny, expressive, Saturday-morning energy. An original cartoon face, not a portrait of anyone real. No text, no letters, no logos, no watermark. ";
const ALONE = "One character only, full body from head to shoes, centred with space around, standing, on a perfectly flat solid pure green background (#00ff00) with no shadow on the ground, no gradient, and no green anywhere on the character. ";
const WHO: Record<string, string> = {
  buffer: "Buffer, a comic-book teen vampire slayer of the late 1990s, instantly recognisable as the type: long straight honey-blonde hair with a centre parting and two face-framing strands, big round cartoon eyes, a small round cartoon nose, a fitted red leather jacket over a bone-white tank top, a silver cross necklace, high-waisted dark blue flared trousers, chunky black platform boots, holding a sharpened wooden stake.",
  files: "Ms. Files, a school librarian in her sixties who knows every prophecy: a Black woman with silver hair in a big neat bun, a long midnight-blue cardigan with gold buttons, a bone-white blouse, a long tartan red skirt, reading glasses on a chain.",
  count: "Count Dangle, a ridiculous skinny vampire: chalk-blue skin, enormous pointed ears, two tiny fangs, a bald head with one curl of hair, a far too large black cape with a red lining, a ruffled shirt, and a luggage tag tied to his toe over pointed shoes. Harmless and vain.",
  ferrous: "Ferrous, a rival vampire slayer: a very short, very wide dwarf with a gigantic rust-orange braided beard, a rust-brown iron helmet, dented iron armour with rust spots, big boots, a wooden stake tucked in his belt, holding a clipboard thick with paper forms.",
};
const POSE: Record<string, string> = {
  buffer_point: "pointing the wooden stake straight out to her right-hand side like a sword, grinning, confident lunge",
  buffer_smug: "arms folded, the wooden stake held in one hand, one eyebrow up, unimpressed smirk",
  buffer_shrug: "big shrug, palms up, the stake loose in one hand, wry smile",
  files_explain: "holding a huge old red book open in one hand and raising one finger of the other hand, explaining with delight",
  files_worried: "peering over her glasses at a very long unrolled paper scroll that reaches the floor, wincing",
  count_loom: "looming with both arms raised high and the cape spread wide, trying to look terrifying, mouth open",
  count_sulk: "sulking, wrapped tightly in his cape, bottom lip out, looking sideways",
  count_plead: "leaning forward with hands clasped together, begging sweetly with huge puppy eyes",
  ferrous_form: "thrusting the clipboard out towards the viewer with one hand and a pen in the other, shouting",
  ferrous_proud: "chest out, one fist on his hip, the clipboard hugged proudly to his chest, beaming",
};
const SET: Record<string, string> = {
  graveyard: "A foggy town graveyard at night: crooked blank headstones, an open grave with a heap of earth, a big low full moon, bare trees, a small stone crypt",
  library: "A grand old school library at night: towering bookshelves, a wall of wooden filing drawers, green desk lamps, a big round window with the moon in it, piles of old books",
  doorway: "The front of a cosy suburban house at night seen straight on: a big red front door standing open with warm golden light spilling out onto a porch and a blank welcome mat, bats against the moon",
};
async function draw(name: string, prompt: string, from?: string) {
  const content: any[] = [{ type: "text", text: prompt }];
  if (from) content.push({ type: "image_url", image_url: { url: `data:image/png;base64,${readFileSync(join(RAW, `${from}.png`)).toString("base64")}` } });
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? "proxy"}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/gemini-nano-banana-3", modalities: ["image", "text"], image_config: { aspect_ratio: name in SET ? "4:5" : "3:4" }, messages: [{ role: "user", content }] }) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const url = (await res.json()).choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!url) throw new Error(`${name}: no picture came back`);
  writeFileSync(join(RAW, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  console.log("drew", name);
}
const asked = process.argv.slice(2);
const wanted = (n: string) => asked.length ? asked.includes(n) : !existsSync(join(RAW, `${n}.png`));
await Promise.all([
  ...Object.keys(SET).filter(wanted).map((n) => draw(n, `${STYLE}${SET[n]}. A wide empty stage for characters in the lower half, nobody in the picture. Portrait.`)),
  ...Object.keys(WHO).map((w) => `${w}_ref`).filter(wanted).map((n) => draw(n, `${STYLE}${ALONE}${WHO[n.slice(0, -4)]} Standing in a neutral pose facing the viewer.`)),
]);
await Promise.all(Object.keys(POSE).filter(wanted).map((n) => {
  const who = n.split("_")[0];
  return draw(n, `${STYLE}${ALONE}The same character as in the attached picture, with exactly the same face, hair, clothes, colours and drawing style: ${WHO[who]} New pose: ${POSE[n]}.`, `${who}_ref`);
}));
