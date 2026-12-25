// What every chapter of Sir Render and the Holy Snail shares: the cast, the shots, and writing video.json. A chapter's
// script is tools/chapter1.ts and so on: it says its lines and calls write(). Run one with bun, then voice.py.
//
// Any time (`at`, `until`, a mark, `out`) is seconds from the start of the shot, or a word of the line ("sword", or
// "sword#2" the second time it's said), or "end" / "end-0.4", so gestures keep their place when a line is voiced again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HERE = join(import.meta.dir, "..");
const REL = "content/videos/python";
export const SERIES = "Sir Render and the Holy Snail";
export const CAST: Record<string, { name: string; voice: string }> = {
  render: { name: "Sir Render", voice: "jcm0A25XPeyOWvAQUhFK" },
  tom: { name: "Tom the Enchanter", voice: "b1A9OAVD1Yu0SjoFdv4A" },
  colin: { name: "Colin the Python", voice: "WAixHs5LYSwPVDJxQgN7" },
  errol: { name: "Brother Errol", voice: "cwo4ramDmreHdb4b1Jxz" },
  snail: { name: "The Holy Snail", voice: "UmQN7jS1Ee8B1czsUtQh" },
};
/** Sound effects, and how loud each plays (dB). */
export const SFX: Record<string, number> = { choir: -9, boom: -8, fanfare: -10, sad: -9, squelch: -10, scroll: -14, quill: -20, pop: -14, chop: -9, coins: -13, thunder: -9, cheer: -13, slide: -10, squeak: -9, thud: -9, ding: -13, whoosh: -15 };

type Time = number | string;
export type Any = Record<string, any>;
/** Someone in the picture: who(x, pose, extras). x is 0 to 1800 across the miniature. */
const who = (name: string) => (x: number, pose?: string | null, o: Any = {}) => ({ who: name, x, ...(pose ? { pose } : {}), ...o });
export const R = who("render"), T = who("tom"), C = who("colin"), E = who("errol"), S = who("snail");
/** A villager, told apart by `kind` (0 to 4). Number 3 is Gerald. */
export const Vil = (kind: number, x: number, pose = "idle", o: Any = {}) => ({ who: `villager${kind}`, kind, x, pose, ...o });
/** Pose changes: to([1.2, "fear"], ["sword", "hero", { x: 900 }]). */
export const to = (...steps: [Time, string | null, Any?][]) => steps.map(([at, pose, o]) => ({ at, ...(pose ? { pose } : {}), ...o }));
export const scene = (back: string, chars: Any[], o: Any = {}) => ({ at: 0, kind: "scene", back, chars, ...o });
export const code = (snippet: string, heading: string, chars: Any[], o: Any = {}) => ({ at: 0, kind: "code", back: "hills", snippet, heading, chars, ...o });
export const viz = (name: string, heading: string, marks: Record<string, Time>, o: Any = {}) => ({ at: 0, kind: "viz", viz: name, heading, marks, ...o });
export const prop = (p: string, x: number, y: number, args: any[] = [], o: Any = {}) => ({ p, x, y, args, ...o });
/** The same shot, later in the line: cut("word", shot). */
export const cut = (at: Time, shot: Any) => ({ ...shot, at: typeof at === "string" && !at.startsWith("end") ? `@${at}` : at });
/** Zoom in on someone, or on a spot. */
export const on = (name: string, z = 1.75, at: Time = 0, o: Any = {}) => ({ at, on: name, z, ...o });
export const look = (x: number, y: number, z: number, at: Time = 0, o: Any = {}) => ({ at, x, y, z, ...o });

export const beats: Any[] = [];
/** A line: say("tom", "Behold!", shot or [shots], { say: "[shouting] BEHOLD!", hold: .5, chapter: "..." }). */
export function say(name: string, text: string, shots?: Any | Any[], o: Any = {}) {
  beats.push({ who: name, text, ...o, ...(shots ? { do: [shots].flat() } : {}) });
}

export function write(slug: string, m: { episode: number; title: string; summary: string; level: string; story: string; thumb: Any; thumbAlt: string; tags: string[]; hashtags: string; music: string; musicDb?: number; snippets: Record<string, Any>; extra?: string }) {
  const out = join(HERE, slug, "video.json");
  const old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  const again = old.series === SERIES; // times measured by render.ts and the YouTube ID are kept, but not the old series'
  const line = existsSync(join(HERE, slug, "out/timeline.json")) ? JSON.parse(readFileSync(join(HERE, slug, "out/timeline.json"), "utf8")) : null;
  const measured = line?.video?.series === SERIES ? line : null;
  const chapters = beats.filter((b) => b.chapter).map((b, i) => ({ at: measured?.chapters[i]?.at ?? `${i}:00`, title: b.chapter }));
  const secs = Math.round(measured?.T ?? 240);
  const shots = beats.flatMap((b) => b.do ?? []);
  const backs = [...new Set(["page", m.thumb.back, ...shots.map((a) => a.back).filter(Boolean)])].sort();
  const sounds = [...new Set(shots.flatMap((a) => (a.sounds ?? []).map((s: any) => s[1])))].sort() as string[];
  const times = chapters.map((c) => `${c.at} ${c.title}`).join("\n");
  const video = {
    episode: m.episode, series: SERIES, title: m.title, summary: m.summary, level: m.level,
    duration: `${Math.floor(secs / 60)} min ${secs % 60} sec`, durationIso: `PT${Math.floor(secs / 60)}M${secs % 60}S`,
    thumbnail: `videos/${slug}.png`, thumbnailAlt: m.thumbAlt, thumb: m.thumb,
    url: "dunderquest.com/learn/python", fps: 24, tempo: 1.05, lipsync: true, deepTimes: true,
    art: Object.fromEntries(backs.map((k) => [k, `${REL}/art/${k}.jpg`])),
    music: { file: m.music, gain_db: m.musicDb ?? -13, duck: true },
    sfxFiles: Object.fromEntries(sounds.map((k) => [k, `${REL}/sfx/${k}.ogg`])), sfxGain: Object.fromEntries(sounds.map((k) => [k, SFX[k]])),
    cast: Object.fromEntries(Object.entries(CAST).filter(([k]) => beats.some((b) => b.who === k))),
    chapters,
    youtube: {
      title: m.title,
      description: `${m.summary}\n\n${SERIES} • Python course, chapter ${m.episode} of 6. A parody of Monty Python and the Holy Grail, drawn as a medieval manuscript: ${m.story} Every example really runs, in Python 3.14. Not affiliated with or endorsed by the makers of Monty Python.\n\n${m.extra ? `${m.extra}\n\n` : ""}Chapters\n${times}\n\nTry the code, read all the lessons and take the quick checks for free at https://dunderquest.com/learn/python/\n\nLike and subscribe for more Dunder Quest coding lessons! ${m.hashtags}`,
      tags: m.tags, playlists: ["Dunder Quest", "Lessons"], video: again ? old.youtube.video : "", ...(again && old.youtube.published ? { published: old.youtube.published } : {}),
    },
    snippets: m.snippets, beats,
  };
  writeFileSync(out, JSON.stringify(video, null, 1) + "\n");
  console.log(slug, beats.reduce((n, b) => n + (b.say ?? b.text).length, 0), "characters,", beats.length, "lines,", shots.length, "shots");
}
