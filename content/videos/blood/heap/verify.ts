// Truth check for What We Do in the Heap (each episode's verify.ts calls it, and render.ts runs that before every render):
// every program is compiled again, in the pinned Blood and in gcc, and a screen can only show what came back. Also holds
// the parody to its limits. CI runs facts.ts's half of this from ../verify.ts.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { checkTopicVideo } from "../../videos.ts";
import pinned from "../toolchain.json";
import { facts } from "./tools/facts.ts";
import { CAST, SERIES } from "./tools/show.ts";

/** The show may be named as what this spoofs. Its characters, places, makers, cast and catchphrases aren't used. */
const BANNED = /nandor|nadja|laszlo|cravensworth|guillermo|colin robinson|energy vampire|familiar\b|viago|vladislav|deacon|petyr|baron afanas|jackie daytona|staten island|wellington|waititi|clement|novak|berry|demetriou|proksch|guill[eé]n|relentless|werewol(f|ves), not|fucking|\bbat!/i;

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json(), root = join(import.meta.dir, "../../../.."), real = await facts();
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert.deepEqual(member, CAST[who], who);
  for (const [name, f] of Object.entries<any>(v.facts)) {
    assert.deepEqual(f.code, real[name].code, `the program "${name}" (run the script in tools/ again)`);
  }
  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) assert(existsSync(join(root, path)), path);
  const seen: string[] = [v.title, v.summary, v.thumbnailAlt, v.youtube.title, v.youtube.description.replace(/A parody of .*\n/, ""), ...v.youtube.tags, ...v.chapters.map((c: any) => c.title), ...v.thumb.lines.map((l: any) => l[0])];
  let shown = 0;
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "a line needs a speaker and words");
    seen.push(beat.text, beat.say ?? "");
    for (const a of beat.do ?? []) {
      assert(["scene", "panel"].includes(a.kind), a.kind);
      assert(v.art[a.back], `background ${a.back}`);
      if (a.music) assert(existsSync(join(root, a.music)), a.music);
      if (a.fact) {
        const f = real[a.fact];
        for (const q of a.lit ?? []) assert(f.code[q.line], `${a.fact} has no line ${q.line}`);
        for (const r of a.runs ?? []) {
          const did = f.runs.find((x) => x.cmd === r.cmd);
          assert(did, `nobody ran "${r.cmd}" on ${a.fact}`);
          for (const l of r.out) { assert(did.out.some((x) => x.includes(l.text)), `"${r.cmd}" on ${a.fact} never said "${l.text}"`); shown++; }
        }
      } else if (a.kind === "panel") assert(!(a.runs ?? []).length, "what a command prints needs a fact");
      seen.push(a.heading ?? "", JSON.stringify((a.props ?? []).map((q: any) => q.args)), JSON.stringify(a.tag ?? ""), a.slam?.title ?? "");
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `parody limit: "${text}"`);
  // The small print: always there, and with the version it was true of.
  assert(v.youtube.description.includes("pre-alpha") && v.youtube.description.includes("known gaps") && v.youtube.description.includes(`Blood ${pinned.version}`), "the description's small print");
  assert(v.beats.some((b: any) => b.text.includes("pre-alpha")), "somebody has to say it's pre-alpha");
  assert(v.youtube.description.includes("A parody of What We Do in the Shadows"), "say what it's a parody of");
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  for (const { at, title } of v.chapters) assert(v.youtube.description.split("\n").includes(`${at} ${title}`), `chapter ${title} in the description`);
  assert(v.youtube.title.length <= 100, "YouTube title over 100 characters");
  checkTopicVideo(v, "blood", basename(dir));
  console.log(`${basename(dir)} verified: ${Object.keys(v.facts).length} programs compiled, ${shown} lines of output as printed`);
}
