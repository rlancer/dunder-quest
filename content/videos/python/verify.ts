import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { loadPyodide } from "../../../site/node_modules/pyodide/pyodide.mjs";
import { checkTopicVideo } from "../videos.ts";

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json();
  const root = join(import.meta.dir, "../../..");
  assert.equal(v.cast.squire.voice, "will");
  assert.equal(v.cast.tom.voice, "callum");
  assert.equal(v.series, "The Copper Road");
  const py = await loadPyodide({ indexURL: join(root, "site/node_modules/pyodide") + "/" });
  py.runPython(`
from contextlib import redirect_stdout
from io import StringIO
def output(source):
    with redirect_stdout(StringIO()) as stream:
        exec(source, {})
    return stream.getvalue().rstrip("\\n")
`);
  for (const [name, snippet] of Object.entries<any>(v.snippets)) {
    const code = snippet.code.join("\n");
    assert.equal(py.runPython(`output(${JSON.stringify(code)})`), snippet.out, name);
  }
  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) {
    assert(existsSync(join(root, path)), path);
  }
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text);
    for (const action of beat.do) {
      assert(v.art[action.art]);
      if (action.kind === "split") assert(v.snippets[action.snippet]);
      if (action.sfx) assert(v.sfxFiles[action.sfx]);
    }
  }
  assert.deepEqual(v.beats.flatMap((b: any) => b.chapter ? [b.chapter] : []), v.chapters.map((c: any) => c.title));
  checkTopicVideo(v, "python", basename(dir));
  console.log("Episode", v.episode, "verified", Object.keys(v.snippets).length, "Python examples");
}
