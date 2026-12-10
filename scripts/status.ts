// Where everything stands, from the files that already say it: each game's
// game.json, its quiz and its Shorts' short.json. Prints Markdown, so it can be
// read in a terminal or pasted into a PR or a note.
//
//   bun scripts/status.ts                    now
//   bun scripts/status.ts --today 2026-12-20 as if it were that day (which Shorts are due their numbers)
//
// Nothing is written: it's worked out fresh each time, so it can't go stale,
// and Shorts made in several sessions at once don't fight over one file.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { GAMES, ORDER, type GameKey } from "../site/static/social/games.ts";
import { TOPICS, type TopicKey } from "../content/topics.ts";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");
const SHORTS = join(ROOT, "content", "shorts");
/** How long after a Short goes public its first numbers are read (content/shorts/README.md, step 12). */
export const NUMBERS_AFTER_DAYS = 2;

export type ShortStatus = {
  name: string; game: GameKey; title: string; video: string; published: string;
  numbers?: { on: string; views: number; viewedPct?: number; avgSeconds?: number };
};

/** Every Short, by name: what its short.json says about where it is on YouTube. */
export function loadShortStatus(): ShortStatus[] {
  const all: ShortStatus[] = [];
  for (const topic of readdirSync(SHORTS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    for (const name of readdirSync(join(SHORTS, topic))) {
      const file = join(SHORTS, topic, name, "short.json");
      if (!existsSync(file)) continue;
      const json = JSON.parse(readFileSync(file, "utf8"));
      all.push({ name, game: json.game, title: json.title, video: json.youtube?.video ?? "", published: json.youtube?.published ?? "", numbers: json.numbers });
    }
  }
  return all.sort((a, b) => (a.name < b.name ? -1 : 1));
}

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** The public Shorts whose first numbers are due (public NUMBERS_AFTER_DAYS or more) and not in their short.json yet. */
export function dueNumbers(shorts: ShortStatus[], today: string): ShortStatus[] {
  return shorts.filter((s) => s.video && s.published && !s.numbers && days(s.published, today) >= NUMBERS_AFTER_DAYS);
}

export function status(today: string): string {
  const shorts = loadShortStatus();
  const quizSize = (game: GameKey) => {
    const file = join(ROOT, "content", "quiz", `${GAMES[game].topic}.json`);
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).questions.length : 0;
  };
  const out: string[] = [`# Where everything stands, ${today}`, "", "From `bun scripts/status.ts`.", "", "## Games", ""];
  out.push("| Game | Teaches | Levels | Quiz | Trailer | Shorts public / made |", "| --- | --- | --- | --- | --- | --- |");
  for (const key of ORDER) {
    const g = GAMES[key];
    const mine = shorts.filter((s) => s.game === key);
    const trailer = g.trailer.youtube ? `[${g.trailer.youtube}](https://www.youtube.com/watch?v=${g.trailer.youtube})` : "none yet";
    out.push(`| [${g.name}](https://dunderquest.com${g.page}) | ${TOPICS[g.topic as TopicKey].name} | ${g.levels.length} | ${quizSize(key)} questions | ${trailer} | ${mine.filter((s) => s.video && s.published).length} / ${mine.length} |`);
  }

  const due = dueNumbers(shorts, today);
  out.push("", "## Shorts due their numbers", "", `Public ${NUMBERS_AFTER_DAYS} days or more, with no \`numbers\` in their short.json yet (content/shorts/README.md, step 12).`, "");
  out.push(...(due.length ? due.map((s) => `- \`${s.name}\` (${GAMES[s.game]?.name ?? s.game}), public since ${s.published}`) : ["None."]));

  const unpublished = shorts.filter((s) => !s.video || !s.published);
  out.push("", "## Shorts not public yet", "");
  out.push(...(unpublished.length ? unpublished.map((s) => `- \`${s.name}\` (${GAMES[s.game]?.name ?? s.game}): ${s.video ? `uploaded as ${s.video}, not public` : "not uploaded"}`) : ["None."]));

  const counted = shorts.filter((s) => s.numbers).sort((a, b) => b.numbers!.views - a.numbers!.views);
  out.push("", "## Shorts' numbers, most viewed first", "");
  if (counted.length) {
    out.push("| Short | Game | Read on | Views | Viewed (%) | Average view (s) |", "| --- | --- | --- | --- | --- | --- |");
    for (const s of counted) {
      const n = s.numbers!;
      out.push(`| [${s.title}](https://www.youtube.com/shorts/${s.video}) | ${GAMES[s.game]?.name ?? s.game} | ${n.on} | ${n.views} | ${n.viewedPct ?? ""} | ${n.avgSeconds ?? ""} |`);
    }
  } else out.push("None noted yet.");
  return out.join("\n") + "\n";
}

if (import.meta.main) {
  const at = process.argv.indexOf("--today");
  const today = at > 0 ? process.argv[at + 1] : new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(today ?? "")) throw new Error("--today takes a date, YYYY-MM-DD");
  process.stdout.write(status(today));
}
