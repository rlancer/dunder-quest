// The Golden Ruins' own sound effects, from ElevenLabs (through the proxy, or with ELEVENLABS_API_KEY), into sfx/. The rest
// are Sir Render's (content/videos/python/sfx). Name some to make only those:  bun content/videos/git/tools/sound.ts drumroll
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SFX: Record<string, [string, number]> = {
  drumroll: ["Theatre snare drum roll building fast, ending in one cymbal crash", 2.2],
  gasp: ["Theatre audience gasps in shock all together, short", 1.3],
  applause: ["Theatre audience bursts into loud applause and cheering", 3],
  titter: ["Small theatre audience laughs warmly, a short chuckle", 1.8],
  elephant: ["Cartoon elephant trumpets loudly, short and comic", 1.4],
  parp: ["Tiny embarrassed toy trumpet parp, one short quiet toot", 0.7],
  sweep: ["Straw broom sweeping a wooden floor briskly, two quick strokes", 0.9],
  keys: ["Hundreds of metal keys jingling and rattling together, bright", 2],
  sands: ["Magical rewind: sand rushing backwards with a rising shimmer", 1.4],
  clasp: ["Old leather handbag clasp snaps shut, one crisp click", 0.5],
  mallet: ["Huge wooden mallet smashes a model to pieces, splintering crash", 1.3],
  stamp: ["Big rubber stamp slams on a wooden desk, one heavy thump", 0.6],
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SFX);
for (const name of names) {
  const [text, duration_seconds] = SFX[name];
  const res = await fetch("https://api.elevenlabs.io/v1/sound-generation", { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy", "Content-Type": "application/json" }, body: JSON.stringify({ text, duration_seconds, prompt_influence: 0.6 }) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "-", "-af", "silenceremove=start_periods=1:start_threshold=-50dB", "-ar", "48000", "-c:a", "libvorbis", "-q:a", "5", join(import.meta.dir, `../sfx/${name}.ogg`)], { input: Buffer.from(await res.arrayBuffer()) });
  if (r.status !== 0) throw new Error(String(r.stderr));
  console.log("made", name);
}
