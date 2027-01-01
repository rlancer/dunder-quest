// What We Do in the Heap's own sound effects, from ElevenLabs (through the proxy, or with ELEVENLABS_API_KEY), into sfx/. The
// rest are borrowed from Sir Render, The Golden Ruins and the Blood Shorts.  bun content/videos/blood/heap/tools/sound.ts caw
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SFX: Record<string, [string, number]> = {
  printer: ["Cheap office inkjet printer grabs paper and prints one page quickly, whirring and clacking", 1.8],
  jam: ["Cheap office printer jams: a grinding crunch, then two sad error beeps", 1.6],
  caw: ["One raven croaks loudly, close, twice", 1.0],
  hiss: ["Group of theatrical vampires hiss at sunlight together, comic", 1.4],
  rooster: ["Rooster crows once at dawn, distant farm", 2],
  snore: ["Man falls asleep standing up: one loud snore", 1.5],
  typing: ["Many tiny keyboards typing very fast all at once", 2],
  clink: ["Handful of silver spoons clinking together", 0.8],
  curtain: ["Heavy velvet curtain pulled open fast on wooden rings", 0.9],
  bonk: ["Cartoon: a big man walks face first into an invisible glass wall, one dull bonk", 0.7],
  knock: ["Three firm knocks on a wooden cottage door", 1.1],
  door: ["Cottage door opens with a friendly creak", 1],
  box: ["Big cardboard box collapses and falls flat", 1.1],
  crash: ["Clay pot dropped on a stone floor, smashes into many pieces", 0.9],
  hearse: ["Old motor hearse engine coughs, starts and drives away", 2.4],
  reverse: ["Old car reverses slowly with a whine and stops with a squeak", 1.6],
  phone: ["Old mobile phone rings with a cheap cheerful ringtone, short", 1.4],
  gulls: ["Seagulls and gentle waves at the seaside", 3],
  window: ["Creaky casement window thrown open, a body tumbles out into a bush", 1.3],
  paint: ["Wet paintbrush slapping on paint, three quick strokes", 0.9],
  lid: ["Wooden coffin lid slams shut with a hollow thud", 0.8],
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
