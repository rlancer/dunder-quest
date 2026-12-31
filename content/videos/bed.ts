// The music under a video or a Short, for both render.ts files. Out of the box it's one tune, looped, from the first frame
// to the last. A script can do more with it, by what it puts on a shot:
//   music: "path.ogg"   this tune starts with this shot, from its first note, and plays until another one does (nothing
//                       plays before the first)
//   hush: true          the music stops dead for this shot, and carries on after it. It's what makes a punchline land when
//                       the tune's a cheerful one
// `music.duck` (true, or { ratio }) pulls it down under every line of dialogue.
import { resolve } from "node:path";

type Shot = { t: number; music?: string; hush?: boolean };
type Music = { file: string; gain_db: number; duck?: boolean | { ratio?: number } };

/** Input 1 is the first tune; any others go on the end of the inputs, from number `next`. The bed comes out as [m]. */
export function bed(repo: string, music: Music, shots: Shot[], T: number, next: number, fadeIn: number, fadeOut: number): { first: string[]; more: string[]; parts: string[] } {
  const loop = (f: string) => ["-stream_loop", "-1", "-i", resolve(repo, f)], cues = shots.filter((s) => s.music), n = (x: number) => +x.toFixed(3);
  const ends = `${fadeIn ? `afade=t=in:st=0:d=${fadeIn},` : ""}afade=t=out:st=${Math.max(0, T - fadeOut)}:d=${fadeOut},aformat=sample_rates=48000:channel_layouts=stereo`;
  const quiet = shots.flatMap((s, i) => (s.hush ? [[s.t, shots[i + 1]?.t ?? T]] : []));
  // 1 while it plays, 0 in a hush, with a few hundredths of a second either side so it doesn't click.
  const gate = quiet.length ? `asetnsamples=n=256,volume='${quiet.map(([a, b]) => `max(clip((${n(a)}-t)/0.05\\,0\\,1)\\,clip((t-${n(b)}+0.03)/0.03\\,0\\,1))`).join("*")}':eval=frame,` : "";
  if (!cues.length) return { first: loop(music.file), more: [], parts: [`[1]atrim=0:${T},asetpts=N/SR/TB,volume=${music.gain_db}dB,${gate}${ends}[m]`] };
  const parts = cues.map((c, i) => { const len = (cues[i + 1]?.t ?? T) - c.t; return `[${i ? next + i - 1 : 1}]atrim=0:${n(len)},asetpts=N/SR/TB,volume=${music.gain_db}dB,afade=t=out:st=${n(len - 0.15)}:d=0.15,aformat=sample_rates=48000:channel_layouts=stereo,adelay=${Math.round(c.t * 1000)}:all=1[c${i}]`; });
  parts.push(`${cues.map((_, i) => `[c${i}]`).join("")}amix=inputs=${cues.length}:normalize=0:duration=longest,apad=whole_dur=${T},atrim=0:${T},${gate}${ends}[m]`);
  return { first: loop(cues[0].music!), more: cues.slice(1).flatMap((c) => loop(c.music!)), parts };
}

/** The sidechain that ducks [m] under [vkey], as [mduck]. */
export const duck = (d: Music["duck"]) => `[m][vkey]sidechaincompress=threshold=0.05:ratio=${typeof d === "object" ? d.ratio ?? 3 : 3}:attack=20:release=450[mduck]`;
