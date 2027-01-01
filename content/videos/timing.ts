// When things happen in a shot, and how open a mouth is: for both render.ts files, content/videos/ and content/shorts/.
import { spawnSync } from "node:child_process";

// How open a mouth is, 12 times a second: 0 closed, 1 half open, 2 open, from how loud the voice is just then
// compared with the rest of its line. Only for a video with "lipsync": true (its page draws the mouths).
const MOUTH_FPS = 12;
export function mouths(clip: string): number[] {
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

type Beat = { text: string; start: number; sentences: { words: { text: string; start: number }[] }[] };
/** A time can be a word of the line instead of a number: "tart" is when "tart" is said ("tart#2" the second time). */
export function sayer(beat: Beat): (word: string) => number {
  const words = beat.sentences.flatMap((s) => s.words), plain = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return (word) => {
    const [key, nth = "1"] = word.split("#");
    const hit = words.filter((w) => plain(w.text) === plain(key))[Number(nth) - 1];
    if (!hit) throw new Error(`no word "${word}" in "${beat.text}"`);
    return Math.max(beat.start, hit.start - 0.08);
  };
}
/**
 * "deepTimes": every `at` and `until` inside a shot, and each of its `marks`, may be a word of the line (or "end",
 * "end-0.5"), and `sounds` is a list of [when, name]. They come out as seconds after the shot's own start, `at`.
 * `when` works out a number or an "end"; `said` a word.
 */
export function deepTimes(shot: any, at: number, when: (v: number | string) => number, said: (word: string) => number): any {
  const time = (v: number | string) => (typeof v !== "string" ? v : /^end([+-]|$)/.test(v) ? when(v) - at : Math.max(0, said(v) - at));
  const deep = (x: any): any => {
    if (Array.isArray(x)) return x.map(deep);
    if (!x || typeof x !== "object") return x;
    return Object.fromEntries(Object.entries<any>(x).map(([k, v]) => [k, k === "at" || k === "until" || k === "out" || k === "faint" ? (typeof v === "object" ? deep(v) : time(v))
      : k === "marks" ? Object.fromEntries(Object.entries<any>(v).map(([m, w]) => [m, time(w)])) : k === "sounds" ? v.map(([w, name]: any) => [time(w), name]) : deep(v)]));
  };
  return deep(shot);
}
