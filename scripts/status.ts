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
import { LEVEL_LABELS, SHORT_LEVELS, type ShortLevel, isShortLevel } from "../content/shorts/levels.ts";

import { resolveLiveShorts } from "../site/pages/shorts.ts";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");
const SHORTS = join(ROOT, "content", "shorts");
/** How long after a Short goes public its first numbers are read (content/shorts/README.md, step 12). */
export const NUMBERS_AFTER_DAYS = 2;

export type ShortStatus = {
  name: string; topic: TopicKey; game?: GameKey; series?: string; level: ShortLevel | ""; title: string; video: string; published: string;
  numbers?: { on: string; views: number; viewedPct?: number; avgSeconds?: number };
};

/** Every Short, by name: what its short.json says about where it is on YouTube (optionally overlaid with live YouTube/Exuvia publish dates). */
export function loadShortStatus(livePublished?: ReadonlyMap<string, string>): ShortStatus[] {
  const all: ShortStatus[] = [];
  for (const topic of readdirSync(SHORTS, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "node_modules").map((d) => d.name)) {
    for (const name of readdirSync(join(SHORTS, topic))) {
      const file = join(SHORTS, topic, name, "short.json");
      if (!existsSync(file)) continue;
      const json = JSON.parse(readFileSync(file, "utf8"));
      const video = json.youtube?.video ?? "";
      const published = json.youtube?.published || (video ? livePublished?.get(video) ?? "" : "");
      all.push({
        name,
        topic: topic as TopicKey,
        game: json.game,
        series: json.series,
        level: isShortLevel(json.level) ? json.level : "",
        title: json.title,
        video,
        published,
        numbers: json.numbers,
      });
    }
  }
  return all.sort((a, b) => (a.name < b.name ? -1 : 1));
}

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** The public Shorts whose first numbers are due (public NUMBERS_AFTER_DAYS or more) and not in their short.json yet. */
export function dueNumbers(shorts: ShortStatus[], today: string): ShortStatus[] {
  return shorts.filter((s) => s.video && s.published && !s.numbers && days(s.published, today) >= NUMBERS_AFTER_DAYS);
}

/** Topic x skill level coverage matrix for all Shorts, highlighting thin tiers. */
export function shortsMatrix(shorts: ShortStatus[]): string[] {
  const out = [
    "",
    "## Shorts by topic and skill level",
    "",
    "Public Shorts across all topics (with total made in parentheses when any are unpublished).",
    "",
    "| Topic | Beginner | Intermediate | Advanced | Total | Gaps (≤1 tier / ≤2 beginner) |",
    "| --- | ---: | ---: | ---: | ---: | --- |",
  ];
  const totals: Record<ShortLevel | "total", { pub: number; made: number }> = {
    beginner: { pub: 0, made: 0 },
    intermediate: { pub: 0, made: 0 },
    advanced: { pub: 0, made: 0 },
    total: { pub: 0, made: 0 },
  };
  const empty: string[] = [];
  const thin: string[] = [];
  const lightBeginner: string[] = [];

  const cell = (pub: number, made: number) => (made === pub ? String(pub) : `${pub} (${made})`);

  for (const topic of Object.keys(TOPICS) as TopicKey[]) {
    const mine = shorts.filter((s) => s.topic === topic);
    const label = TOPICS[topic].word;
    const counts = Object.fromEntries(SHORT_LEVELS.map((lvl) => {
      const atLevel = mine.filter((s) => s.level === lvl);
      const pub = atLevel.filter((s) => s.video && s.published).length;
      const made = atLevel.length;
      totals[lvl].pub += pub;
      totals[lvl].made += made;
      return [lvl, { pub, made }];
    })) as Record<ShortLevel, { pub: number; made: number }>;
    const totalPub = mine.filter((s) => s.video && s.published).length;
    const totalMade = mine.length;
    totals.total.pub += totalPub;
    totals.total.made += totalMade;

    const gaps: string[] = [];
    for (const lvl of SHORT_LEVELS) {
      const n = counts[lvl].pub;
      if (n === 0) {
        gaps.push(`No ${LEVEL_LABELS[lvl]}`);
        empty.push(`${label} ${LEVEL_LABELS[lvl]}`);
      } else if (n === 1) {
        gaps.push(`${LEVEL_LABELS[lvl]} (1)`);
        thin.push(`${label} ${LEVEL_LABELS[lvl]} (1)`);
      }
    }
    if (counts.beginner.pub === 2) {
      gaps.push("Beginner (2)");
      lightBeginner.push(`${label} (2)`);
    }
    out.push(`| ${label} | ${cell(counts.beginner.pub, counts.beginner.made)} | ${cell(counts.intermediate.pub, counts.intermediate.made)} | ${cell(counts.advanced.pub, counts.advanced.made)} | ${cell(totalPub, totalMade)} | ${gaps.join(", ") || "—"} |`);
  }
  out.push(`| **Total** | **${cell(totals.beginner.pub, totals.beginner.made)}** | **${cell(totals.intermediate.pub, totals.intermediate.made)}** | **${cell(totals.advanced.pub, totals.advanced.made)}** | **${cell(totals.total.pub, totals.total.made)}** | |`);
  const notes: string[] = [];
  if (empty.length) notes.push(`- **Empty (0 Shorts):** ${empty.join(", ")}`);
  if (thin.length) notes.push(`- **Thin tiers (1 Short):** ${thin.join(", ")}`);
  if (lightBeginner.length) notes.push(`- **Light beginner tiers (2 Shorts):** ${lightBeginner.join(", ")}`);
  const untagged = shorts.filter((s) => !s.level);
  if (untagged.length) notes.push(`- **Missing level:** ${untagged.map((s) => `\`${s.name}\``).join(", ")}`);
  if (notes.length) out.push("", ...notes);
  return out;
}

export function status(today: string, livePublished?: ReadonlyMap<string, string>): string {
  const shorts = loadShortStatus(livePublished);
  const quizSize = (game: GameKey) => {
    const file = join(ROOT, "content", "quiz", `${GAMES[game].topic}.json`);
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).questions.length : 0;
  };
  const out: string[] = [`# Where everything stands, ${today}`, "", "From `bun scripts/status.ts` (pass `--live` to overlay live YouTube/Exuvia publish status).", "", "## Games", ""];
  out.push("| Game | Teaches | Levels | Quiz | Trailer | Shorts public / made |", "| --- | --- | --- | --- | --- | --- |");
  for (const key of ORDER) {
    const g = GAMES[key];
    const mine = shorts.filter((s) => s.game === key);
    const trailer = g.trailer.youtube ? `[${g.trailer.youtube}](https://www.youtube.com/watch?v=${g.trailer.youtube})` : "none yet";
    out.push(`| [${g.name}](https://dunderquest.com${g.page}) | ${TOPICS[g.topic as TopicKey].name} | ${g.levels.length} | ${quizSize(key)} questions | ${trailer} | ${mine.filter((s) => s.video && s.published).length} / ${mine.length} |`);
  }

  out.push(...shortsMatrix(shorts));

  const shortOwner = (s: ShortStatus) => (s.game ? (GAMES[s.game]?.name ?? s.game) : (s.series ?? TOPICS[s.topic].word));

  const due = dueNumbers(shorts, today);
  out.push("", "## Shorts due their numbers", "", `Public ${NUMBERS_AFTER_DAYS} days or more, with no \`numbers\` in their short.json yet (live stats are tracked daily in Exuvia; optional local snapshot per content/shorts/README.md, step 12).`, "");
  out.push(...(due.length ? due.map((s) => `- \`${s.name}\` (${shortOwner(s)}), public since ${s.published}`) : ["None."]));

  const unpublished = shorts.filter((s) => !s.video || !s.published);
  out.push("", "## Shorts not marked public in short.json yet", "");
  out.push(...(unpublished.length ? unpublished.map((s) => `- \`${s.name}\` (${shortOwner(s)}): ${s.video ? `uploaded as ${s.video} (live go-live status tracked in YouTube/Exuvia)` : "not uploaded"}`) : ["None."]));

  const counted = shorts.filter((s) => s.numbers).sort((a, b) => b.numbers!.views - a.numbers!.views);
  out.push("", "## Shorts' numbers, most viewed first", "");
  if (counted.length) {
    out.push("| Short | Game | Read on | Views | Viewed (%) | Average view (s) |", "| --- | --- | --- | --- | --- | --- |");
    for (const s of counted) {
      const n = s.numbers!;
      out.push(`| [${s.title}](https://www.youtube.com/shorts/${s.video}) | ${shortOwner(s)} | ${n.on} | ${n.views} | ${n.viewedPct ?? ""} | ${n.avgSeconds ?? ""} |`);
    }
  } else out.push("None noted yet.");
  return out.join("\n") + "\n";
}

if (import.meta.main) {
  const at = process.argv.indexOf("--today");
  const today = at > 0 ? process.argv[at + 1] : new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(today ?? "")) throw new Error("--today takes a date, YYYY-MM-DD");
  let live: Map<string, string> | undefined;
  if (process.argv.includes("--live")) {
    const pending = loadShortStatus().filter((s) => s.video && !s.published).map((s) => s.video);
    live = await resolveLiveShorts(pending, { today });
  }
  process.stdout.write(status(today, live));
}
