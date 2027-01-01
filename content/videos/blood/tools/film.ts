// Draws a Blood Short's pictures with Google's Gemini API (the proxy, or GEMINI_API_KEY) and animates them through
// OpenRouter (the proxy, or OPENROUTER_API_KEY). Voice it first: the lips follow the clips in voice/.
//   bun content/videos/blood/tools/film.ts cast [who...]              the character sheets, art/cast/ (cast.json)
//   bun content/videos/blood/tools/film.ts set <name...>             a place, art/<name>.jpg (cast.json)
//   bun content/videos/blood/tools/film.ts <short> frames [shot...]   each shot's opening frame, out/film/<shot>.png
//   bun content/videos/blood/tools/film.ts <short> shots [shot...]    each frame brought to life, clips/<shot>.mp4
// A Short's film.json has its shots: `who` is in it, the `frame` it opens on, how it `plays`, and the `set` it happens
// in (one for the whole Short, or a shot's own). A shot whose name a beat in short.json uses is spoken; one with
// `seconds` is silent action. Look at every frame before paying for its shot: about $0.50 each at 1080p in December 2026,
// or $0.30 with "resolution": "768p", which enlarges well. What's there already is kept: delete a file to make it again.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import cast from "../cast.json";

const HERE = join(import.meta.dir, ".."), API = "https://openrouter.ai/api/v1";
const headers = { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY ?? "proxy"}`, "Content-Type": "application/json" };
const uri = (file: string, type: string) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const mime = (file: string) => `image/${file.split(".").pop()!.replace("jpg", "jpeg")}`;
const picture = (file: string) => ({ type: "image_url", image_url: { url: uri(file, mime(file)) } });
const sheet = (who: string) => join(HERE, "art/cast", `${who}.webp`);
function ffmpeg(...args: string[]) {
  const r = Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", ...args]);
  if (r.exitCode) throw new Error(r.stderr.toString());
}

// OpenRouter holds each request's highest possible cost against the account until it's done, so when credit is low it
// turns some away with a 402 until the others settle: wait, and ask again.
async function post(path: string, body: any): Promise<Response> {
  for (let go = 0; ; go++) {
    const res = await fetch(`${API}/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    if (res.status !== 402 || go === 60) return res;
    await Bun.sleep(Math.min(20, +(res.headers.get("retry-after") ?? 10)) * 1000);
  }
}
/** Runs `work` on each of `list`, `n` at a time. */
async function each<T>(list: T[], n: number, work: (x: T) => Promise<void>) {
  const left = [...list];
  await Promise.all(Array.from({ length: n }, async () => { while (left.length) await work(left.shift()!); }));
}

// Pictures come from Google's Gemini API, as games/dunder-quest/tools/google_image.py asks for them.
const DRAW = "https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3:generateContent";
async function draw(prompt: string, ratio: string, dest: string, from: string[] = []) {
  const res = await fetch(DRAW, { method: "POST", headers: { "Content-Type": "application/json", ...(process.env.GEMINI_API_KEY && { "x-goog-api-key": process.env.GEMINI_API_KEY }) },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, ...from.map((f) => ({ inlineData: { mimeType: mime(f), data: readFileSync(f).toString("base64") } }))] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio, imageSize: "1K" } } }) });
  const said: any = await res.json(), made = said.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData && !p.thought)?.inlineData;
  if (!made) return console.error(`${dest}: no picture came back: HTTP ${res.status} ${JSON.stringify(said.error ?? said.candidates?.[0]?.finishReason ?? said.promptFeedback ?? "").slice(0, 200)}`);
  // It sends a JPEG unless it's asked for transparency, and dest is a PNG.
  writeFileSync(`${dest}.raw`, Buffer.from(made.data, "base64"));
  ffmpeg("-i", `${dest}.raw`, "-frames:v", "1", dest);
  await Bun.file(`${dest}.raw`).delete();
  console.log(dest);
}

const PLAY = "Hand-drawn 2D animation, exactly the drawing style, faces, clothes and colours of the first frame. Real character acting: weight, anticipation, follow-through in hair and cloth, expressions that change. The camera moves only a little and never cuts. No text, no captions, no new people. ";

async function shoot(dir: string, name: string, shot: any) {
  const dest = join(dir, "clips", `${name}.mp4`), work = join(dir, "out/film");
  if (existsSync(dest)) return;
  const frame = picture(join(work, `${name}.png`));
  const body: any = { model: "heygen/heygen-video-1", resolution: shot.resolution, aspect_ratio: "9:16", prompt: PLAY + shot.plays };
  if (shot.seconds) Object.assign(body, { duration: shot.seconds, frame_images: [{ ...frame, frame_type: "first_frame" }] });
  else {
    const beats = JSON.parse(readFileSync(join(dir, "short.json"), "utf8")).beats.filter((b: any) => (typeof b.shot === "string" ? b.shot : b.shot?.[0]?.[0]) === name);
    if (!beats.length) throw new Error(`${name}: no beat in short.json opens on it, and it has no "seconds"`);
    const voices = beats.map((b: any) => b.clip ? join(HERE, "../../..", b.clip) : join(dir, "voice", `${b.who}_${createHash("md5").update(`${b.who}|${b.say}`).digest("hex").slice(0, 10)}.ogg`)), said = join(work, `${name}.mp3`);
    ffmpeg(...voices.flatMap((v: string) => ["-i", v]), "-filter_complex", `${voices.map((_: string, i: number) => `[${i}]`).join("")}concat=n=${voices.length}:v=0:a=1,apad=whole_dur=${shot.pad ?? 5}`, "-b:a", "128k", said);
    const secs = +Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", said]).stdout.toString();
    Object.assign(body, { duration: Math.max(5, Math.ceil(secs)), input_references: [frame, { type: "audio_url", audio_url: { url: uri(said, "audio/mpeg") } }],
      prompt: `The first image is the exact opening frame: same composition, framing, background, face and drawing. ${body.prompt} The character speaks the attached audio, lips matching every word, then holds the expression, silent.` });
  }
  // The job's id is kept, so a shot that's paid for is never lost to a timeout.
  const ticket = join(work, `${name}.job.json`);
  if (!existsSync(ticket)) {
    const res = await post("videos", body);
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
    if (!existsSync(png)) continue;
    ffmpeg("-i", png, "-c:v", "libwebp", "-quality", "90", sheet(who));
    await Bun.file(png).delete();
  }
} else if (what === "set") {
  for (const n of [step, ...names].filter(Boolean)) {
    if (!cast.sets[n]) throw new Error(`no set called ${n} in cast.json`);
    const png = join(HERE, "art", `${n}.png`);
    await draw(cast.sets[n], "4:5", png);
    if (!existsSync(png)) continue;
    ffmpeg("-i", png, "-q:v", "3", png.replace(".png", ".jpg"));
    await Bun.file(png).delete();
  }
} else {
  const dir = join(HERE, "../../shorts/blood", what ?? ""), film = JSON.parse(readFileSync(join(dir, "film.json"), "utf8"));
  mkdirSync(join(dir, "out/film"), { recursive: true });
  mkdirSync(join(dir, "clips"), { recursive: true });
  const wanted = Object.entries<any>(film.shots).filter(([n]) => !names.length || names.includes(n));
  if (step === "frames") await each(wanted.filter(([n]) => names.length || !existsSync(join(dir, "out/film", `${n}.png`))), 5, ([n, s]) =>
    draw(`${cast.frame} SHOT: ${s.frame}`, "9:16", join(dir, "out/film", `${n}.png`), [...s.who.map(sheet), join(HERE, "art", `${s.set ?? film.set ?? "graveyard"}.jpg`)]));
  else if (step === "shots") await each(wanted, 3, ([n, s]) => shoot(dir, n, { resolution: film.resolution ?? "1080p", ...s }));
  else throw new Error("usage: film.ts cast [who...] | set <name...> | <short> frames|shots [shot...]");
}
