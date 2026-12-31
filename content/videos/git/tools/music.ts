// The Golden Ruins' own tunes, from Google's Lyria (through OpenRouter: the proxy, or OPENROUTER_API_KEY), into music/raw/
// (git-ignored). What plays is music/<name>.ogg: the raw take, cut to start on a downbeat and (gala) to end where the brass band comes in:
//   ffmpeg -ss 1.46 -to 159.3 -i raw/gala.ogg -q:a 5 gala.ogg     ffmpeg -ss 1.6 -to 195.3 -i raw/brass.ogg -q:a 5 brass.ogg
// Upbeat, always (docs/decisions/assets-and-music.md): this is a comedy.  bun content/videos/git/tools/music.ts gala
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const RULES = "Instrumental only: no vocals, no singing, no chanting, no speech. An original, brand-new tune: do not imitate any existing song, theme, film score or game music. "
  + "Starts at full energy on the first beat with no intro and no build, keeps the same tempo and energy all the way through, no breakdowns, no slow or quiet sections, no fade out, so it can loop under a fast comedy. "
  + "Major key and happy. Not smooth jazz, not lounge, not ambient, not mysterious, not cinematic. ";
const TUNES: Record<string, string> = {
  gala: "Showbiz comedy awards night at a palace. 160 BPM swinging big band with a cheeky grin: a walking upright bass, brushed-then-slapped swing drums, a plunger-muted trumpet telling jokes, a clarinet cackling back, punchy brass stabs and a hand drum (darbuka) rattling along. A bouncy, hummable melody with comic stops and cymbal chokes.",
  brass: "A wild street brass band crashing a posh palace party. 150 BPM two-step: an oompah tuba, galloping darbuka and snare, off-beat accordion chops, two trumpets racing each other through a silly, catchy tune, clarinet trills, handclaps. Rowdy, joyful, a bit out of control.",
};
const RAW = join(import.meta.dir, "../music/raw");
mkdirSync(RAW, { recursive: true });
await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TUNES)).map(async (name) => {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? "proxy"}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/lyria-4", modalities: ["text", "audio"], stream: true, messages: [{ role: "user", content: `${TUNES[name]} ${RULES}` }] }) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const parts: Buffer[] = [];
  for (const line of (await res.text()).split("\n")) if (line.startsWith("data: {")) { const data = JSON.parse(line.slice(6)).choices?.[0]?.delta?.audio?.data; if (data) parts.push(Buffer.from(data, "base64")); }
  if (!parts.length) throw new Error(`${name}: no music came back`);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "-", "-ar", "44100", "-c:a", "libvorbis", "-q:a", "6", join(RAW, `${name}.ogg`)], { input: Buffer.concat(parts) });
  if (r.status !== 0) throw new Error(`${name}: ${r.stderr}`);
  console.log("made", name);
}));
