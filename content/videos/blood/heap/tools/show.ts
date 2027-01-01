// What every episode of What We Do in the Heap shares: the cast, the shots, and writing video.json. An episode's script is
// a file beside this one (episode1.ts): it says its lines and calls write(). Run it with bun, then voice.py.
//
// Any time (`at`, `until`) is seconds from the start of the shot, or a word of the line ("axe", or "axe#2" the second time
// it's said), or "end" / "end-0.4", so gestures keep their place when a line is voiced again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { facts } from "./facts.ts";

const HERE = join(import.meta.dir, ".."), ROOT = join(HERE, "../../../..");
const REL = "content/videos/blood/heap";
export const SERIES = "What We Do in the Heap";
/** Google's voices, and how each of them talks. A line's own `as` is added to it. */
export const CAST: Record<string, { name: string; voice: string; style: string }> = {
  kor: { name: "Kor the Dumped", voice: "google:Algenib", style: "booming, grave and wounded, an ancient warlord confessing something shameful" },
  malloca: { name: "Countess Malloca", voice: "google:Gacrux", style: "grand, imperious and delighted with herself" },
  freeman: { name: "Baron Freeman", voice: "google:Algieba", style: "smooth, pompous, languid and very pleased" },
  warren: { name: "Warren Inge", voice: "google:Schedar", style: "flat, nasal, patient and crushingly dull" },
  doug: { name: "Doug Bugg", voice: "google:Achird", style: "soft-spoken, anxious, exhausted and kind, a young man at the end of a very long shift" },
  helga: { name: "Helga", voice: "google:Sulafat", style: "warm, blunt, dry and unhurried, a retired shield-maiden who has made her peace with everything" },
};
/** Sound effects, and how loud each plays (dB). Ours are in sfx/; the others are borrowed. */
export const SFX: Record<string, number> = { printer: -12, jam: -11, caw: -12, hiss: -10, rooster: -13, snore: -9, typing: -15, clink: -11, curtain: -11, lid: -10, bats: -14, creak: -13, bell: -12, poof: -10, whoosh: -14, pop: -14, thud: -9, ding: -13, boom: -10, sad: -10, slide: -13, fanfare: -12, gasp: -12, stamp: -9, choir: -12, scroll: -12, bonk: -8, knock: -9, door: -11, box: -9, crash: -7, hearse: -11, reverse: -12, phone: -12, gulls: -15, window: -9, paint: -11, thunder: -9, squeak: -12, parp: -9, clasp: -9 };
const SHELVES = ["content/videos/blood/heap/sfx", "content/videos/blood/sfx", "content/videos/git/sfx", "content/videos/python/sfx"];
export const shelf = (name: string) => { const dir = SHELVES.find((d) => existsSync(join(ROOT, d, `${name}.ogg`))); if (!dir) throw new Error(`no sound called ${name}`); return `${dir}/${name}.ogg`; };
export const POLKA = `${REL}/music/polka.ogg`, CHASE = `${REL}/music/chase.ogg`;

type Time = number | string;
export type Any = Record<string, any>;
/** Someone in the picture: K(x, pose, extras). x is 0 to 1920 across the room. */
const who = (name: string) => (x: number, pose?: string | null, o: Any = {}) => ({ who: name, x, ...(pose ? { pose } : {}), ...o });
export const K = who("kor"), M = who("malloca"), F = who("freeman"), W = who("warren"), D = who("doug"), H = who("helga");
/** Pose changes: to([1.2, "gasp"], ["axe", "point", { x: 900 }]). */
export const to = (...steps: [Time, string | null, Any?][]) => steps.map(([at, pose, o]) => ({ at, ...(pose ? { pose } : {}), ...o }));
export const scene = (chars: Any[], o: Any = {}) => ({ at: 0, kind: "scene", back: "parlour", chars, ...o });
/** Somebody talking to the camera on their own, in the nook. */
export const alone = (chars: Any[], o: Any = {}) => scene(chars, { back: "nook", talkinghead: true, cams: [on(chars[0].who, 1.55)], ...o });
/** Code, and what the compiler said: lit is [when, line, extras], runs [when, command, what came back]. */
export const panel = (fact: string | null, chars: Any[], o: Any = {}) => ({ at: 0, kind: "panel", back: "study", ...(fact ? { fact } : {}), chars, ...o });
export const lit = (...rows: [Time, number, Any?][]) => rows.map(([at, line, q]) => ({ at, line, ...q }));
export const run = (at: Time, cmd: string, ...out: [string, Any?][]) => ({ at, cmd, out: out.map(([text, q]) => ({ text, ...q })) });
export const prop = (p: string, x: number, y: number, args: any[] = [], o: Any = {}) => ({ p, x, y, args, ...o });
/** The same line, another shot: cut("word", shot). */
export const cut = (at: Time, shot: Any) => ({ ...shot, at: typeof at === "string" && !at.startsWith("end") ? `@${at}` : at });
/** Zoom in on someone, or on a spot. */
export const on = (name: string, z = 1.75, at: Time = 0, o: Any = {}) => ({ at, on: name, z, ...o });
export const look = (x: number, y: number, z: number, at: Time = 0, o: Any = {}) => ({ at, x, y, z, ...o });
export const tag = (at: Time, name: string, line: string, o: Any = {}) => ({ at, name, line, ...o });

export const beats: Any[] = [];
/** A line: say("kor", "I cannot print.", shot or [shots], { as: "a whisper", hold: .5, chapter: "..." }). */
export function say(name: string, text: string, shots?: Any | Any[], o: Any = {}) {
  const { as, ...rest } = o;
  beats.push({ who: name, text, ...(as ? { style: `${CAST[name].style}; here, ${as}` } : {}), ...rest, ...(shots ? { do: [shots].flat() } : {}) });
}

export async function write(slug: string, m: { episode: number; title: string; ytTitle: string; summary: string; level: string; story: string; thumb: Any; thumbAlt: string; tags: string[]; hashtags: string; extra: string; wall?: string }) {
  const out = join(HERE, "..", slug, "video.json"), old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  const path = join(HERE, "..", slug, "out/timeline.json"), line = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  const chapters = beats.filter((b) => b.chapter).map((b, i) => ({ at: line?.chapters[i]?.at ?? `${i}:00`, title: b.chapter }));
  const secs = Math.round(line?.T ?? 300), shots = beats.flatMap((b) => b.do ?? []);
  const backs = [...new Set([m.thumb.back, ...shots.map((a) => a.back), "grain"])].sort();
  const sounds = [...new Set(shots.flatMap((a) => (a.sounds ?? []).map((s: any) => s[1])))].sort() as string[];
  const all = await facts(), used = new Set(shots.filter((a) => a.fact).map((a) => a.fact));
  const video = {
    series: SERIES, episode: m.episode, title: m.title, summary: m.summary, level: m.level,
    duration: `${Math.floor(secs / 60)} min ${secs % 60} sec`, durationIso: `PT${Math.floor(secs / 60)}M${secs % 60}S`,
    thumbnail: `videos/${slug}.png`, thumbnailAlt: m.thumbAlt, thumb: m.thumb, ...(m.wall ? { wall: m.wall } : {}),
    url: "dunderquest.com/learn/blood", fps: 24, tempo: 1.12, lipsync: true, deepTimes: true,
    art: Object.fromEntries(backs.map((k) => [k, `${REL}/art/${k}.jpg`])),
    music: { file: POLKA, gain_db: -11, duck: { ratio: 5 } },
    sfxFiles: Object.fromEntries(sounds.map((k) => [k, shelf(k)])), sfxGain: Object.fromEntries(sounds.map((k) => [k, SFX[k]])),
    cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => beats.some((b) => b.who === k))),
    chapters,
    youtube: {
      title: m.ytTitle,
      description: `${m.summary}\n\n${m.story}\n\n${m.extra}\n\nChapters\n${chapters.map((c) => `${c.at} ${c.title}`).join("\n")}\n\nMore Blood, free: one-minute videos at https://dunderquest.com/learn/blood/\n\nLike and subscribe for more Dunder Quest coding lessons! ${m.hashtags}`,
      tags: m.tags, playlists: [SERIES, "Lessons"], video: old.youtube?.video ?? "", ...(old.youtube?.published ? { published: old.youtube.published } : {}),
    },
    facts: Object.fromEntries(Object.entries(all).filter(([k]) => used.has(k))), beats,
  };
  writeFileSync(out, JSON.stringify(video, null, 1) + "\n");
  console.log(slug, beats.reduce((k, b) => k + (b.say ?? b.text).length, 0), "characters,", beats.length, "lines,", shots.length, "shots");
}
