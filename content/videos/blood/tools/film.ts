// Animates a Blood Short, through OpenRouter (the proxy, or OPENROUTER_API_KEY). Voice it first: the lips follow the
// clips in voice/.
//   bun content/videos/blood/tools/film.ts cast [who...]              the character sheets, art/cast/ (cast.json)
//   bun content/videos/blood/tools/film.ts <short> frames [shot...]   each shot's opening frame, out/film/<shot>.png
//   bun content/videos/blood/tools/film.ts <short> shots [shot...]    each frame brought to life, clips/<shot>.mp4
// A Short's film.json has its shots: `who` is in it, the `frame` it opens on, and how it `plays`. A shot whose name a
// beat in short.json uses is spoken; one with `seconds` is silent action. Look at every frame before paying for its shot:
// about $0.50 each at 1080p in December 2026. What's there already is kept: delete a file to make it again.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import cast from "../cast.json";

const HERE = join(import.meta.dir, ".."), API = "https://openrouter.ai/api/v1";
const headers = { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? "proxy"}`, "Content-Type": "application/json" };
const uri = (file: string, type: string) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const picture = (file: string) => ({ type: "image_url", image_url: { url: uri(file, `image/${file.split(".").pop()!.replace("jpg", "jpeg")}`) } });
const sheet = (who: string) => join(HERE, "art/cast", `${who}.webp`);
function ffmpeg(...args: string[]) {
  const r = Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", ...args]);
  if (r.exitCode) throw new Error(r.stderr.toString());
}

async function draw(prompt: string, ratio: string, dest: string, from: string[] = []) {
  const res = await fetch(`${API}/chat/completions`, { method: "POST", headers, body: JSON.stringify({ model: "google/gemini-nano-banana-3", modalities: ["image", "text"],
    image_config: { aspect_ratio: ratio }, messages: [{ role: "user", content: [{ type: "text", text: prompt }, ...from.map(picture)] }] }) });
  const url = (await res.json() as any).choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!url) throw new Error(`${dest}: no picture came back (HTTP ${res.status})`);
  writeFileSync(dest, Buffer.from(url.split(",")[1], "base64"));
  console.log(dest);
}

const PLAY = "Hand-drawn 2D animation, exactly the drawing style, faces, clothes and colours of the first frame. Real character acting: weight, anticipation, follow-through in hair and cloth, expressions that change. The camera moves only a little and never cuts. No text, no captions, no new people. ";

async function shoot(dir: string, name: string, shot: any) {
  const dest = join(dir, "clips", `${name}.mp4`), work = join(dir, "out/film");
  if (existsSync(dest)) return;
  const frame = picture(join(work, `${name}.png`));
  const body: any = { model: "heygen/heygen-video-1", resolution: "1080p", aspect_ratio: "9:16", prompt: PLAY + shot.plays };
  if (shot.seconds) Object.assign(body, { duration: shot.seconds, frame_images: [{ ...frame, frame_type: "first_frame" }] });
  else {
    const beats = JSON.parse(readFileSync(join(dir, "short.json"), "utf8")).beats.filter((b: any) => (typeof b.shot === "string" ? b.shot : b.shot?.[0]?.[0]) === name);
    if (!beats.length) throw new Error(`${name}: no beat in short.json opens on it, and it has no "seconds"`);
    const voices = beats.map((b: any) => join(dir, "voice", `${b.who}_${createHash("md5").update(`${b.who}|${b.say}`).digest("hex").slice(0, 10)}.ogg`)), said = join(work, `${name}.mp3`);
    ffmpeg(...voices.flatMap((v: string) => ["-i", v]), "-filter_complex", `${voices.map((_: string, i: number) => `[${i}]`).join("")}concat=n=${voices.length}:v=0:a=1,apad=whole_dur=${shot.pad ?? 5}`, "-b:a", "128k", said);
    const secs = +Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", said]).stdout.toString();
    Object.assign(body, { duration: Math.max(5, Math.ceil(secs)), input_references: [frame, { type: "audio_url", audio_url: { url: uri(said, "audio/mpeg") } }],
      prompt: `The first image is the exact opening frame: same composition, framing, background, face and drawing. ${body.prompt} The character speaks the attached audio, lips matching every word, then holds the expression, silent.` });
  }
  // The job's id is kept, so a shot that's paid for is never lost to a timeout.
  const ticket = join(work, `${name}.job.json`);
  if (!existsSync(ticket)) {
    const res = await fetch(`${API}/videos`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!res.ok) return console.error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    writeFileSync(ticket, await res.text());
  }
  const { id } = JSON.parse(readFileSync(ticket, "utf8"));
  let job: any;
  do { await Bun.sleep(5000); job = await (await fetch(`${API}/videos/${id}`, { headers })).json(); } while (!["completed", "failed", "cancelled", "expired"].includes(job.status));
  if (job.status !== "completed") return console.error(`${name}: ${job.status} ${JSON.stringify(job.error)}`);
  const raw = join(work, `${name}.mp4`);
  writeFileSync(raw, Buffer.from(await (await fetch(job.unsigned_urls[0], { headers })).arrayBuffer()));
  ffmpeg("-i", raw, "-an", "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-pix_fmt", "yuv420p", dest);
  console.log(dest);
}

const [what, step, ...names] = process.argv.slice(2);
if (what === "cast") {
  const asked = [step, ...names].filter(Boolean);
  for (const [who, says] of Object.entries(cast.cast)) if (asked.length ? asked.includes(who) : !existsSync(sheet(who))) {
    const png = sheet(who).replace(".webp", ".png");
    await draw(`${cast.look}Character design, full body, plain mid-grey background: ${says}`, "3:4", png);
    ffmpeg("-i", png, "-c:v", "libwebp", "-quality", "90", sheet(who));
    await Bun.file(png).delete();
  }
} else {
  const dir = join(HERE, "../../shorts/blood", what ?? ""), film = JSON.parse(readFileSync(join(dir, "film.json"), "utf8"));
  mkdirSync(join(dir, "out/film"), { recursive: true });
  mkdirSync(join(dir, "clips"), { recursive: true });
  const wanted = Object.entries<any>(film.shots).filter(([n]) => !names.length || names.includes(n));
  if (step === "frames") await Promise.all(wanted.filter(([n]) => names.length || !existsSync(join(dir, "out/film", `${n}.png`))).map(([n, s]) =>
    draw(`${cast.frame} SHOT: ${s.frame}`, "9:16", join(dir, "out/film", `${n}.png`), [...s.who.map(sheet), join(HERE, "art/graveyard.jpg")])));
  // Three at a time: OpenRouter holds each job's cost against the account until it's done.
  else if (step === "shots") for (let i = 0; i < wanted.length; i += 3) await Promise.all(wanted.slice(i, i + 3).map(([n, s]) => shoot(dir, n, s)));
  else throw new Error("usage: film.ts cast [who...] | <short> frames|shots [shot...]");
}
