// What every part of Deny shares: the cast, the shots, and writing video.json. A part's script is a file beside this one
// (part1.ts): it says its lines and calls write(). Run it with bun, then voice.py.
//
// Any time (`at`, `until`) is seconds from the start of the shot, or a word of the line ("chop", or "chop#2" the second
// time it's said), or "end" / "end-0.4", so gestures keep their place when a line is voiced again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cardIn } from "../../../../lessons/cards.ts";
import { topicLessons } from "../../../../lessons/lessons.ts";

const HERE = join(import.meta.dir, ".."), REL = "content/videos/auth/deny";
export const SERIES = "Deny";
export const CAST: Record<string, { name: string; voice: string }> = {
  otto: { name: "Otto Rized", voice: "P0SJWrIqnGXE2qxjsVX5" },
  mother: { name: "Mother Superuser", voice: "fgDJOgmENIR82PueQrVs" },
  noah: { name: "Noah Entry", voice: "7rQX8r6PVq3gfJ8rZzyE" },
  baron: { name: "The Baron Mallory", voice: "tUVMjP56ZNYXlKLsRXbo" },
  polly: { name: "Polly Cy", voice: "NNlPuk2Pv2RnraA6G8yp" },
  samuel: { name: "Lord Samuel", voice: "UlQzP061AqptrSLuYnFf" },
  bob: { name: "Bob Okafor", voice: "lL4hpA5hxNF3ovpnRQT5" },
  kerry: { name: "Kerry B. Ross", voice: "r3jX8PdCqoCV8ddsyMEg" },
};
/** Sound effects, and how loud each plays (dB). Ours are in sfx/; the rest are The Golden Ruins' and Sir Render's. */
export const SFX: Record<string, number> = { rumble: -9, groan: -8, gulp: -6, tone: -12, stone: -11, knock: -7, doors: -12, balloon: -7, deflate: -12, shimmer: -15, hiss: -10, gasp: -13, stamp: -7, ding: -13, sad: -9, choir: -11, titter: -13, whoosh: -13, pop: -14, thud: -9, boom: -9, cheer: -13, parp: -8, beep: -11, phone: -12, fanfare: -10, barks: -10, crowd: -13, pour: -9, squeak: -10, squelch: -11, slide: -12, coins: -10, applause: -14 };

type Time = number | string;
export type Any = Record<string, any>;
/** Someone in the picture: O(x, pose, extras). x is 0 to 1920 across the stage. */
const who = (name: string) => (x: number, pose?: string | null, o: Any = {}) => ({ who: name, x, ...(pose ? { pose } : {}), ...o });
export const O = who("otto"), M = who("mother"), N = who("noah"), B = who("baron"), P = who("polly"), A = who("alice"), S = who("samuel"), K = who("bob"), W = who("worker"), D = who("kerry");
export const to = (...steps: [Time, string | null, Any?][]) => steps.map(([at, pose, o]) => ({ at, ...(pose ? { pose } : {}), ...o }));
export const scene = (back: string, chars: Any[], o: Any = {}) => ({ at: 0, kind: "scene", back, chars, ...o });
/** A lesson card's code, carved in a slab. The snippet is a run of that card's lines: all of it, or `cut` [first, last]. */
const used: Record<string, Any> = {};
export function slab(card: string, heading: string, chars: Any[], o: Any = {}) {
  const found = cardIn(topicLessons("auth")!, card), { cut: part, ...rest } = o, name = part ? `${card}-${part.join("-")}` : card;
  used[name] = { card, lang: found.lang, code: part ? found.code.slice(part[0] - 1, part[1]) : found.code };
  return { at: 0, kind: "slab", back: "hall", snippet: name, heading, chars, ...rest };
}
export const prop = (p: string, x: number, y: number, args: any[] = [], o: Any = {}) => ({ p, x, y, args, ...o });
/** The same line, another shot: cut("word", shot). */
export const cut = (at: Time, shot: Any) => ({ ...shot, at: typeof at === "string" && !at.startsWith("end") ? `@${at}` : at });
export const on = (name: string, z = 1.75, at: Time = 0, o: Any = {}) => ({ at, on: name, z, ...o });
export const look = (x: number, y: number, z: number, at: Time = 0, o: Any = {}) => ({ at, x, y, z, ...o });

export const beats: Any[] = [];
/** A line: say("noah", "Halt!", shot or [shots], { say: "[bored] Halt.", hold: .5, chapter: "..." }). */
export function say(name: string, text: string, shots?: Any | Any[], o: Any = {}) { beats.push({ who: name, text, ...o, ...(shots ? { do: [shots].flat() } : {}) }); }

export function write(slug: string, m: { episode: number; title: string; ytTitle: string; summary: string; level: string; story: string; learn: string[]; thumb: Any; thumbAlt: string; tags: string[]; music: string; musicDb?: number }) {
  const out = join(HERE, "..", slug, "video.json"), old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  const path = join(HERE, "..", slug, "out/timeline.json"), line = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  const chapters = beats.filter((b) => b.chapter).map((b, i) => ({ at: line?.chapters[i]?.at ?? `${i}:00`, title: b.chapter }));
  const secs = Math.round(line?.T ?? 240), shots = beats.flatMap((b) => b.do ?? []);
  const backs = [...new Set(["inside", m.thumb.back, ...shots.map((a) => a.back)])].sort();
  const sounds = [...new Set(shots.flatMap((a) => (a.sounds ?? []).map((s: any) => s[1])))].sort() as string[];
  const home = (k: string) => [REL, "content/videos/git", "content/videos/python"].find((d) => existsSync(join(HERE, "../../../..", d, `sfx/${k}.ogg`))) ?? REL;
  const video = {
    episode: m.episode, series: SERIES, title: m.title, summary: m.summary, level: m.level,
    duration: `${Math.floor(secs / 60)} min ${secs % 60} sec`, durationIso: `PT${Math.floor(secs / 60)}M${secs % 60}S`,
    thumbnail: `videos/${slug}.png`, thumbnailAlt: m.thumbAlt, thumb: m.thumb,
    url: "dunderquest.com/learn/auth", fps: 24, tempo: 1.16, lipsync: true, deepTimes: true,
    art: Object.fromEntries(backs.map((k) => [k, `${REL}/art/${k}.jpg`])),
    music: { file: m.music, gain_db: m.musicDb ?? -9, duck: { ratio: 7 } },
    sfxFiles: Object.fromEntries(sounds.map((k) => [k, `${home(k)}/sfx/${k}.ogg`])), sfxGain: Object.fromEntries(sounds.map((k) => { if (SFX[k] === undefined) throw new Error(`how loud is "${k}"?`); return [k, SFX[k]]; })),
    cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => beats.some((b) => b.who === k))),
    chapters, snippets: used,
    youtube: {
      title: m.ytTitle,
      description: `${m.summary}\n\n${m.story}\n\nWhat's in it\n${m.learn.map((l) => `• ${l}`).join("\n")}\n\nChapters\n${chapters.map((c) => `${c.at} ${c.title}`).join("\n")}\n\nTwelve free lessons on enterprise sign-in, with quick checks: https://dunderquest.com/learn/auth/\n\nLike and subscribe for more Dunder Quest coding lessons! No token needed.\n\n#OAuth #JWT #Programming`,
      tags: m.tags, playlists: old.youtube?.playlists ?? ["Enterprise Auth and SSO", "Lessons"], video: old.youtube?.video ?? "", ...(old.youtube?.published ? { published: old.youtube.published } : {}),
    },
    beats,
  };
  writeFileSync(out, JSON.stringify(video, null, 1) + "\n");
  const count = (w?: string) => beats.filter((b) => !w || b.who === w).reduce((k, b) => k + (b.say ?? b.text).length, 0);
  console.log(slug, count(), "characters", JSON.stringify(Object.fromEntries(Object.keys(video.cast).map((w) => [w, count(w)]))), beats.length, "lines,", shots.length, "shots");
}
