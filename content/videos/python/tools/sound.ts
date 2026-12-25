// The sound effects, from ElevenLabs (through the proxy, or with ELEVENLABS_API_KEY), into sfx/. Name some to make
// only those:  bun content/videos/python/tools/sound.ts choir boom
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SFX: Record<string, [string, number]> = {
  choir: ["Heavenly church choir sings one sudden radiant sustained 'aaah' chord, angelic, reverberant, comedic holy reveal", 2.6],
  boom: ["Cartoon magic explosion: sharp bang, whoosh of flame, then a puff of smoke, comedic", 1.4],
  fanfare: ["Short pompous medieval trumpet fanfare, slightly out of tune, two heraldic trumpets, comedic", 2.0],
  sad: ["Short sad deflating wah-wah on a crumhorn, medieval, comedic failure", 1.5],
  squelch: ["A single wet squelchy snail slither, close up, comedic", 0.8],
  scroll: ["Parchment scroll quickly unrolled, crisp paper snap", 0.6],
  quill: ["Feather quill pen scratching quickly on parchment", 1.0],
  pop: ["Single cartoon cork pop", 0.5],
  chop: ["Sword swishes down and thunks into a wooden chopping block, single hit", 0.7],
  coins: ["A handful of gold coins clinking onto a wooden table", 0.9],
  thunder: ["Sudden dramatic thunder crack, gothic horror comedy", 2.2],
  cheer: ["Small crowd of eight medieval villagers give one half-hearted cheer, comedic", 1.6],
  slide: ["Trapdoor bangs open and slide whistle falls down, comedic", 1.4],
  squeak: ["Rusty metal armour joint squeaks slowly, comedic, close up", 0.9],
  thud: ["Heavy sack drops onto a wooden floor, one dull thud", 0.6],
  ding: ["Single small bright hand bell ding", 0.7],
  whoosh: ["Fast light paper whoosh, single swipe", 0.5],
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
