// Truth check for the Git videos on this stage (each folder's verify.ts calls it, and render.ts runs that before every
// render): every command on the terminal runs in real Git again and must print exactly what's shown. Also holds the
// parody to its limits.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { checkTopicVideo } from "../videos.ts";
import { asRecorded, disasters } from "./tools/disasters.ts";
import { CAST, SERIES } from "./tools/show.ts";

/** The game this cast comes from may be named as what it spoofs; its characters, makers and film aren't used. */
const BANNED = /\bjaffar\b|\bjafar\b|\bfarah\b|\bdastan\b|\btamina\b|mechner|ubisoft|\baladdin\b|\biago\b|\bgenie\b|sands of time/i;

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json(), root = join(import.meta.dir, "../../.."), real = asRecorded(disasters());
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert.deepEqual(member, CAST[who], who);
  for (const [name, steps] of Object.entries<any>(v.runs)) assert.deepEqual(steps, real[name], `what Git printed for "${name}" (run the script in tools/ again)`);
  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) assert(existsSync(join(root, path)), path);
  const seen: string[] = [v.title, v.summary, v.thumbnailAlt, v.youtube.title, v.youtube.description, ...v.youtube.tags, ...v.chapters.map((c: any) => c.title), ...v.thumb.lines.map((l: any) => l[0])];
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "a line needs a speaker and words");
    seen.push(beat.text, beat.say ?? "");
    for (const a of beat.do ?? []) {
      assert(["scene", "term", "board", "outro"].includes(a.kind), a.kind);
      assert(v.art[a.back], `background ${a.back}`);
      if (a.kind === "term") {
        const steps = v.runs[a.run], lines = a.steps.flatMap((q: any) => { assert(steps[q.i], `${a.run} step ${q.i}`); return q.lines ? q.lines.map((j: number) => steps[q.i].out[j]) : steps[q.i].out; });
        for (const m of a.mark ?? []) assert(lines.some((l: string) => l?.includes(m.text)), `"${m.text}" isn't on the ${a.run} screen in "${beat.text}"`);
      }
      seen.push(a.heading ?? "", JSON.stringify((a.props ?? []).map((q: any) => q.args)), a.slam?.title ?? "");
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `parody limit: "${text}"`);
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  for (const { at, title } of v.chapters) assert(v.youtube.description.split("\n").includes(`${at} ${title}`), `chapter ${title} in the description`);
  assert(v.youtube.title.length <= 100, "YouTube title over 100 characters");
  checkTopicVideo(v, "git", basename(dir));
  console.log(`${basename(dir)} verified: ${Object.values<any>(v.runs).flat().length} commands print what's shown`);
}
