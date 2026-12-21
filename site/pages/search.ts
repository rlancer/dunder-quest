// Site-wide instant search: /search/ and static/search-index.json.
// Searches every topic, game (including all level lessons), quiz, public Short,
// Python stage lesson and blog post in the browser, with no backend needed.

import { gamePage } from "../static/social/bar.ts";
import { GAMES, RELEASED } from "../static/social/games.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { LEVEL_LABELS } from "../../content/shorts/levels.ts";
import { playground } from "../../content/try/try.ts";
import { KINDS, type Post } from "../../deploy/src/post.ts";
import { SITE_PAGE, esc, page, topic } from "../lib.ts";
import { STAGES } from "./dunder-quest/page.ts";
import { learnTopics, topicAccent } from "./learn.ts";
import { allTopicLessons, topicLessons } from "../../content/lessons/lessons.ts";
import { allTopicVideos } from "../../content/videos/videos.ts";
import { allQuizzes, quizSlug } from "./quiz.ts";
import { allShorts, shortUrl } from "./shorts.ts";

export type SearchKind = "topic" | "game" | "video" | "short" | "quiz" | "lesson" | "blog";

export type SearchEntry = {
  kind: SearchKind;
  title: string;
  url: string;
  sub: string;
  meta: string;
  accent: string;
  terms: string;
};

/** Build the static search index written to static/search-index.json. */
export function buildSearchIndex(posts: Post[], bank: Record<string, { topic: string; scrolls: { title: string }[] }>): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const quizzes = allQuizzes();

  for (const key of learnTopics()) {
    const games = RELEASED.filter((g) => GAMES[g].topic === key);
    const play = playground(key);
    const lessons = topicLessons(key);
    const hasQuiz = quizzes.some((q) => q.key === key);
    const accent = topicAccent(key);
    const extras = [
      games.map((g) => GAMES[g].name).join(", "),
      lessons ? `${lessons.lessons.length} lessons` : "",
      play ? "live playground" : "",
      hasQuiz ? "quiz" : "",
    ].filter(Boolean).join(" · ");
    entries.push({
      kind: "topic",
      title: `Learn ${TOPICS[key].name}`,
      url: `/learn/${key}/`,
      sub: extras ? `Topic hub: ${extras}.` : `Topic hub: ${TOPICS[key].tagline}.`,
      meta: play ? "Topic · Live playground" : "Topic",
      accent,
      terms: [
        key, TOPICS[key].name, TOPICS[key].word, TOPICS[key].tagline, topicTitle(key),
        play ? "playground repl try live sandbox editor" : "",
        ...(lessons ? lessons.lessons.map((l) => `${l.title} ${l.summary}`) : []),
        ...games.map((g) => `${GAMES[g].name} ${GAMES[g].levels.map((l) => l.lesson).join(" ")}`),
      ].join(" "),
    });
  }

  for (const key of [...RELEASED].reverse()) {
    const g = GAMES[key];
    const levelText = g.levels.map((l) => `${l.name} ${l.lesson}`).join(" ");
    entries.push({
      kind: "game",
      title: g.name,
      url: gamePage(key, "/"),
      sub: g.home.hook,
      meta: `Game · ${g.lang} · ${g.levels.length} ${g.unit[1]}`,
      accent: g.accent,
      terms: `${key} ${g.lang} ${g.topic} ${topic(key)} ${g.kind} ${levelText}`,
    });
  }

  entries.push({
    kind: "quiz", title: "Daily code review", url: "/daily/",
    sub: "Would you merge this AI’s code? Find the failing test, pick the version to merge and predict what it returns.",
    meta: "Quiz · 3 questions a day", accent: "#3de092",
    terms: "daily quiz lesson AI code review practice debugging testing Python JavaScript SQL",
  });

  for (const quiz of allQuizzes()) {
    const g = GAMES[quiz.game];
    entries.push({
      kind: "quiz",
      title: quiz.title,
      url: `/quiz/${quizSlug(quiz)}/`,
      sub: `10 questions on ${quiz.topic}, asked by ${quiz.host.name} from ${g.name}.`,
      meta: `Quiz · ${TOPICS[quiz.key as TopicKey]?.word ?? quiz.topic}`,
      accent: g.accent,
      terms: `${quiz.key} ${quiz.topic} ${g.name} ${quiz.host.name} quiz test questions`,
    });
  }

  for (const s of allShorts()) {
    const g = s.game ? GAMES[s.game] : null;
    const codeText = s.code.map((b) => `${b.label} ${b.code.join(" ")}`).join(" ");
    entries.push({
      kind: "short",
      title: s.title,
      url: shortUrl(s, "/"),
      sub: s.lesson,
      meta: `1-min Short · ${TOPICS[s.topic].word} · ${LEVEL_LABELS[s.level]}`,
      accent: g ? g.accent : topicAccent(s.topic),
      terms: `${s.name} ${s.topic} ${TOPICS[s.topic].name} ${s.level} ${g ? g.name : (s.series ?? "")} ${codeText}`,
    });
  }

  for (const stage of STAGES) {
    const lesson = bank[String(stage.id)];
    const scrolls = lesson?.scrolls.map((s) => s.title).join(", ") ?? "";
    entries.push({
      kind: "lesson",
      title: `${lesson?.topic ?? stage.name} (${stage.name})`,
      url: `/lessons/${stage.slug}/`,
      sub: `Dunder Quest stage ${stage.id}: ${scrolls}.`,
      meta: "Python lesson",
      accent: GAMES["dunder-quest"].accent,
      terms: `python dunder quest stage ${stage.id} ${stage.name} ${stage.puzzle_title} ${lesson?.topic ?? ""} ${scrolls}`,
    });
  }

  for (const [key, lessonBank] of allTopicLessons()) {
    const accent = topicAccent(key);
    const word = TOPICS[key].word;
    lessonBank.lessons.forEach((lesson, i) => {
      const cardText = lesson.cards.map((c) => `${c.kicker} ${c.title} ${c.insight}`).join(" ");
      entries.push({
        kind: "lesson",
        title: `${lesson.title} (${word} Lesson ${i + 1})`,
        url: `/learn/${key}/${lesson.slug}/`,
        sub: lesson.summary,
        meta: `${word} lesson · ${LEVEL_LABELS[lesson.level]}`,
        accent,
        terms: `${key} ${TOPICS[key].name} ${word} ${lesson.slug} ${lesson.level} ${lesson.title} ${lesson.summary} ${cardText}`,
      });
    });
  }

  for (const v of allTopicVideos()) {
    if (!v.youtube.video || !v.youtube.published) continue;
    const accent = topicAccent(v.topic);
    const word = TOPICS[v.topic].word;
    const chapters = v.chapters.map((c) => c.title).join(" ");
    entries.push({
      kind: "video",
      title: v.title,
      url: `/learn/${v.topic}/#${v.slug}`,
      sub: v.summary,
      meta: `Video lesson · ${word} · ${v.duration}`,
      accent,
      terms: `${v.slug} ${v.topic} ${TOPICS[v.topic].name} ${word} ${v.series} video youtube ${v.summary} ${chapters}`,
    });
  }

  for (const post of posts) {
    const g = post.game ? GAMES[post.game as keyof typeof GAMES] : null;
    entries.push({
      kind: "blog",
      title: post.title,
      url: `/blog/${post.slug}/`,
      sub: post.summary,
      meta: `Blog · ${KINDS[post.kind]}`,
      accent: g?.accent ?? "#f2b544",
      terms: `${post.slug} ${post.kind} ${post.game ?? ""} ${(post.topics ?? []).join(" ")}`,
    });
  }

  return entries;
}

const EXAMPLES = ["LEFT JOIN", "center a div", "git revert", "borrow checker", "Dockerfile", "MCP", "OAuth", "pricing"];

export function buildSearch(totalEntries: number, prefix: string): string {
  const filters = [
    ["all", "Everything"],
    ["topic", "Topics"],
    ["game", "Games"],
    ["video", "Video courses"],
    ["lesson", "Written lessons"],
    ["short", "1-min Shorts"],
    ["quiz", "Quizzes"],
    ["blog", "Blog"],
  ].map(([value, label], i) =>
    `<label><input type="radio" name="kind" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`).join("");
  const picks = EXAMPLES.map((q) => `<button type="button" class="search-pick" data-q="${esc(q)}">${esc(q)}</button>`).join("");
  const body = `
<section class="section page-head search-page">
  <p class="kicker">Search</p>
  <h1>Find a topic, lesson or game</h1>
  <p class="lede">Search across all ${totalEntries} topics, games, video courses, written lessons, one-minute Shorts, quizzes and blog posts. Everything runs right in your browser.</p>
  <form class="search-form" id="dq-search-form" role="search">
    <label class="sr" for="dq-search-q">Search Dunder Quest</label>
    <input id="dq-search-q" name="q" type="search" placeholder="Try LEFT JOIN, flex-wrap, git revert, lifetimes, OAuth…" autocomplete="off" autofocus>
    <button type="submit" class="btn btn-small">Search</button>
  </form>
  <div class="search-picks" aria-label="Example searches"><span>Try:</span>${picks}</div>
  <form class="post-filter search-filter" id="dq-search-filter" aria-label="Filter by kind">${filters}</form>
  <p class="search-status fine" id="dq-search-status" role="status"></p>
  <ul class="search-results" id="dq-search-results"></ul>
  <div class="search-more" id="dq-search-more" hidden>
    <button type="button" class="btn btn-small btn-ghost" id="dq-search-more-btn">Show more results</button>
  </div>
  <noscript>
    <p class="lede">Search needs JavaScript. You can still browse every corner of the site directly:</p>
    <ul class="chips">
      <li><a href="${prefix}learn/">Learn by topic</a></li>
      <li><a href="${prefix}#games">All games</a></li>
      <li><a href="${prefix}shorts/">One-minute Shorts</a></li>
      <li><a href="${prefix}quiz/">Quizzes</a></li>
      <li><a href="${prefix}blog/">Blog</a></li>
    </ul>
  </noscript>
</section>`;
  return page("Search", body, prefix, {
    description: "Search across every Dunder Quest topic, game, video course, written lesson, live playground, quiz, one-minute Short and blog post.",
    path: "search/", active: "search/", ...SITE_PAGE, social: true,
    fullTitle: "Search · Dunder Quest",
    scripts: `<script src="${prefix}static/search.js" defer></script>`,
  });
}
