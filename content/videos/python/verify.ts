// Truth check for Sir Render and the Holy Snail, shared by every chapter (each folder's verify.ts calls it, and
// render.ts runs that before every render). Every snippet runs in the playground's Pyodide and must print exactly
// what Colin's scroll shows, or fail with exactly the error it shows. Also holds the parody to its limits.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { loadPyodide } from "../../../site/node_modules/pyodide/pyodide.mjs";
import { checkTopicVideo } from "../videos.ts";
import { CAST, SERIES } from "./tools/series.ts";

/** The film may be named as what this spoofs (docs/decisions/parodies.md); its people, places and lines aren't used. */
const BANNED = /\barthur\b|lancelot|galahad|\brobin\b|bedevere|patsy|\btim\b|camelot|shrubber|flesh wound|run away|coconut|swallow|knights who|ecky|\bni\b|caerbannog|antioch|cleese|palin|gilliam|\bidle\b|\bchapman\b|spam|dead parrot|silly walk|something completely different/i;

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json();
  const root = join(import.meta.dir, "../../..");
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert.deepEqual(member, CAST[who], who);
  const py = await loadPyodide({ indexURL: join(root, "site/node_modules/pyodide") + "/" });
  py.runPython(`
from contextlib import redirect_stdout
from io import StringIO
def output(source, before):
    names = {}
    with redirect_stdout(StringIO()):
        exec(before, names)
    with redirect_stdout(StringIO()) as stream:
        try:
            exec(source, names)
        except BaseException as e:
            return stream.getvalue() + "!" + type(e).__name__ + (": " + str(e) if str(e) else "")
    return stream.getvalue().rstrip("\\n")
`);
  for (const [name, s] of Object.entries<any>(v.snippets)) {
    if (s.lang) continue; // not Python: the chapter's own verify.ts checks it
    // `uses` names an earlier snippet whose function this one calls. Output is shown wrapped on Colin's scroll, never changed.
    const got = py.runPython(`output(${JSON.stringify(s.code.join("\n"))}, ${JSON.stringify(s.uses ? v.snippets[s.uses].code.join("\n") : "")})`), want = s.err ? (s.out ? s.out + "\n" : "") + "!" + s.err.replace(/\n/g, " ") : s.out;
    assert.equal(got.replace(/\s+$/, ""), String(want).replace(/\s+$/, ""), name);
  }
  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) assert(existsSync(join(root, path)), path);
  const seen: string[] = [v.title, v.summary, v.thumbnailAlt, v.youtube.title, v.youtube.description, ...v.youtube.tags, ...v.chapters.map((c: any) => c.title), ...v.thumb.lines.map((l: any) => l[0])];
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "a line needs a speaker and words");
    seen.push(beat.text, beat.say ?? "");
    for (const a of beat.do ?? []) {
      assert(["scene", "code", "viz", "outro"].includes(a.kind), a.kind);
      if (a.back) assert(v.art[a.back], `background ${a.back}`);
      if (a.kind === "code") {
        const code = v.snippets[a.snippet]?.code;
        assert(code, `snippet ${a.snippet}`);
        for (const n of [...(a.focus ?? []).flatMap((f: any) => f.lines), ...(a.type ?? []).map((q: any) => q.n)]) assert(n >= 1 && n <= code.length, `${a.snippet} line ${n}`);
      }
      seen.push(a.heading ?? "", ...(a.props ?? []).flatMap((q: any) => JSON.stringify(q.args ?? [])), a.slam?.title ?? "", a.slam?.sub ?? "");
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `parody limit: "${text}"`);
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  for (const { at, title } of v.chapters) assert(v.youtube.description.split("\n").includes(`${at} ${title}`), `chapter ${title} in the description`);
  assert(v.youtube.title.length <= 100, "YouTube title over 100 characters");
  checkTopicVideo(v, "python", basename(dir));
  console.log(`Chapter ${v.episode} verified: ${Object.keys(v.snippets).length} snippets run as shown`);
}
