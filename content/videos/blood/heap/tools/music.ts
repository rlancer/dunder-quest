// What We Do in the Heap's own tunes, from Google's Lyria 4 (about 10 cents each, on the Gemini key; the cloud environment's
// proxy adds it), into music/raw/ (git-ignored). What plays is music/<name>.ogg, cut from the raw take to start on a beat.
// Upbeat, always (docs/decisions/assets-and-music.md), and nothing like the show's own theme: a band, never a song.
//   bun content/videos/blood/heap/tools/music.ts polka
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const RULES = "Instrumental only: no vocals, no singing, no chanting, no speech. An original, brand-new tune: do not imitate any existing song, theme, film score or television music. "
  + "Starts at full energy on the first beat with no intro and no build, keeps the same tempo and energy all the way through, no breakdowns, no slow or quiet sections, no fade out, so it can loop under a fast comedy. "
  + "Not smooth jazz, not lounge, not ambient, not cinematic, not folk-rock, no acoustic guitar strumming. ";
const TUNES: Record<string, string> = {
  polka: "A tiny, slightly drunk village band plays a party in a vampire's castle. 148 BPM polka in a cheeky minor key: oompah tuba, pizzicato violin, a wheezing accordion with a hummable, mischievous melody, clarinet giggles, woodblock and brushed snare, comic stops and cymbal chokes. Sneaky, funny, bouncy.",
  chase: "The same sort of village band, racing to finish before sunrise. 168 BPM galloping Balkan-style brass and fiddle dash: two trumpets, racing violin, accordion off-beats, tuba, darbuka and snare. Frantic, joyful, silly, a catchy tune that keeps climbing.",
};
const RAW = join(import.meta.dir, "../music/raw");
mkdirSync(RAW, { recursive: true });
await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TUNES)).map(async (name) => {
  const key = process.env.GEMINI_API_KEY;
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "Content-Type": "application/json", ...(key ? { "x-goog-api-key": key } : {}) }, body: JSON.stringify({ model: "lyria-4", input: `${TUNES[name]} ${RULES}` }) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const reply: any = await res.json(), sound = (reply.steps ?? []).flatMap((s: any) => s.content ?? []).find((c: any) => c.type === "audio");
  if (!sound) throw new Error(`${name}: no music came back: ${JSON.stringify(reply).slice(0, 300)}`);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "-", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "6", join(RAW, `${name}.ogg`)], { input: Buffer.from(sound.data, "base64") });
  if (r.status !== 0) throw new Error(`${name}: ${r.stderr}`);
  console.log("made", name);
}));
