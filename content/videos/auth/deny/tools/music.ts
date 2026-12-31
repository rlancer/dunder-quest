// Deny's own tunes, from Google's Lyria (through OpenRouter: the proxy, or OPENROUTER_API_KEY), into music/raw/
// (git-ignored). What plays is music/<name>.ogg: the raw take, cut to start on a downbeat.
// Upbeat, always (docs/decisions/assets-and-music.md): this is an epic that can't help dancing, never a slow drone.
//   bun content/videos/auth/deny/tools/music.ts epic
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const RULES = "Instrumental only: no vocals, no singing, no chanting, no choir, no speech. An original, brand-new tune: do not imitate any existing song, theme, film score or game music. "
  + "Starts at full energy on the first beat with no intro and no build, keeps the same tempo and energy all the way through, no breakdowns, no slow or quiet sections, no drones, no fade out, so it can loop under a fast comedy. "
  + "Not ambient, not mysterious, not meditative, not smooth jazz, not lounge. ";
const TUNES: Record<string, string> = {
  epic: "A gigantic desert space epic that can't stop itself from being a party. 138 BPM. Thundering taiko and tom drums playing a funky danceable groove, a fat strutting tuba and slap bass riff, huge pompous brass fanfares that keep turning into a cheeky, hummable, bouncy melody, cowbell, handclaps, a squeaky piccolo answering the big brass. Ridiculous, driving, triumphant, very funny, with comic stops.",
  chase: "A pompous space empire's official disco march. 146 BPM. Galloping drums, bubbling synth bass, staccato low strings, a cocky trombone and baritone sax trading a catchy silly riff, xylophone running up and down, timpani hits and cymbal chokes. Mischievous, fast, joyful, a caper through enormous rooms.",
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
