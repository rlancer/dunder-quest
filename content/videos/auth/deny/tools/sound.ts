// Deny's own sound effects, from ElevenLabs (through the proxy, or with ELEVENLABS_API_KEY), into sfx/. The rest are
// borrowed from The Golden Ruins and Sir Render. Name some to make only those:  bun content/videos/auth/deny/tools/sound.ts knock
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SFX: Record<string, [string, number]> = {
  rumble: ["Enormous creature moving under desert sand, deep earth rumble swelling then fading, sand sliding", 2.6],
  groan: ["Gigantic friendly monster gives a short low pleased hum, like a whale crossed with a tuba", 1.6],
  gulp: ["Colossal creature drinks a tiny sip of water: one loud cartoon slurp and gulp, then a satisfied ahh hum", 1.8],
  tone: ["Supernatural shockwave of a commanding voice, huge reversed bass boom with a metallic ringing blast, no words", 1.6],
  stone: ["Colossal concrete block slams into sand, one massive heavy impact", 1.2],
  knock: ["One heavy knock of a fist on a huge metal door, echoing", 0.7],
  doors: ["Gigantic stone wall grinds open, heavy machinery and scraping rock", 2.4],
  balloon: ["Rubber balloon squeaking and creaking as it is rubbed, comic", 0.9],
  deflate: ["Balloon let go, flies around the room deflating with a rude raspberry sound", 1.4],
  shimmer: ["Dreamy mystical vision, glassy shimmering swell with desert wind", 2.2],
  beep: ["Small friendly robot says two short happy electronic beeps", 0.7],
  phone: ["Old rotary telephone rings once, bright bell", 1.2],
  barks: ["Three different dogs each bark once, one after the other, short and friendly", 1.2],
  crowd: ["Two hundred people in a hall all stand up at once, chairs scraping, murmuring", 1.8],
  pour: ["Tap turned on, water gushing loudly into a glass", 2.2],
  hiss: ["Short sizzling electric zap, comic", 0.5],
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
