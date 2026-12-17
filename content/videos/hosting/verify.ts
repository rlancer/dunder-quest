// Truth check for Hosting Nightmares, the hosting and deployment course, shared
// by every episode (content/videos/hosting/<slug>/verify.ts calls it; render.ts
// runs that before every render).
//
// The videos show nothing that isn't already a lesson card or a checked price:
// every snippet on screen names its card in content/lessons/hosting.json and must
// be an exact run of that card's lines, in the card's language, and every dollar
// or euro amount anyone sees or hears must be a price in
// content/lessons/hosting/prices.json (each with its source and the day it was
// checked). The cards are held to the real thing twice over:
// content/lessons/hosting.test.ts (run here, so a render fails if it fails) reruns
// every priced card against prices.json, and content/lessons/verify-hosting.ts
// (CI's `check (lessons)`) runs the rest in Vite, Miniflare, Docker, git and bind.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { cardIn } from "../../lessons/cards.ts";
import { topicLessons } from "../../lessons/lessons.ts";
import { checkTopicVideo } from "../videos.ts";

export const SERIES = "Hosting Nightmares";
/** One Voice Library voice per character, kept across all five episodes. Vera's is a Manchester voice
 * (Rob, 17 December 2026), and episode 1 was re-voiced with it. */
export const VOICES: Record<string, string | string[]> = {
  vera: "RU8huomG1ebFQW6nNko3",
  theo: "Z750C5Od5qXCE2K3aYgR",
  darlene: "03vEurziQfq3V8WZhQvn",
  barry: "xdiwAy0qLEm1dbmYpthk",
  juno: "54Cze5LrTSyLgbO6Fhlc",
  walt: "MKlLqCItoCkvdhrxgtLv",
  meter: "xZOJqW4KGiIUDbmeUtiQ",
};
/** The show it's a homage to, and its host, are never named (see the playbook's tracker row). */
const BANNED = /kitchen nightmares|rams[ae]y|gordon|\bchef\b|idiot\s+sandwich|it'?s raw|shut it down/i;

const root = join(import.meta.dir, "../../..");
let unitChecked = false;

/** Every number in prices.json: the only amounts of money a video may show or say. */
function priceSet(): Set<number> {
  const prices = require(join(root, "content/lessons/hosting/prices.json"));
  const out = new Set<number>();
  const walk = (x: unknown) => {
    if (typeof x === "number") out.add(x);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(prices);
  return out;
}

export async function verify(dir: string) {
  const v = await Bun.file(join(dir, "video.json")).json();
  const bank = topicLessons("hosting")!;
  assert.equal(v.series, SERIES);
  for (const [who, member] of Object.entries<any>(v.cast)) assert([VOICES[who]].flat().includes(member.voice), `${who}'s voice`);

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
    seen.push(beat.text, beat.say ?? "");
    for (const action of beat.do ?? []) {
      assert(v.art[action.art], `art ${action.art}`);
      for (const c of action.chars ?? []) assert(v.art[c.who], `sprite ${c.who}`);
      seen.push(action.heading ?? "", action.detail ?? "", ...(action.columns ?? []).flat());
      if (action.kind === "split") {
        const code = v.snippets[action.snippet]?.code;
        assert(code, `snippet ${action.snippet}`);
        for (const line of [action.focus ?? []].flat()) assert(line >= 1 && line <= code.length, `${action.snippet} focus ${line}`);
      }
      if (action.sfx) assert(v.sfxFiles[action.sfx], `sfx ${action.sfx}`);
    }
  }
  for (const [key] of v.thumbCast ?? []) assert(v.art[key], `thumbnail sprite ${key}`);
  for (const text of seen) assert(!BANNED.test(text), `homage limit: "${text}"`);

  const prices = priceSet();
  for (const text of seen) {
    for (const m of text.matchAll(/[$€]\s?(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s?(?:dollars?|euros?)\b/gi)) {
      const amount = Number((m[1] ?? m[2]).replaceAll(",", ""));
      assert(prices.has(amount), `"${m[0]}" in "${text}" isn't a price in content/lessons/hosting/prices.json`);
    }
  }

  for (const path of [...Object.values<string>(v.art), ...Object.values<string>(v.sfxFiles), v.music.file]) {
    assert(existsSync(join(root, path)), path);
  }
  assert.deepEqual(v.beats.flatMap((b: any) => (b.chapter ? [b.chapter] : [])), v.chapters.map((c: any) => c.title));
  const chars = v.beats.reduce((n: number, b: any) => n + b.text.length, 0);
  assert(chars >= 2000 && chars <= 4200, `script is ${chars} characters (2,000–4,200)`);
  checkTopicVideo(v, "hosting", basename(dir));

  if (!unitChecked && !process.argv.includes("--quick")) {
    const run = spawnSync("bun", ["test", "content/lessons/hosting.test.ts"], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, `content/lessons/hosting.test.ts failed:\n${run.stderr}`);
    unitChecked = true;
  }
  console.log(`Episode ${v.episode} verified: ${Object.keys(v.snippets).length} snippets, each a run of a checked lesson card; ${chars} characters`);
}
