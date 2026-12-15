// Truth check for The Glass Sea, the enterprise auth and SSO course, shared by
// every episode (content/videos/auth/<slug>/verify.ts calls it; render.ts runs
// that before every render).
//
// The videos show nothing that isn't already a lesson card: every snippet on
// screen names its card in content/lessons/auth.json and must be an exact run
// of that card's lines, in the card's language. The cards themselves are held
// to the real thing twice over: content/lessons/auth.test.ts (run here, so a
// render fails if it fails) runs the TypeScript cards with real keys and Web
// Crypto, and content/lessons/verify.ts (CI's `check (lessons)`) runs them
// against Keycloak 26.8.3, an MIT Kerberos KDC, OpenLDAP and curl --negotiate.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { cardIn } from "../../lessons/cards.ts";
import { topicLessons } from "../../lessons/lessons.ts";
import { checkTopicVideo } from "../videos.ts";

export const SERIES = "The Glass Sea";
/** One Voice Library voice per character, kept across all five episodes. */
export const VOICES: Record<string, string> = {
  wren: "ZF6FPAbjXT4488VcRRnw",
  hale: "G17SuINrv2H9FC6nvetn",
  augur: "bAq8AI9QURijOtmeFFqT",
};
/** Dune's own names and terms never appear in anything viewers see (see the playbook's tracker row). */
const BANNED = /arrakis|\bdune\b(?!s)|atreides|harkonnen|fremen|gesserit|mentat|kwisatz|haderach|shai|hulud|\bspice\b|melange|stillsuit|sardaukar|caladan|mind-killer|must flow|muad|lisan|crysknife|thumper/i;

const root = join(import.meta.dir, "../../..");
let unitChecked = false;

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json();
  const bank = topicLessons("auth")!;
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert.equal(member.voice, VOICES[who], `${who}'s voice`);

  for (const [name, snippet] of Object.entries<any>(v.snippets)) {
    const card = cardIn(bank, snippet.card);
    assert.equal(snippet.lang, card.lang, `${name}: language`);
    const at = card.code.findIndex((_, i) => snippet.code.every((line: string, j: number) => card.code[i + j] === line));
    assert(at >= 0, `${name}: not an exact run of lines from card ${snippet.card}`);
  }

  const seen = [v.title, v.summary, v.thumbnailAlt, ...v.thumb, v.youtube.title, v.youtube.description, ...v.youtube.tags,
    ...Object.values<any>(v.cast).map((c) => c.name), ...v.chapters.map((c: any) => c.title)];
  for (const beat of v.beats) {
    assert(v.cast[beat.who] && beat.text, "beat needs a speaker and a line");
    seen.push(beat.text);
    for (const action of beat.do ?? []) {
      assert(v.art[action.art], `art ${action.art}`);
      seen.push(action.heading ?? "", action.detail ?? "", ...(action.columns ?? []).flat());
      if (action.kind === "split") {
        const code = v.snippets[action.snippet]?.code;
        assert(code, `snippet ${action.snippet}`);
        for (const line of [action.focus ?? []].flat()) assert(line >= 1 && line <= code.length, `${action.snippet} focus ${line}`);
      }
      if (action.sfx) assert(v.sfxFiles[action.sfx], `sfx ${action.sfx}`);
    }
  }
  for (const text of seen) assert(!BANNED.test(text), `homage limit: "${text}"`);

  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) {
    assert(existsSync(join(root, path)), path);
  }
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  const chars = v.beats.reduce((n: number, b: any) => n + b.text.length, 0);
  assert(chars >= 2000 && chars <= 4200, `script is ${chars} characters (2,000–4,200)`);
  checkTopicVideo(v, "auth", basename(dir));

  if (!unitChecked && !process.argv.includes("--quick")) {
    const run = spawnSync("bun", ["test", "content/lessons/auth.test.ts"], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, `content/lessons/auth.test.ts failed:\n${run.stderr}`);
    unitChecked = true;
  }
  console.log(`Episode ${v.episode} verified: ${Object.keys(v.snippets).length} snippets, each a run of a checked lesson card; ${chars} characters`);
}
