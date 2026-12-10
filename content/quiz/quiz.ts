// The quizzes at /quiz/: ten questions on each topic, asked by one of the
// characters of a game that teaches it, with a score to share. One file per
// topic, content/quiz/<topic>.json, keyed like content/topics.json (the key is
// the quiz's address, /quiz/<topic>/). site/build.ts draws the pages
// and the share cards from them, and content/quiz/verify.ts holds every answer
// to the real tool (python3, node, rustc, git, SQLite, bash, a real HTTP
// server and fetch, Docker, Chrome), so no quiz ever marks a wrong answer
// right. Read verify.ts's header before writing a question.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { GAMES, RELEASED, type GameKey } from "../../site/static/social/games.ts";
import { TOPICS, type TopicKey, isTopic } from "../topics.ts";

export const QUIZ_DIR = dirname(Bun.fileURLToPath(import.meta.url));

/** How verify.ts runs a question, one per quiz. */
export const TOOLS = ["python", "node", "rust", "git", "sqlite", "bash", "http", "docker", "chrome"] as const;
export type Tool = (typeof TOOLS)[number];

/** How many questions every quiz has, so every score is out of the same number. */
export const QUESTIONS = 10;

export type Question = {
  /** The question, e.g. "What does this print?". */
  ask: string;
  /** The code shown with it, if any; verify.ts runs exactly this. */
  code?: string;
  /** The language the code is in, for the label over it (defaults to the quiz's). */
  lang?: string;
  /** Three or four answers, in the order shown. */
  choices: string[];
  /** Which choice is right, from 0. */
  answer: number;
  /** Why, in a sentence or three, in the host's voice. Shown after answering. */
  why: string;
  /** How verify.ts proves the answer (see its header). */
  run: {
    /** Run before the code and not shown (tables, files, a repo, a server). */
    setup?: string;
    /** For Chrome: the HTML the CSS in `code` is laid out on. */
    html?: string;
    /** For Chrome: a JavaScript expression, evaluated after layout, whose text is the output. */
    probe?: string;
    /** What the run must print, if not the right choice word for word. */
    out?: string;
  };
};

export type Rank = { min: number; title: string; line: string };

export type Quiz = {
  /** Its topic, from its file's name (content/quiz/<topic>.json): its address, /quiz/<topic>/. */
  key: TopicKey;
  /** The game whose cast asks it, which must teach its topic. */
  game: GameKey;
  /** "The Rust quiz". */
  title: string;
  /** What the quiz is about, for the language label and the page's description. */
  topic: string;
  tool: Tool;
  /** The label over the code ("Python", "SQL", "bash"). */
  lang: string;
  /** The character who asks, and their portrait under site/static/img/. */
  host: { name: string; img: string };
  /** The host's welcome, a sentence or two. */
  blurb: string;
  /** Run before every question's own setup (the tables every SQL question asks about). */
  setup?: string;
  /** From the lowest score up: the first is min 0, the last is min 10. */
  ranks: Rank[];
  questions: Question[];
};

/** Every quiz, in the order their hosts' games came out. */
export function loadQuizzes(): Quiz[] {
  const files = readdirSync(QUIZ_DIR).filter((f) => f.endsWith(".json"));
  const quizzes = files.map((f) => checkQuiz({ ...JSON.parse(readFileSync(join(QUIZ_DIR, f), "utf8")), key: f.replace(/\.json$/, "") }, f));
  return quizzes.sort((a, b) => RELEASED.indexOf(a.game) - RELEASED.indexOf(b.game));
}

/** The rank a score earns. */
export function rankFor(quiz: Quiz, score: number): Rank {
  return [...quiz.ranks].reverse().find((r) => score >= r.min)!;
}

/** Fails on a quiz the site can't show fairly: the wrong number of questions, an answer out of range, a repeated choice. */
export function checkQuiz(quiz: Quiz, file: string): Quiz {
  const where = `content/quiz/${file}`;
  const fail = (why: string) => { throw new Error(`${where}: ${why}`); };
  if (!(quiz.game in GAMES)) fail(`"game" ${quiz.game} isn't in games.ts`);
  if (!isTopic(quiz.key)) fail(`should be named for a topic in content/topics.json, like sql.json`);
  if (GAMES[quiz.game].topic !== quiz.key) fail(`is asked by ${quiz.game}'s cast, but that game teaches ${GAMES[quiz.game].topic}`);
  if (!TOOLS.includes(quiz.tool)) fail(`"tool" should be one of ${TOOLS.join(", ")}`);
  for (const key of ["title", "topic", "lang", "blurb"] as const) if (!quiz[key]) fail(`needs a "${key}"`);
  if (!quiz.host?.name || !quiz.host?.img) fail(`needs a "host" with a name and an img`);
  if (!existsSync(join(QUIZ_DIR, "..", "..", "site", "static", "img", quiz.host.img))) {
    fail(`the host's picture static/img/${quiz.host.img} isn't there`);
  }
  if (quiz.questions.length !== QUESTIONS) fail(`has ${quiz.questions.length} questions, not ${QUESTIONS}`);
  const mins = quiz.ranks.map((r) => r.min);
  if (mins[0] !== 0 || mins[mins.length - 1] !== QUESTIONS || mins.some((m, i) => i && m <= mins[i - 1])) {
    fail(`"ranks" should rise from min 0 to min ${QUESTIONS}`);
  }
  for (const r of quiz.ranks) if (!r.title || !r.line) fail(`every rank needs a "title" and a "line"`);
  quiz.questions.forEach((q, i) => {
    const at = `question ${i + 1}`;
    if (!q.ask || !q.why) fail(`${at} needs an "ask" and a "why"`);
    if (q.choices.length < 3 || q.choices.length > 4) fail(`${at} should have three or four choices`);
    if (new Set(q.choices).size !== q.choices.length) fail(`${at} has the same choice twice`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) fail(`${at}'s "answer" isn't one of its choices`);
    if (!q.run) fail(`${at} needs a "run", how verify.ts proves it`);
    if (quiz.tool === "chrome" && !q.run.probe) fail(`${at} needs a "probe" for Chrome`);
  });
  // The right answer shouldn't always sit in the same place.
  const spots = new Set(quiz.questions.map((q) => q.answer));
  if (spots.size < 3) fail(`the right answers are all in ${spots.size} places: move some`);
  return quiz;
}

/** A quiz's subject in a word, for /quiz/'s card and the home page's chips (the topic's `word`). */
export const quizWord = (quiz: Quiz) => TOPICS[quiz.key].word;
