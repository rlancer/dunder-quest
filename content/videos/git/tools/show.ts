// What every video on this stage shares: the cast, the shots, and writing video.json. A video's script is a file beside
// this one (ruins.ts): it says its lines and calls write(). Run it with bun, then voice.py.
//
// Any time (`at`, `until`, `out`) is seconds from the start of the shot, or a word of the line ("chop", or "chop#2" the
// second time it's said), or "end" / "end-0.4", so gestures keep their place when a line is voiced again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { disasters } from "./disasters.ts";

const HERE = join(import.meta.dir, "..");
const REL = "content/videos/git";
export const SERIES = "Prince of Versions";
export const CAST: Record<string, { name: string; voice: string }> = {
  vizier: { name: "Grand Vizier Rebasir", voice: "callum" },
  princess: { name: "Princess Shirin", voice: "lily" },
  prince: { name: "The Prince", voice: "harry" },
  axeman: { name: "Mr. Dee", voice: "xru6qZB94sJdkyqP12qN" },
  hard: { name: "Hard", voice: "KTAbPR4QFlhaTpde6md8" },
  cleaner: { name: "Effie Dix", voice: "jUPSOpRcPt8GMPsWx5fy" },
  dot: { name: "Dot", voice: "kkPJzQOWz2Oz9cUaEaQd" },
};
/** Sound effects, and how loud each plays (dB). Ours are in sfx/; the rest are Sir Render's. */
export const SFX: Record<string, number> = { drumroll: -13, gasp: -10, applause: -14, titter: -13, elephant: -9, parp: -8, sweep: -12, keys: -10, sands: -12, clasp: -7, mallet: -7, stamp: -7, fanfare: -10, sad: -9, pop: -14, chop: -8, thud: -9, ding: -13, whoosh: -14, boom: -9, slide: -11, cheer: -13, squelch: -11 };

type Time = number | string;
export type Any = Record<string, any>;
/** Someone in the picture: V(x, pose, extras). x is 0 to 1920 across the stage. */
const who = (name: string) => (x: number, pose?: string | null, o: Any = {}) => ({ who: name, x, ...(pose ? { pose } : {}), ...o });
export const V = who("vizier"), S = who("princess"), P = who("prince"), D = who("axeman"), H = who("hard"), F = who("cleaner"), O = who("dot"), E = who("elephant");
/** Pose changes: to([1.2, "fear"], ["sword", "hero", { x: 900 }]). */
export const to = (...steps: [Time, string | null, Any?][]) => steps.map(([at, pose, o]) => ({ at, ...(pose ? { pose } : {}), ...o }));
export const scene = (chars: Any[], o: Any = {}) => ({ at: 0, kind: "scene", back: "stage", chars, ...o });
/** A terminal: steps are [when, which step of the run, extras]; a step at -9 is already on the screen. */
export const term = (run: string, heading: string, steps: [Time, number, Any?][], chars: Any[], o: Any = {}) => ({ at: 0, kind: "term", back: "stage", run, heading, steps: steps.map(([at, i, q]) => ({ at, i, ...q })), chars, ...o });
export const board = (has: Any[], put: Any | null, chars: Any[], o: Any = {}) => ({ at: 0, kind: "board", back: "stage", has: [...has], ...(put ? { put } : {}), chars, ...o });
export const prop = (p: string, x: number, y: number, args: any[] = [], o: Any = {}) => ({ p, x, y, args, ...o });
/** The same line, another shot: cut("word", shot). */
export const cut = (at: Time, shot: Any) => ({ ...shot, at: typeof at === "string" && !at.startsWith("end") ? `@${at}` : at });
/** Zoom in on someone, or on a spot. */
export const on = (name: string, z = 1.75, at: Time = 0, o: Any = {}) => ({ at, on: name, z, ...o });
export const look = (x: number, y: number, z: number, at: Time = 0, o: Any = {}) => ({ at, x, y, z, ...o });

export const beats: Any[] = [];
/** A line: say("vizier", "Behold!", shot or [shots], { say: "[shouting] BEHOLD!", hold: .5, chapter: "..." }). */
export function say(name: string, text: string, shots?: Any | Any[], o: Any = {}) {
  beats.push({ who: name, text, ...o, ...(shots ? { do: [shots].flat() } : {}) });
}

export function write(slug: string, m: { title: string; ytTitle: string; summary: string; level: string; story: string; thumb: Any; thumbAlt: string; tags: string[]; hashtags: string; music: string; musicDb?: number; extra: string }) {
  const out = join(HERE, slug, "video.json"), old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  const path = join(HERE, slug, "out/timeline.json"), line = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  const chapters = beats.filter((b) => b.chapter).map((b, i) => ({ at: line?.chapters[i]?.at ?? `${i}:00`, title: b.chapter }));
  const secs = Math.round(line?.T ?? 240), shots = beats.flatMap((b) => b.do ?? []);
  const backs = [...new Set([m.thumb.back, ...shots.map((a) => a.back)])].sort();
  const sounds = [...new Set(shots.flatMap((a) => (a.sounds ?? []).map((s: any) => s[1])))].sort() as string[];
  const all = disasters(), runs = Object.fromEntries([...new Set(shots.filter((a) => a.run).map((a) => a.run))].map((k) => [k, all[k]]));
  const video = {
    series: SERIES, title: m.title, summary: m.summary, level: m.level,
    duration: `${Math.floor(secs / 60)} min ${secs % 60} sec`, durationIso: `PT${Math.floor(secs / 60)}M${secs % 60}S`,
    thumbnail: `videos/${slug}.png`, thumbnailAlt: m.thumbAlt, thumb: m.thumb,
    url: "dunderquest.com/learn/git", fps: 24, tempo: 1.17, lipsync: true, deepTimes: true,
    art: Object.fromEntries(backs.map((k) => [k, `${REL}/art/${k}.jpg`])),
    music: { file: m.music, gain_db: m.musicDb ?? -9, duck: { ratio: 5 } },
    sfxFiles: Object.fromEntries(sounds.map((k) => [k, `${existsSync(join(HERE, `sfx/${k}.ogg`)) ? REL : "content/videos/python"}/sfx/${k}.ogg`])), sfxGain: Object.fromEntries(sounds.map((k) => [k, SFX[k]])),
    cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => beats.some((b) => b.who === k))),
    chapters,
    youtube: {
      title: m.ytTitle,
      description: `${m.summary}\n\n${m.story}\n\n${m.extra}\n\nChapters\n${chapters.map((c) => `${c.at} ${c.title}`).join("\n")}\n\nMore Git, free: one-minute videos and a quiz at https://dunderquest.com/learn/git/\n\nLike and subscribe for more Dunder Quest coding lessons! ${m.hashtags}`,
      tags: m.tags, playlists: ["Prince of Versions", "Lessons"], video: old.youtube?.video ?? "", ...(old.youtube?.published ? { published: old.youtube.published } : {}),
    },
    runs, beats,
  };
  writeFileSync(out, JSON.stringify(video, null, 1) + "\n");
  console.log(slug, beats.reduce((k, b) => k + (b.say ?? b.text).length, 0), "characters,", beats.length, "lines,", shots.length, "shots");
}
