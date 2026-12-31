// Truth check for Deny, the enterprise auth and SSO course (each part's verify.ts calls it, and render.ts runs that
// before every render).
//
// Nothing's on a slab that isn't already a lesson card: every snippet names its card in content/lessons/auth.json and must
// be an exact run of that card's lines. The cards are held to the real thing twice over: content/lessons/auth.test.ts (run
// here, so a render fails if it fails) runs the TypeScript with real keys and Web Crypto, and content/lessons/verify.ts
// (CI's `check (lessons)`) runs them against Keycloak, an MIT Kerberos KDC, OpenLDAP and curl --negotiate.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { cardIn } from "../../../lessons/cards.ts";
import { topicLessons } from "../../../lessons/lessons.ts";
import { checkTopicVideo } from "../../videos.ts";
import { CAST, SERIES } from "./tools/show.ts";

/** Dune may be named as what this spoofs. Its characters, places, invented words and best-known lines never appear. */
const BANNED = /arrakis|atreides|harkonnen|fremen|gesserit|mentat|kwisatz|haderach|shai|hulud|\bspice\b|melange|stillsuit|sardaukar|caladan|mind-killer|must flow|muad|lisan|crysknife|thumper|ornithopter|sietch|landsraad|gom jabbar|what's in the box|without rhythm/i;

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json(), root = join(import.meta.dir, "../../../.."), bank = topicLessons("auth")!;
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert.deepEqual(member, CAST[who], who);
  for (const [name, snippet] of Object.entries<any>(v.snippets)) {
    const card = cardIn(bank, snippet.card);
    assert.equal(snippet.lang, card.lang, `${name}: language`);
    assert(card.code.some((_, i) => snippet.code.every((line: string, j: number) => card.code[i + j] === line)), `${name}: not an exact run of lines from card ${snippet.card}`);
  }
  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) assert(existsSync(join(root, path)), path);
  const seen: string[] = [v.title, v.summary, v.thumbnailAlt, v.youtube.title, v.youtube.description, ...v.youtube.tags, ...v.chapters.map((c: any) => c.title), ...v.thumb.lines.map((l: any) => l[0]), ...Object.values<any>(v.cast).map((c) => c.name)];
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "a line needs a speaker and words");
    seen.push(beat.text, beat.say ?? "");
    for (const a of beat.do ?? []) {
      assert(["scene", "slab", "outro"].includes(a.kind), a.kind);
      assert(v.art[a.back], `background ${a.back}`);
      if (a.music) assert(existsSync(join(root, a.music)), a.music);
      if (a.kind === "slab") {
        const code = v.snippets[a.snippet].code;
        for (const m of a.mark ?? []) assert(code.some((l: string) => l.includes(m.text)), `"${m.text}" isn't on the slab in "${beat.text}"`);
        for (const q of a.focus ?? []) for (const l of [q.lines].flat()) assert(l >= 1 && l <= code.length, `line ${l} in "${beat.text}"`);
      }
      seen.push(a.heading ?? "", a.next ?? "", a.super?.text ?? "", a.super?.sub ?? "", JSON.stringify((a.props ?? []).map((q: any) => q.args)));
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `parody limit: "${text}"`);
  assert(/parody of Dune/.test(v.youtube.description), "the description says what it's a parody of");
  assert(!/[<>]/.test(v.youtube.description) && v.youtube.title.length <= 100, "YouTube refuses < and >, and titles over 100 characters");
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  for (const { at, title } of v.chapters) assert(v.youtube.description.split("\n").includes(`${at} ${title}`), `chapter ${title} in the description`);
  checkTopicVideo(v, "auth", basename(dir));
  if (!process.argv.includes("--quick")) {
    const run = spawnSync("bun", ["test", "content/lessons/auth.test.ts"], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, `content/lessons/auth.test.ts failed:\n${run.stderr}`);
  }
  console.log(`Part ${v.episode} verified: ${Object.keys(v.snippets).length} snippets, each a run of a checked lesson card`);
}
