// Renders a YouTube Short: 1080x1920, 30 fps, H.264 and AAC, from
// content/shorts/<topic>/<short>/short.json (the script), content/shorts/<topic>/<short>/page.html (one frame,
// drawn by its render(t)) and the clips content/shorts/voice.py made.
//
//   bun content/shorts/render.ts grid-center-a-div
//   ... --stills          a contact sheet, one frame per beat and one per stamp, and no video
//   ... --at 3.2 10       just those frames, as PNGs
//   ... --cover [t]       the frame the site shows for it, cover.webp beside short.json: at t, or
//                         "coverAt" in short.json, or else just after its first stamp (for a daily
//                         review, while it asks its question, so the answer isn't on it)
//   ... --audio-only      mix the sound again onto the last render's picture
//   ... --workers 2       parallel Chromium capture pages (default: min(4, max(2, CPUs)))
//   ... --png             capture lossless PNG frames instead of fast JPEG-95
//   ... --no-dedup        disable consecutive identical-DOM frame skipping
//
// It times everything to the voices: each beat starts when the last one ends,
// lasts as long as its line (with the pauses inside it closed up a little,
// and sped up by the short's `tempo`, because a Short is fast) and then its
// `hold`, and its actions happen at seconds after it starts, or at "end",
// "end+0.5", "end-0.3" (the end of the line). The captions go word by word,
// timed by where the voice is talking.
//
// Before it writes a frame it checks the Short tells the truth, twice. First,
// if the Short's folder has a verify.ts, it runs it (bun content/shorts/<topic>/<short>/verify.ts)
// and stops if it fails: that's where a Short runs its commands, queries or
// code through the real thing (git, SQLite, bash, Node, rustc, a real
// RegExp) and demands the output it shows. Second, at every stamp, the page's
// render(t) must agree with it: a stamp's `check` (default "centred") names a
// boolean that render(t) returns, and it must equal the stamp's `ok`; a stamp
// with "holds" must stay true on every frame until the end card. For Grid
// Designs that's Chrome putting the rug in the middle. The Short fails to
// render if it would show a lie.
//
// Actions: add, drop, swap, resize, stamp and end are Grid Designs' (a CSS
// declaration on a card, the room resized). Any other `do` entry is handed to
// the page as it is, with its `t` worked out and `kind` set to its "kind" (so a
// Short for another game can have "type", "run", "print", "move" or whatever
// its page draws), and plays its "sfx", if it names one. The whole short.json
// reaches the page too, as timeline.short. Effects are <sfx>/<name>.wav (or
// .ogg), or the file a Short's "sfxFiles" maps the name to.
//
// Needs ffmpeg, and Playwright with its Chromium, installed with Bun: once,
// `bun install && bunx --bun playwright install chromium` in content/shorts/.
// Writes content/shorts/<topic>/<short>/out/
// (git-ignored), including out/<short>.srt from the computed caption timeline.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { bed, duck } from "../videos/bed.ts";
import { deepTimes, mouths, sayer } from "../videos/timing.ts";
import { buildSrt } from "./srt.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--") && !/^[\d.]+$/.test(a));
if (!id) throw new Error("usage: bun content/shorts/render.ts <short> [--stills] [--at t ...]");
// A Short's folder is content/shorts/<topic>/<short>/: found by its name, whichever topic it's under.
const DIR = readdirSync(HERE).map((game) => join(HERE, game, id)).find((d) => existsSync(join(d, "short.json")))
  ?? (() => { throw new Error(`no Short called ${id} under content/shorts/<topic>/`); })();
const OUT = join(DIR, "out");
mkdirSync(join(OUT, "tight"), { recursive: true });
const short = JSON.parse(readFileSync(join(DIR, "short.json"), "utf8"));
const FPS: number = short.fps ?? 30;
const LEAD = 0.25;      // the first line starts this far in
const GAP = 0.2;        // between one line and the next, unless a beat holds longer
const PAUSE = 0.16;     // a pause inside a line is closed up to this
const TEMPO: number = short.tempo ?? 1;  // the voices a touch quicker, without raising their pitch
const LOOP_TAIL = 0.4;  // the page fades back to its first frame over this (page.html's LOOP)

const run = (cmd: string, a: string[]) => {
  const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${cmd} failed:\n${r.stderr}`);
  return r;
};
const duration = (f: string) => parseFloat(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout);
const fileUrl = (p: string) => pathToFileURL(resolve(REPO, p)).href;

function clipOf(beat: any): string {
  if (beat.clip) return resolve(REPO, beat.clip);
  const said = String(beat.say ?? beat.text).trim();
  const name = `${beat.who}_${createHash("md5").update(`${beat.who}|${said}`).digest("hex").slice(0, 10)}`;
  const path = join(DIR, "voice", `${name}.ogg`);
  if (!existsSync(path)) throw new Error(`no clip for "${beat.text}": run python content/shorts/voice.py ${id} (content/videos/voice.py for Google's voices)`);
  return path;
}

// The clip with its long pauses closed up, and the stretches where it talks. Where lips move to it (`synced`: a beat
// with a "shot"), only the silence after the last word goes.
function tighten(clip: string, synced: boolean) {
  const dest = join(OUT, "tight", basename(clip).replace(/\.ogg$/, ".wav"));
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", clip, "-af",
    synced ? `areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.05,areverse,atempo=${TEMPO}`
      : `silenceremove=stop_periods=-1:stop_duration=${PAUSE}:stop_threshold=-40dB:stop_silence=${PAUSE},atempo=${TEMPO}`, "-ar", "48000", "-ac", "1", dest]);
  const d = duration(dest);
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", dest, "-af", "silencedetect=n=-40dB:d=0.08", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const quiet: [number, number][] = [];
  for (const m of log.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) quiet.push([+m[1], +m[2]]);
  const talk: [number, number][] = [];
  let from = 0;
  for (const [a, b] of quiet) { if (a > from) talk.push([from, a]); from = b; }
  if (from < d) talk.push([from, d]);
  return { path: dest, d, talk };
}

// Word-by-word captions: the words share out the time the voice is talking,
// by length, so a pause holds the caption still.
function captions(text: string, start: number, talk: [number, number][]) {
  const spoken = talk.reduce((s, [a, b]) => s + b - a, 0);
  const toClip = (x: number) => {
    for (const [a, b] of talk) { if (x <= b - a) return a + x; x -= b - a; }
    return talk.length ? talk[talk.length - 1][1] : 0;
  };
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.split(/\s+/));
  const weight = (w: string) => w.replace(/[^\w]/g, "").length + 1.5;
  const total = sentences.flat().reduce((s, w) => s + weight(w), 0);
  let done = 0;
  const out = sentences.map((words) => {
    const w = words.map((word) => { const at = start + toClip((done / total) * spoken); done += weight(word); return { text: word, start: at }; });
    return { words: w, start: w[0]?.start ?? start, end: 0 };
  });
  out.forEach((s, i) => { s.end = i + 1 < out.length ? out[i + 1].start : start + toClip(spoken); });
  return out;
}

// The timeline.
let t = LEAD;
const beats: any[] = [];
const actions: any[] = [];
const voices: { path: string; at: number }[] = [];
const sfx: { name: string; at: number }[] = [];
for (const beat of short.beats) {
  const clip = tighten(clipOf(beat), Boolean(beat.shot));
  const start = t, end = start + clip.d;
  const when = (at: number | string) => {
    if (typeof at === "number") return start + at;
    const m = /^end([+-][\d.]+)?$/.exec(at);
    if (!m) throw new Error(`bad "at": ${at}`);
    return end + (m[1] ? parseFloat(m[1]) : 0);
  };
  beats.push({ who: beat.who, start, end, sentences: captions(beat.text, start, clip.talk), ...(short.lipsync ? { mouth: mouths(clip.path) } : {}) });
  voices.push({ path: clip.path, at: start });
  for (const a of beat.do ?? []) {
    if (short.deepTimes) { // the times inside a shot can be words of the line, as in the long videos (videos/timing.ts)
      const said = sayer({ text: beat.text, ...beats[beats.length - 1] }), { at: from, ...rest } = a;
      const at = typeof from === "string" && from.startsWith("@") ? said(from.slice(1)) : when(from), shot = deepTimes(rest, at, when, said);
      actions.push({ ...shot, t: at });
      for (const [w, name] of shot.sounds ?? []) sfx.push({ name, at: at + w });
      continue;
    }
    const at = when(a.at);
    if (a.add) { actions.push({ t: at, kind: "add", rule: a.add, css: a.css }); sfx.push({ name: "card", at }); }
    if (a.drop) { actions.push({ t: at, kind: "drop", rule: a.drop, css: a.css }); sfx.push({ name: "erase", at }); }
    if (a.swap) { actions.push({ t: at, kind: "swap", rule: a.swap, css: a.css, to: a.to }); sfx.push({ name: "card", at }); }
    if (a.resize) actions.push({ t: at, kind: "resize", w: a.resize[0], h: a.resize[1], dur: a.dur ?? 1 });
    if (a.stamp) {
      actions.push({ ...a, t: at, kind: "stamp", text: a.stamp, ok: a.ok, holds: !!a.holds, check: a.check ?? "centred" });
      sfx.push({ name: "stamp", at });
      sfx.push({ name: a.sfx ?? (a.ok ? "applause" : "buzz"), at: at + 0.05 });
    }
    if (a.end) { actions.push({ t: at, kind: "end" }); sfx.push({ name: a.sfx ?? "sting", at }); }
    if (a.kind) { actions.push({ ...a, t: at, kind: a.kind }); if (a.sfx) sfx.push({ name: a.sfx, at: at + (a.sfxAt ?? 0) }); }
  }
  t = end + Math.max(GAP, beat.hold ?? 0);
}
actions.sort((a, b) => a.t - b.t);
const T = t + LOOP_TAIL;
const cast = Object.fromEntries(Object.entries(short.cast).map(([k, v]: any) => [k, { name: v.name, sprite: v.sprite ? fileUrl(v.sprite) : "" }]));
const TL = {
  T, url: short.url, tagline: short.tagline, background: fileUrl(short.background), endBackground: fileUrl(short.endBackground ?? short.background),
  room: short.room, item: short.item, cast, beats, actions, short,
};
writeFileSync(join(OUT, "timeline.json"), JSON.stringify(TL, null, 1));
const srt = join(OUT, `${id}.srt`);
writeFileSync(srt, buildSrt(beats));
console.log(`${short.beats.length} beats, ${T.toFixed(2)} s, ${Math.ceil(T * FPS)} frames (${relative(REPO, srt)})`);
for (const b of beats) console.log(`  ${b.start.toFixed(2)}-${b.end.toFixed(2)}  ${b.who}: ${b.sentences.map((s: any) => s.words.map((w: any) => w.text).join(" ")).join(" ")}`);

// The first truth check: the Short's own verify.ts, against the real thing.
// (A cover is one frame of a Short that has been through this already.)
if (existsSync(join(DIR, "verify.ts")) && !args.includes("--cover")) {
  const v = spawnSync("bun", [join(DIR, "verify.ts")], { encoding: "utf8", stdio: "inherit", cwd: REPO });
  if (v.status !== 0) throw new Error(`${relative(REPO, DIR)}/verify.ts failed: the Short would show something untrue`);
}

const NO_LIGATURES_CSS = '* { font-variant-ligatures: none !important; font-feature-settings: "liga" 0, "clig" 0, "calt" 0 !important; }';
async function openShortPage(b: Awaited<ReturnType<typeof chromium.launch>>) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(pathToFileURL(join(DIR, "page.html")).href);
  // No ligatures on any Short: Pixelify and VT323 draw "fi" and "fl" as one glyph
  // that reads as "A" ("first" came out "Arst"), and code must read as typed.
  await p.addStyleTag({ content: NO_LIGATURES_CSS });
  await p.evaluate((tl) => (window as any).setup(tl), TL);
  return p;
}

const browser = await chromium.launch();
const page = await openShortPage(browser);
const frame = (at: number) => page.evaluate((x) => (window as any).render(x), at);

// The truth check.
const problems: string[] = [];
const endAt = actions.find((a) => a.kind === "end")?.t ?? T;
for (const a of actions.filter((a) => a.kind === "stamp")) {
  const got = await frame(a.t);
  if (got[a.check] !== a.ok) problems.push(`"${a.text}" at ${a.t.toFixed(2)} s, but ${a.check} is ${got[a.check]}: ${JSON.stringify(got)}`);
  if (a.holds) {
    for (let f = Math.ceil(a.t * FPS); f / FPS < endAt; f++) {
      const g = await frame(f / FPS);
      if (g[a.check] !== a.ok) { problems.push(`"${a.text}" stops being true at ${(f / FPS).toFixed(2)} s: ${JSON.stringify(g)}`); break; }
    }
  }
}
if (problems.length) { await browser.close(); throw new Error("The Short would show something untrue:\n" + problems.join("\n")); }
console.log("every stamp is true");

if (args.includes("--cover")) {
  const given = args.find((a) => /^[\d.]+$/.test(a));
  const stamp = actions.find((a) => a.kind === "stamp");
  // A daily review asks a question: show it being asked, before anything on screen gives the answer.
  const ask = actions.find((a) => a.kind === "ask");
  await frame(given ? +given : short.coverAt ?? (ask ? ask.t + 1.2 : stamp ? Math.min(stamp.t + 0.4, endAt - 0.1) : endAt * 0.4));
  const png = join(OUT, "cover.png");
  await page.screenshot({ path: png });
  await browser.close();
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=360:640:flags=lanczos", "-c:v", "libwebp", "-quality", "82", join(DIR, "cover.webp")]);
  console.log(`cover: ${relative(REPO, join(DIR, "cover.webp"))}`);
  process.exit(0);
}

const ats = args.includes("--at") ? args.filter((a) => /^[\d.]+$/.test(a)).map(Number) : [];
if (args.includes("--stills")) { ats.push(...beats.map((b) => b.end - 0.05), ...actions.filter((a) => a.kind === "stamp").map((a) => a.t + 0.3), endAt + 1); ats.sort((x, y) => x - y); }
if (ats.length) {
  const files: string[] = [];
  for (const at of ats) {
    await frame(at);
    const f = join(OUT, `still_${at.toFixed(2)}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  await browser.close();
  if (args.includes("--stills")) {
    const cols = 6, rows = Math.ceil(files.length / cols);
    run("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex",
      files.map((_, i) => `[${i}]scale=270:480[s${i}]`).join(";") + ";" + files.map((_, i) => `[s${i}]`).join("") +
      `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join("|")}:fill=black`,
      join(OUT, "stills.png")]);
    console.log(`contact sheet: ${join(OUT, "stills.png")} (${rows} rows)`);
  } else console.log(files.join("\n"));
  process.exit(0);
}

// The picture: capture frames in parallel across Chromium pages using direct CDP
// JPEG-95 (or --png for lossless), deduplicating consecutive identical DOM frames
// via hardlinks, then encode one clean H.264 pass (or reuse picture.mp4 with --audio-only).
const silent = join(OUT, "picture.mp4");
if (!args.includes("--audio-only")) {
  const t0 = Date.now();
  const usePng = args.includes("--png");
  const noDedup = args.includes("--no-dedup");
  const workersIdx = args.indexOf("--workers");
  const defaultWorkers = Math.min(4, Math.max(2, cpus().length));
  const workers = workersIdx >= 0 && args[workersIdx + 1] ? Math.max(1, parseInt(args[workersIdx + 1], 10) || 1) : defaultWorkers;
  const frames = Math.ceil(T * FPS);
  const ext = usePng ? "png" : "jpg";
  const canDedup = !noDedup && await page.evaluate(() =>
    !document.querySelector("canvas") &&
    !document.documentElement.innerHTML.includes("transition:") &&
    !document.documentElement.innerHTML.includes("@keyframes")
  );
  const frameDir = mkdtempSync(join(tmpdir(), `dq-short-${id}-`));
  try {
    const chunkSize = Math.ceil(frames / workers);
    let captured = 0;
    let deduped = 0;
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const start = w * chunkSize;
      const end = Math.min(frames, start + chunkSize);
      if (start >= end) return;
      const p = w === 0 ? page : await openShortPage(browser);
      const cdp = await p.context().newCDPSession(p);
      let prevHtml: string | null = null;
      let prevPath: string | null = null;
      for (let f = start; f < end; f++) {
        const dest = join(frameDir, `frame_${String(f).padStart(5, "0")}.${ext}`);
        const html = await p.evaluate(({ x, check }) => {
          (window as any).render(x);
          return check ? document.body.outerHTML : null;
        }, { x: f / FPS, check: canDedup });
        if (canDedup && html !== null && html === prevHtml && prevPath) {
          linkSync(prevPath, dest);
          deduped++;
        } else {
          const { data } = await cdp.send("Page.captureScreenshot", usePng ? { format: "png" } : { format: "jpeg", quality: 95 });
          writeFileSync(dest, Buffer.from(data, "base64"));
          prevHtml = html;
          prevPath = dest;
          captured++;
        }
        if ((f - start) % 200 === 0) console.log(`worker ${w}: frame ${f}/${end}`);
      }
      await cdp.detach();
      if (w !== 0) await p.close();
    }));
    const capSec = ((Date.now() - t0) / 1000).toFixed(1);
    const pct = Math.round((deduped / frames) * 100);
    console.log(`captured ${captured}/${frames} frames (${pct}% deduped, ${workers} workers, ${ext}) in ${capSec}s`);
    run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frameDir, `frame_%05d.${ext}`),
      "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(FPS), silent]);
  } finally {
    rmSync(frameDir, { recursive: true, force: true });
  }
}
await browser.close();

// The sound: the music low under the voices, the game's own effects on the
// actions, the whole thing at YouTube's -14 LUFS.
const sfxDir = resolve(REPO, short.sfx ?? ".");
const sfxFile = (name: string) => {
  if (short.sfxFiles?.[name]) return resolve(REPO, short.sfxFiles[name]);
  const wav = join(sfxDir, `${name}.wav`);
  return existsSync(wav) ? wav : join(sfxDir, `${name}.ogg`);
};
// A shot can start a tune or stop it dead, and the music can duck under the voices: see content/videos/bed.ts.
const clips = [...voices.map((v) => ({ f: v.path, at: v.at, gain: 0 })), ...sfx.map((s) => ({ f: sfxFile(s.name), at: s.at, gain: short.sfxGain?.[s.name] ?? -8 }))];
const tune = bed(REPO, short.music, actions.filter((a) => a.kind === "scene"), T, 2 + clips.length, 0, 1.2);
const inputs: string[] = [...tune.first], parts: string[] = [...tune.parts], tags = clips.map((_, i) => `[a${i}]`);
clips.forEach((c, i) => {
  inputs.push("-i", c.f);
  parts.push(`[${i + 2}]aformat=sample_rates=48000:channel_layouts=stereo,volume=${c.gain}dB,adelay=${Math.round(c.at * 1000)}:all=1[a${i}]`);
});
inputs.push(...tune.more);
let mix = ["[m]", ...tags];
if (short.music.duck) {
  parts.push(`${tags.slice(0, voices.length).join("")}amix=inputs=${voices.length}:normalize=0:duration=longest,apad=whole_dur=${T},asplit=2[vbus][vkey]`, duck(short.music.duck));
  mix = ["[mduck]", "[vbus]", ...tags.slice(voices.length)];
}
parts.push(`${mix.join("")}amix=inputs=${mix.length}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[out]`);
const final = join(OUT, `${id}.mp4`);
run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, ...inputs, "-filter_complex", parts.join(";"), "-map", "0:v", "-map", "[out]",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", final]);
console.log(`wrote ${final} (${duration(final).toFixed(2)} s)`);
