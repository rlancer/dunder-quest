// Truth check for Peep Scope, the JavaScript course, shared by every episode (<slug>/verify.ts calls it; render.ts
// runs that before every render).
//
// The videos show nothing that isn't already a lesson card: every snippet on screen names its card in
// content/lessons/javascript.json and must be an exact run of that card's lines. content/lessons/javascript.test.ts,
// run here too, runs every card in Node and Chrome and holds it to the output it claims.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { cardIn } from "../../lessons/cards.ts";
import { topicLessons } from "../../lessons/lessons.ts";
import { checkTopicVideo } from "../videos.ts";

/** The voices Clive and Jazz have in the Flatmates.js Shorts. */
export const VOICES: Record<string, string> = { clive: "daniel", jazz: "callum" };
/** The show may be named as what this spoofs (docs/decisions/parodies.md). Its characters, actors and catchphrases aren't used. */
const BANNED = /\b(corrigan|jez|jeremy|super ?hans|usborne|sophie|dobby|big suze|johnson|jlb|mitchell|webb|colman|el dude|apollo house)\b|four naan|(?<!question )\bmark\b/i;

const root = join(import.meta.dir, "../../..");

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json();
  const bank = topicLessons("javascript")!;
  assert.equal(v.series, "Peep Scope");
  for (const [who, member] of Object.entries<any>(v.cast)) assert.equal(member.voice, VOICES[who], `${who}'s voice`);
  for (const [name, snippet] of Object.entries<any>(v.snippets)) {
    const card = cardIn(bank, snippet.card);
    assert.equal(snippet.lang, card.lang, `${name}: language`);
    assert(card.code.some((_, i) => snippet.code.every((line: string, j: number) => card.code[i + j] === line)), `${name}: not an exact run of lines from card ${snippet.card}`);
  }

  const seen = [v.title, v.summary, v.thumbnailAlt, ...v.thumb, v.thumbThought, v.youtube.title, v.youtube.description, ...v.youtube.tags, ...v.chapters.map((c: any) => c.title)];
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "beat needs a speaker and a line");
    seen.push(beat.text, beat.say ?? "");
    for (const action of beat.do ?? []) {
      assert(v.art[action.art], `art ${action.art}`);
      for (const c of action.chars ?? [])
        for (const pose of [c.who, ...(c.cues ?? []).map((q: any) => q.pose)]) assert(v.rig[pose] && v.art[`act/${pose}_b0`], `sprite ${pose}`);
      if (action.kind === "pov") assert(action.label || v.cast[action.head] && !action.chars[0]?.who.startsWith(action.head), "nobody looks at himself in a point-of-view shot");
      if (action.hands) assert(v.art[action.hands], `hands ${action.hands}`);
      seen.push(action.heading ?? "", action.detail ?? "", action.label ?? "");
      if (action.kind === "split") {
        const code = v.snippets[action.snippet]?.code;
        assert(code, `snippet ${action.snippet}`);
        for (const line of action.focus) assert(line >= 1 && line <= code.length, `${action.snippet} focus ${line}`);
      }
      if (action.sfx) assert(v.sfxFiles[action.sfx], `sfx ${action.sfx}`);
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `homage limit: "${text}"`);
  assert(/parody of Peep Show/.test(v.youtube.description) && /Not affiliated/.test(v.youtube.description), "the description says what this spoofs");
  assert(!/flatmates\.js|\/flatmates/i.test(v.youtube.description), "videos send people to the lessons, not the game");

  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) assert(existsSync(join(root, path)), path);
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  const chars = v.beats.reduce((n: number, b: any) => n + b.text.length, 0);
  assert(chars >= 2000 && chars <= 4200, `script is ${chars} characters (2,000–4,200)`);
  checkTopicVideo(v, "javascript", basename(dir));

  if (!process.argv.includes("--quick")) {
    const run = spawnSync("bun", ["test", "content/lessons/javascript.test.ts"], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, `content/lessons/javascript.test.ts failed:\n${run.stderr}`);
  }
  console.log(`Episode ${v.episode} verified: ${Object.keys(v.snippets).length} snippets, each a run of a checked lesson card; ${chars} characters`);
}
