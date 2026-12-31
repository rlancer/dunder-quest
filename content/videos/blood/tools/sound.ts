// Buffer the Vampire Slayer's tune (Google's Lyria, through OpenRouter) and sound effects (ElevenLabs), through the
// proxy or with OPENROUTER_API_KEY and ELEVENLABS_API_KEY. The tune goes to music/raw/ (git-ignored); music/slayer.ogg
// is that take cut to start on a downbeat. Original, and upbeat (docs/decisions/assets-and-music.md): never the show's theme.
//   bun content/videos/blood/tools/sound.ts          everything
//   bun content/videos/blood/tools/sound.ts poof     just that
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const HERE = join(import.meta.dir, "..");
mkdirSync(join(HERE, "music/raw"), { recursive: true });
const TUNE = "A cheeky spooky garage surf rock instrumental for a fast comedy about hunting vampires. 150 BPM. Twangy tremolo surf guitar playing a bouncy, hummable, mischievous minor-key riff, a fat fuzzy bass, punchy live drums with handclaps, a wobbly theremin answering the guitar, cheap haunted-house organ stabs. Playful, driving, funny. "
  + "Instrumental only: no vocals, no speech, no choir. An original, brand-new tune: do not imitate any existing song, theme tune, television theme or film score. Starts at full energy on the first beat with no intro, keeps the same tempo and energy all the way through, no breakdowns, no quiet sections, no fade out, so it can loop. Not ambient, not lounge.";
const SFX: Record<string, [string, number]> = {
  creak: ["Old crypt coffin lid creaks open, short, comic", 1.3],
  bats: ["Small flurry of bats flapping past with squeaks, short", 1.1],
  poof: ["Cartoon vampire turns to dust, a soft poof and falling sand", 1.0],
  stab: ["Three quick spooky haunted-house organ stabs, comic horror sting", 1.4],
  pencil: ["Pencil scribbling fast on paper", 1.1],
  rubber: ["Big rubber stamp thumps onto paper on a desk", 0.6],
  bell: ["Old brass doorbell rings once, ding dong", 1.3],
};
const enc = (input: Buffer, out: string, a: string[]) => {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "-", ...a, "-c:a", "libvorbis", "-q:a", "5", out], { input });
  if (r.status !== 0) throw new Error(String(r.stderr));
};
async function tune() {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? "proxy"}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/lyria-4", modalities: ["text", "audio"], stream: true, messages: [{ role: "user", content: TUNE }] }) });
  if (!res.ok) throw new Error(`slayer: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const parts: Buffer[] = [];
  for (const line of (await res.text()).split("\n")) if (line.startsWith("data: {")) { const d = JSON.parse(line.slice(6)).choices?.[0]?.delta?.audio?.data; if (d) parts.push(Buffer.from(d, "base64")); }
  if (!parts.length) throw new Error("slayer: no music came back");
  enc(Buffer.concat(parts), join(HERE, "music/raw/slayer.ogg"), ["-ar", "44100"]);
  console.log("made slayer");
}
async function effect(name: string) {
  const [text, duration_seconds] = SFX[name];
  const res = await fetch("https://api.elevenlabs.io/v1/sound-generation", { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy", "Content-Type": "application/json" }, body: JSON.stringify({ text, duration_seconds, prompt_influence: 0.6 }) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  enc(Buffer.from(await res.arrayBuffer()), join(HERE, `sfx/${name}.ogg`), ["-af", "silenceremove=start_periods=1:start_threshold=-50dB", "-ar", "48000"]);
  console.log("made", name);
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : ["slayer", ...Object.keys(SFX)];
// Two effects at a time: more get HTTP 429.
const queue = names.filter((n) => n !== "slayer");
const worker = async () => { for (let n = queue.shift(); n; n = queue.shift()) await effect(n); };
await Promise.all([names.includes("slayer") ? tune() : null, worker(), worker()]);
