// Written lessons grouped by topic: content/lessons/<topic>.json, keyed like
// content/topics.json. Each lesson has focused concept cards (with real wire
// frames or SDK snippets) and self-check questions. site/build.ts renders them
// at /learn/<topic>/<slug>/ and lists them on /learn/<topic>/.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SHORT_LEVELS, type ShortLevel, isShortLevel } from "../shorts/levels.ts";
import { type TopicKey, isTopic } from "../topics.ts";

export const LESSONS_DIR = dirname(Bun.fileURLToPath(import.meta.url));

export const LESSON_LANGS = ["JSON", "TypeScript", "JavaScript", "HTML", "HTTP", "Shell", "Python", "SQL", "Markdown", "XML", "Dockerfile", "DNS", "Blood", "C"] as const;
export type LessonLang = (typeof LESSON_LANGS)[number];

export type LessonCard = {
  /** Anchor id within the lesson page. */
  id: string;
  /** Short category label over the card, e.g. "Wire format", "TypeScript SDK", "Gotcha". */
  kicker: string;
  /** Card heading. */
  title: string;
  /** Language label for the snippet. */
  lang: LessonLang;
  /** Code lines shown in the card. */
  code: string[];
  /** Plain-English takeaway explaining why it works this way. */
  insight: string;
  /** Optional callout highlighting a critical gotcha or spec rule. */
  warning?: string;
};

export type LessonCheck = {
  /** Question text. */
  prompt: string;
  /** Optional snippet shown above the choices. */
  code?: string[];
  /** Language label for the snippet, if any. */
  lang?: LessonLang;
  /** Three or four choices. */
  options: string[];
  /** Index of the right option (0-based). */
  answer: number;
  /** Short hint shown on demand. */
  hint: string;
  /** Plain-English explanation revealed with the answer. */
  explanation: string;
};

export type LessonVideoRef = {
  /** Folder slug under content/videos/<topic>/<slug>/. */
  slug: string;
  /** Optional chapter timestamp ("M:SS") to cue playback at. */
  start?: string;
  /** Optional short chapter label shown above the player. */
  label?: string;
};

export type TopicLesson = {
  /** URL slug under /learn/<topic>/<slug>/. */
  slug: string;
  /** Progression tier: beginner, intermediate, or advanced. */
  level: ShortLevel;
  /** Lesson title. */
  title: string;
  /** One-sentence summary for hub cards, teachers table, and search. */
  summary: string;
  /** Opening explanation on the lesson page. */
  intro: string;
  /** Optional companion long-form video cued to the matching chapter. */
  video?: LessonVideoRef;
  cards: LessonCard[];
  checks: LessonCheck[];
};

export type TopicLessonBank = {
  /** Topic key matching content/topics.json and the filename <topic>.json. */
  topic: TopicKey;
  /** Short overview shown at the top of the topic's syllabus section. */
  intro: string;
  /** Note about the spec / runtime version the lessons target. */
  specNote: string;
  lessons: TopicLesson[];
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const START_RE = /^\d+:\d{2}$/;
const tsTranspiler = new Bun.Transpiler({ loader: "ts" });
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

/** Validates a topic lesson bank and every JSON / TypeScript code snippet inside it. */
export function checkTopicLessons(bank: TopicLessonBank, file: string): TopicLessonBank {
  const where = `content/lessons/${file}`;
  const fail = (why: string): never => {
    throw new Error(`${where}: ${why}`);
  };
  const key = file.replace(/\.json$/, "");
  if (!isTopic(key)) fail(`filename should be a topic in content/topics.json`);
  if (bank.topic !== key) fail(`"topic" (${bank.topic}) doesn't match filename (${key})`);
  if (!bank.intro || !bank.specNote) fail(`needs "intro" and "specNote"`);
  if (!Array.isArray(bank.lessons) || bank.lessons.length === 0) fail(`needs at least one lesson`);

  const slugs = new Set<string>();
  const answerSlots = new Set<number>();

  bank.lessons.forEach((lesson, li) => {
    const at = `lesson ${li + 1} (${lesson.slug || "unnamed"})`;
    if (!SLUG_RE.test(lesson.slug ?? "")) fail(`${at}: invalid slug`);
    if (slugs.has(lesson.slug)) fail(`${at}: duplicate slug`);
    slugs.add(lesson.slug);
    if (!isShortLevel(lesson.level)) fail(`${at}: level must be one of ${SHORT_LEVELS.join(", ")}`);
    if (!lesson.title || !lesson.summary || !lesson.intro) fail(`${at}: needs title, summary, and intro`);
    if (lesson.video) {
      if (!SLUG_RE.test(lesson.video.slug ?? "")) fail(`${at}: invalid video.slug`);
      if (lesson.video.start !== undefined && !START_RE.test(lesson.video.start)) {
        fail(`${at}: video.start must be M:SS`);
      }
    }
    if (!Array.isArray(lesson.cards) || lesson.cards.length < 2) fail(`${at}: needs at least 2 concept cards`);
    if (!Array.isArray(lesson.checks) || lesson.checks.length < 2) fail(`${at}: needs at least 2 self-checks`);

    const cardIds = new Set<string>();
    lesson.cards.forEach((card, ci) => {
      const cat = `${at} card ${ci + 1}`;
      if (!SLUG_RE.test(card.id ?? "")) fail(`${cat}: invalid id "${card.id}"`);
      if (cardIds.has(card.id)) fail(`${cat}: duplicate card id "${card.id}"`);
      cardIds.add(card.id);
      if (!card.kicker || !card.title || !card.insight) fail(`${cat}: needs kicker, title, and insight`);
      if (!LESSON_LANGS.includes(card.lang)) fail(`${cat}: lang must be one of ${LESSON_LANGS.join(", ")}`);
      if (!Array.isArray(card.code) || card.code.length === 0) fail(`${cat}: needs code lines`);
      const source = card.code.join("\n");
      if (card.lang === "JSON") {
        try {
          JSON.parse(source);
        } catch (err) {
          fail(`${cat}: invalid JSON snippet (${err})`);
        }
      } else if (card.lang === "TypeScript") {
        try {
          tsTranspiler.transformSync(source);
        } catch (err) {
          fail(`${cat}: TypeScript syntax error (${err})`);
        }
      } else if (card.lang === "JavaScript") {
        // Syntax only: content/lessons/javascript.test.ts runs them in Node and Chrome.
        try {
          new AsyncFunction(source);
        } catch (err) {
          fail(`${cat}: JavaScript syntax error (${err})`);
        }
      }
    });

    lesson.checks.forEach((chk, qi) => {
      const qat = `${at} check ${qi + 1}`;
      if (!chk.prompt || !chk.hint || !chk.explanation) fail(`${qat}: needs prompt, hint, and explanation`);
      if (!Array.isArray(chk.options) || chk.options.length < 3 || chk.options.length > 4) {
        fail(`${qat}: needs 3 or 4 options`);
      }
      if (new Set(chk.options).size !== chk.options.length) fail(`${qat}: duplicate option`);
      if (!Number.isInteger(chk.answer) || chk.answer < 0 || chk.answer >= chk.options.length) {
        fail(`${qat}: answer index out of range`);
      }
      if (chk.code && chk.lang === "JSON") {
        try {
          JSON.parse(chk.code.join("\n"));
        } catch (err) {
          fail(`${qat}: invalid JSON snippet (${err})`);
        }
      }
      answerSlots.add(chk.answer);
    });
  });

  if (answerSlots.size < 3) fail(`right answers are clustered in only ${answerSlots.size} slots: distribute them`);
  return bank;
}

let cached: Map<TopicKey, TopicLessonBank> | undefined;

/** Every written lesson bank in content/lessons/<topic>.json, keyed by topic. */
export function allTopicLessons(): Map<TopicKey, TopicLessonBank> {
  if (cached) return cached;
  const out = new Map<TopicKey, TopicLessonBank>();
  if (!existsSync(LESSONS_DIR)) return (cached = out);
  for (const file of readdirSync(LESSONS_DIR).filter((f) => f.endsWith(".json")).sort()) {
    const bank = checkTopicLessons(JSON.parse(readFileSync(join(LESSONS_DIR, file), "utf8")), file);
    out.set(bank.topic, bank);
  }
  return (cached = out);
}

/** The written lesson bank for one topic, or null if none exists yet. */
export function topicLessons(key: TopicKey): TopicLessonBank | null {
  return allTopicLessons().get(key) ?? null;
}
