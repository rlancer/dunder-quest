// Renders a 16:9 long-form video lesson: 1920x1080, 30 fps, H.264 and AAC, from
// content/videos/<topic>/<slug>/video.json, page.html, and voice/ clips made by
// content/videos/voice.py.
//
//   bun content/videos/render.ts mcp-complete-guide
//   ... --stills            contact sheet of key moments (no video)
//   ... --thumb             render the 1920x1080 PNG thumbnail to site/static/img/<thumbnail>
//   ... --at 12.5 88        render specific timestamps as PNGs
//   ... --audio-only        remix sound onto the existing out/picture.mp4
//   ... --clip 76 96         just the picture from 76 s to 96 s, to out/clip.mp4, with the sound of the last full render
//   ... --workers 4         parallel Chromium capture pages

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "../shorts/node_modules/playwright/index.mjs";
import { buildSrt } from "../shorts/srt.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--") && !/^[\d.]+$/.test(a));
if (!id) throw new Error("usage: bun content/videos/render.ts <slug> [--stills] [--thumb] [--at t ...]");

const DIR = readdirSync(HERE)
  .map((topic) => join(HERE, topic, id))
  .find((d) => existsSync(join(d, "video.json")))
  ?? (() => { throw new Error(`no video lesson called ${id} under content/videos/<topic>/`); })();

const OUT = join(DIR, "out");
mkdirSync(join(OUT, "tight"), { recursive: true });
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));
const WIDTH = 1920;
const HEIGHT = 1080;
const FPS: number = video.fps ?? 30;
const LEAD = 0.6;
const GAP = 0.28;
const PAUSE = 0.2;
const TEMPO: number = video.tempo ?? 1.06;
const OUTRO_TAIL = 2.6;

const run = (cmd: string, a: string[]) => {
  const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${cmd} failed:\n${r.stderr}`);
  return r;
};
const duration = (f: string) =>
  parseFloat(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout);
const fileUrl = (p: string) => pathToFileURL(resolve(REPO, p)).href;
const fmtChapterTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// First truth check: run verify.ts against real specs/tools before rendering.
if (existsSync(join(DIR, "verify.ts"))) {
  const v = spawnSync("bun", [join(DIR, "verify.ts")], { encoding: "utf8", stdio: "inherit", cwd: REPO });
  if (v.status !== 0) throw new Error(`${relative(REPO, DIR)}/verify.ts failed`);
}

function clipOf(beat: any): string {
  if (beat.clip) return resolve(REPO, beat.clip);
  const said = String(beat.say ?? beat.text).trim();
  const name = `${beat.who}_${createHash("md5").update(`${beat.who}|${said}`).digest("hex").slice(0, 10)}`;
  const path = join(DIR, "voice", `${name}.ogg`);
  if (!existsSync(path)) throw new Error(`no clip for "${beat.text}": run python3 content/videos/voice.py ${id}`);
  return path;
}

// "think": true on a beat makes it an inner voice: close, a little muffled, with the short echo of a small room.
const THINK = "highpass=f=110,lowpass=f=6200,aecho=0.9:0.75:38|61:0.22|0.12,volume=1.5dB";
function tighten(clip: string, think = false) {
  const dest = join(OUT, "tight", basename(clip).replace(/\.ogg$/, think ? "_think.wav" : ".wav"));
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", clip, "-af",
    `silenceremove=stop_periods=-1:stop_duration=${PAUSE}:stop_threshold=-40dB:stop_silence=${PAUSE},atempo=${TEMPO}${think ? `,${THINK}` : ""}`,
    "-ar", "48000", "-ac", "1", dest,
  ]);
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

// How open a mouth is, 12 times a second: 0 closed, 1 half open, 2 open, from how loud the voice is just then
// compared with the rest of its line. Only for a video with "lipsync": true (its page draws the mouths).
const MOUTH_FPS = 12;
function mouths(clip: string): number[] {
  const RATE = 12000;
  const r = spawnSync("ffmpeg", ["-loglevel", "error", "-i", clip, "-f", "s16le", "-ac", "1", "-ar", String(RATE), "-"], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg failed:\n${r.stderr}`);
  const pcm = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.byteLength >> 1);
  const win = RATE / MOUTH_FPS;
  const rms = Array.from({ length: Math.ceil(pcm.length / win) }, (_, i) => {
    const s = pcm.subarray(i * win, (i + 1) * win);
    return Math.sqrt(s.reduce((n, x) => n + x * x, 0) / Math.max(1, s.length));
  });
  const loud = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * .9)] || 1;
  return rms.map((x) => (x < loud * .2 ? 0 : x < loud * .62 ? 1 : 2));
}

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
    const w = words.map((word) => {
      const at = start + toClip((done / total) * spoken);
      done += weight(word);
      return { text: word, start: at };
    });
    return { words: w, start: w[0]?.start ?? start, end: 0 };
  });
  out.forEach((s, i) => { s.end = i + 1 < out.length ? out[i + 1].start : start + toClip(spoken); });
  return out;
}

const NO_LIGATURES_CSS = '* { font-variant-ligatures: none !important; font-feature-settings: "liga" 0, "clig" 0, "calt" 0 !important; }';

// Thumbnail-only mode does not require voice clips yet.
if (args.includes("--thumb")) {
  const artUrls = Object.fromEntries(Object.entries(video.art ?? {}).map(([k, p]: any) => [k, fileUrl(p)]));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await page.goto(pathToFileURL(join(DIR, "page.html")).href);
  await page.addStyleTag({ content: NO_LIGATURES_CSS });
  await page.evaluate((cfg) => (window as any).setupThumb(cfg), { art: artUrls, video });
  const dest = resolve(REPO, "site/static/img", video.thumbnail);
  mkdirSync(dirname(dest), { recursive: true });
  const rawPng = join(OUT, "thumb_raw.png");
  await page.screenshot({ path: rawPng, type: "png" });
  await browser.close();
  // Compress PNG cleanly while keeping full 1920x1080 sharpness and staying well under YouTube's 2 MB cap.
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", rawPng, "-compression_level", "9", dest]);
  const bytes = statSync(dest).size;
  if (bytes > 2 * 1024 * 1024) {
    // Palette quantization fallback only if needed to stay under YouTube's 2 MB PNG limit.
    run("ffmpeg", ["-y", "-loglevel", "error", "-i", rawPng, "-vf", "split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=floyd_steinberg", dest]);
  }
  // The small copy the site's pages show; the PNG is for YouTube and search engines.
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", rawPng, "-vf", "scale=960:540:flags=lanczos", "-c:v", "libwebp", "-quality", "80", dest.replace(/\.png$/, ".webp")]);
  console.log(`wrote thumbnail ${relative(REPO, dest)} (${(statSync(dest).size / 1024).toFixed(0)} KB)`);
  process.exit(0);
}

// Build timeline from voice clips.
let t = LEAD;
const beats: any[] = [];
const actions: any[] = [];
const voices: { path: string; at: number }[] = [];
const sfx: { name: string; at: number }[] = [];
const chapterTimes: { at: string; seconds: number; title: string }[] = [];

for (const beat of video.beats) {
  const clip = tighten(clipOf(beat), beat.think);
  const start = t;
  const end = start + clip.d;
  if (beat.chapter) {
    const chSec = chapterTimes.length === 0 ? 0 : start;
    chapterTimes.push({ at: fmtChapterTime(chSec), seconds: chSec, title: beat.chapter });
  }
  const when = (at: number | string) => {
    if (typeof at === "number") return start + at;
    const m = /^end([+-][\d.]+)?$/.exec(at);
    if (!m) throw new Error(`bad "at": ${at}`);
    return end + (m[1] ? parseFloat(m[1]) : 0);
  };
  beats.push({
    who: beat.who,
    chapter: beat.chapter ?? "",
    start,
    end,
    sentences: captions(beat.text, start, clip.talk),
    ...(video.lipsync ? { mouth: mouths(clip.path) } : {}),
  });
  voices.push({ path: clip.path, at: start });
  // A time can be a word of the line instead of a number: "tart" is when "tart" is said ("tart#2" the second time).
  const words = beats[beats.length - 1].sentences.flatMap((s: any) => s.words);
  const plain = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const said = (word: string) => {
    const [key, nth = "1"] = word.split("#");
    const hit = words.filter((w: any) => plain(w.text) === plain(key))[Number(nth) - 1];
    if (!hit) throw new Error(`no word "${word}" in "${beat.text}"`);
    return Math.max(start, hit.start - 0.08);
  };
  for (const a of beat.do ?? []) {
    const at = typeof a.at === "string" && a.at.startsWith("@") ? said(a.at.slice(1)) : when(a.at);
    const rel = (x: number | string) => (typeof x === "string" ? Math.max(0, said(x) - at) : x);
    const timed = (c: any) => (c.cues ? { ...c, cues: c.cues.map((q: any) => ({ ...q, at: rel(q.at) })) } : c);
    // "deepTimes": every `at` and `until` inside a shot, and each of its `marks`, may be a word of the line (or
    // "end", "end-0.5"), and `sounds` is a list of [when, name].
    const deep = (x: any): any => {
      const time = (v: number | string) => (typeof v === "string" && /^end([+-]|$)/.test(v) ? when(v) - at : rel(v));
      if (Array.isArray(x)) return x.map(deep);
      if (!x || typeof x !== "object") return x;
      return Object.fromEntries(Object.entries<any>(x).map(([k, v]) => [k, k === "at" || k === "until" || k === "out" || k === "faint" ? (typeof v === "object" ? deep(v) : time(v))
        : k === "marks" ? Object.fromEntries(Object.entries<any>(v).map(([m, w]) => [m, time(w)])) : k === "sounds" ? v.map(([w, name]: any) => [time(w), name]) : deep(v)]));
    };
    if (video.deepTimes) {
      const { at: _, ...rest } = a;
      const shot = deep(rest);
      actions.push({ ...shot, t: at });
      for (const [w, name] of shot.sounds ?? []) sfx.push({ name, at: at + w });
    } else actions.push({ ...a, t: at, ...(a.chars ? { chars: a.chars.map(timed) } : {}), ...(a.panels ? { panels: a.panels.map(timed) } : {}) });
    if (a.sfx) sfx.push({ name: a.sfx, at: at + rel(a.sfxAt ?? 0) });
  }
  t = end + Math.max(GAP, beat.hold ?? 0);
}
actions.sort((a, b) => a.t - b.t);
const T = t + OUTRO_TAIL;
const art = Object.fromEntries(Object.entries(video.art ?? {}).map(([k, p]: any) => [k, fileUrl(p)]));
const cast = Object.fromEntries(Object.entries(video.cast).map(([k, v]: any) => [k, { name: v.name }]));
const TL = { T, art, cast, beats, actions, chapters: chapterTimes, video };

writeFileSync(join(OUT, "timeline.json"), JSON.stringify(TL, null, 1));
const srt = join(OUT, `${id}.srt`);
writeFileSync(srt, buildSrt(beats));
const chaptersTxt = chapterTimes.map((c) => `${c.at} ${c.title}`).join("\n") + "\n";
writeFileSync(join(OUT, "chapters.txt"), chaptersTxt);

const durMin = Math.floor(T / 60);
const durSec = Math.round(T % 60);
console.log(`${video.beats.length} beats, ${T.toFixed(2)} s (PT${durMin}M${durSec}S), ${Math.ceil(T * FPS)} frames`);
console.log("Chapters:\n" + chapterTimes.map((c) => `  ${c.at} ${c.title}`).join("\n"));

async function openVideoPage(b: Awaited<ReturnType<typeof chromium.launch>>) {
  const p = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await p.goto(pathToFileURL(join(DIR, "page.html")).href);
  await p.addStyleTag({ content: NO_LIGATURES_CSS });
  await p.evaluate((tl) => (window as any).setup(tl), TL);
  return p;
}

const browser = await chromium.launch();
const page = await openVideoPage(browser);
const renderFrame = (at: number) => page.evaluate((x) => (window as any).render(x), at);

const ats = args.includes("--at") ? args.filter((a) => /^[\d.]+$/.test(a)).map(Number) : [];
if (args.includes("--stills")) {
  // Sample every chapter start + middle + end card so we visually inspect every layout.
  const picks = new Set<number>([1.5]);
  for (const ch of chapterTimes) picks.add(Math.min(T - 1, ch.seconds + 3.5));
  for (let i = 0; i < beats.length; i += Math.max(1, Math.floor(beats.length / 12))) {
    picks.add(beats[i].start + (beats[i].end - beats[i].start) * 0.6);
  }
  picks.add(T - 1.2);
  ats.push(...[...picks].sort((a, b) => a - b));
}
if (ats.length) {
  const files: string[] = [];
  for (const at of ats) {
    await renderFrame(at);
    const f = join(OUT, `still_${at.toFixed(2)}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  await browser.close();
  if (args.includes("--stills")) {
    const cols = 4;
    const rows = Math.ceil(files.length / cols);
    run("ffmpeg", [
      "-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex",
      files.map((_, i) => `[${i}]scale=480:270[s${i}]`).join(";") + ";" + files.map((_, i) => `[s${i}]`).join("") +
      `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join("|")}:fill=black`,
      join(OUT, "stills.png"),
    ]);
    console.log(`contact sheet: ${join(OUT, "stills.png")} (${rows} rows, ${files.length} stills)`);
  } else {
    console.log(files.join("\n"));
  }
  process.exit(0);
}

const clipIdx = args.indexOf("--clip");
const clipAt = clipIdx >= 0 ? [Number(args[clipIdx + 1]), Number(args[clipIdx + 2])] : null;
const silent = join(OUT, clipAt ? "clip_picture.mp4" : "picture.mp4");
if (!args.includes("--audio-only")) {
  const t0 = Date.now();
  const usePng = args.includes("--png");
  const noDedup = args.includes("--no-dedup");
  const workersIdx = args.indexOf("--workers");
  const defaultWorkers = Math.min(4, Math.max(2, cpus().length));
  const workers = workersIdx >= 0 && args[workersIdx + 1] ? Math.max(1, parseInt(args[workersIdx + 1], 10) || 1) : defaultWorkers;
  const first = clipAt ? Math.round(clipAt[0] * FPS) : 0;
  const frames = clipAt ? Math.round((clipAt[1] - clipAt[0]) * FPS) : Math.ceil(T * FPS);
  const ext = usePng ? "png" : "jpg";
  const canDedup = !noDedup && await page.evaluate(() =>
    !document.querySelector("canvas") &&
    !document.documentElement.innerHTML.includes("transition:") &&
    !document.documentElement.innerHTML.includes("@keyframes")
  );
  const frameDir = mkdtempSync(join(tmpdir(), `dq-video-${id}-`));
  try {
    const chunkSize = Math.ceil(frames / workers);
    let captured = 0;
    let deduped = 0;
    await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const start = w * chunkSize;
      const end = Math.min(frames, start + chunkSize);
      if (start >= end) return;
      const p = w === 0 ? page : await openVideoPage(browser);
      const cdp = await p.context().newCDPSession(p);
      let prevHtml: string | null = null;
      let prevPath: string | null = null;
      for (let f = start; f < end; f++) {
        const dest = join(frameDir, `frame_${String(f).padStart(6, "0")}.${ext}`);
        const html = await p.evaluate(({ x, check }) => {
          (window as any).render(x);
          return check ? document.body.outerHTML : null;
        }, { x: (first + f) / FPS, check: canDedup });
        if (canDedup && html !== null && html === prevHtml && prevPath) {
          linkSync(prevPath, dest);
          deduped++;
        } else {
          const { data } = await cdp.send("Page.captureScreenshot", usePng ? { format: "png" } : { format: "jpeg", quality: 92 });
          writeFileSync(dest, Buffer.from(data, "base64"));
          prevHtml = html;
          prevPath = dest;
          captured++;
        }
        if ((f - start) % 500 === 0) console.log(`worker ${w}: frame ${f}/${end}`);
      }
      await cdp.detach();
      if (w !== 0) await p.close();
    }));
    const capSec = ((Date.now() - t0) / 1000).toFixed(1);
    const pct = Math.round((deduped / frames) * 100);
    console.log(`captured ${captured}/${frames} frames (${pct}% deduped, ${workers} workers, ${ext}) in ${capSec}s`);
    run("ffmpeg", [
      "-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frameDir, `frame_%06d.${ext}`),
      "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS), silent,
    ]);
  } finally {
    rmSync(frameDir, { recursive: true, force: true });
  }
}
await browser.close();
if (clipAt) {
  const [from, to] = clipAt;
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-ss", String(from), "-t", String(to - from), "-i", join(OUT, `${id}.mp4`),
    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", join(OUT, "clip.mp4")]);
  console.log(`wrote ${join(OUT, "clip.mp4")}`);
  process.exit(0);
}

// Audio mix: subtle looped music bed under voices + crisp UI SFX, normalized to -14 LUFS.
const sfxFile = (name: string) => {
  if (video.sfxFiles?.[name]) return resolve(REPO, video.sfxFiles[name]);
  const sfxDir = resolve(REPO, video.sfx ?? ".");
  const wav = join(sfxDir, `${name}.wav`);
  return existsSync(wav) ? wav : join(sfxDir, `${name}.ogg`);
};
const inputs: string[] = ["-stream_loop", "-1", "-i", resolve(REPO, video.music.file)];
const parts: string[] = [
  `[1]atrim=0:${T},asetpts=N/SR/TB,volume=${video.music.gain_db}dB,afade=t=in:st=0:d=1.0,afade=t=out:st=${Math.max(0, T - 2.0)}:d=2.0,aformat=sample_rates=48000:channel_layouts=stereo[m]`,
];
const mix = ["[m]"];
const clips = [
  ...voices.map((v) => ({ f: v.path, at: v.at, gain: 0, voice: true })),
  ...sfx.map((s) => ({ f: sfxFile(s.name), at: s.at, gain: video.sfxGain?.[s.name] ?? -10, voice: false })),
];
clips.forEach((c, i) => {
  inputs.push("-i", c.f);
  parts.push(`[${i + 2}]aformat=sample_rates=48000:channel_layouts=stereo,volume=${c.gain}dB,adelay=${Math.round(c.at * 1000)}:all=1[a${i}]`);
  mix.push(`[a${i}]`);
});
// "music": { "duck": true } plays the music louder and pulls it down under every line of dialogue
// (a sidechain compressor keyed by the voices), so it carries the gaps without fighting the words.
if (video.music.duck) {
  const voiceIdx = clips.flatMap((c, i) => (c.voice ? [i] : []));
  const voiceTags = voiceIdx.map((i) => `[a${i}]`);
  parts.push(`${voiceTags.join("")}amix=inputs=${voiceTags.length}:normalize=0:duration=longest,apad=whole_dur=${T},asplit=2[vbus][vkey]`);
  parts.push(`[m][vkey]sidechaincompress=threshold=0.05:ratio=3:attack=20:release=450[mduck]`);
  mix.splice(0, mix.length, "[mduck]", "[vbus]", ...clips.flatMap((c, i) => (c.voice ? [] : [`[a${i}]`])));
}
parts.push(`${mix.join("")}amix=inputs=${mix.length}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[out]`);
const final = join(OUT, `${id}.mp4`);
run("ffmpeg", [
  "-y", "-loglevel", "error", "-i", silent, ...inputs, "-filter_complex", parts.join(";"),
  "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
  "-ar", "48000", "-shortest", "-movflags", "+faststart", final,
]);
console.log(`wrote ${final} (${duration(final).toFixed(2)} s)`);
