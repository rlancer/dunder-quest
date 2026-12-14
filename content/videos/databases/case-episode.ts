import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import bank from "../../lessons/databases.json";

type Episode = {
  cast: Record<string, { voice: string }>;
  art: Record<string, string>;
  files: Record<string, string>;
  setup: string;
  sql: Record<string, string[]>;
  chapters: {at: string; title: string}[];
  lessonCues: Record<string, string>;
  beats: { who: string; text: string; say?: string; do: {file?: string; query?: string; scene: string}[] }[];
};

export function verifyEpisode(video: Episode, dir: string) {
  for (const [slug, at] of Object.entries(video.lessonCues)) {
    assert(bank.lessons.some(lesson => lesson.slug === slug), slug);
    assert(video.chapters.some(chapter => chapter.at === at), at);
  }
  const voices: Record<string,string> = {lt:"chris", doris:"sarah", voss:"roger", bannister:"jessica", brandt:"callum", sloane:"matilda", harrow:"lily"};
  for (const file of Object.values(video.art)) assert(existsSync(file), file);
  const shown = new Set<string>();
  for (const beat of video.beats) {
    assert.equal(video.cast[beat.who].voice, voices[beat.who]);
    const hash = createHash("md5").update(beat.who + "|" + (beat.say ?? beat.text).trim()).digest("hex");
    assert(existsSync(join(dir, "voice", beat.who + "_" + hash.slice(0,10) + ".ogg")), beat.text);
    for (const shot of beat.do) {
      if (shot.file) assert(video.files[shot.file], shot.file);
      if (shot.query) {
        assert(video.sql[shot.query], shot.query);
        shown.add(shot.query);
      }
    }
  }
  const cwd = mkdtempSync(join(tmpdir(), "records-"));
  try {
    for (const [key, [query, expected]] of Object.entries(video.sql)) {
      assert(shown.has(key), key);
      const input = (key === Object.keys(video.sql)[0] ? video.setup + "\n" : "") + query + "\n";
      const run = spawnSync("duckdb", ["-no-agent","-bail","-csv","-noheader","case.db"], {cwd, input, encoding:"utf8"});
      assert.equal(run.status, 0, run.stderr);
      const result = run.stdout.replaceAll("\r","").trim();
      if (query.startsWith("EXPLAIN")) assert(result.includes(expected), result);
      else assert.equal(result, expected, key);
    }
  } finally {
    rmSync(cwd, {recursive:true, force:true});
  }
}
