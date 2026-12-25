// Site-wide instant search: /search/ and static/search-index.json.
// Searches every topic, video, public Short, written lesson, quiz and blog post
// in the browser, with no backend needed. A video plays from its result. The
// games aren't in it (docs/decisions/site-design.md).

import { GAMES } from "../static/social/games.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { LEVEL_LABELS } from "../../content/shorts/levels.ts";
import { playground } from "../../content/try/try.ts";
import { KINDS, type Post } from "../../deploy/src/post.ts";
import { SITE_PAGE, esc, page } from "../lib.ts";
import { learnTopics, topicAccent, topicHas, topicWatch } from "./learn.ts";
import { allTopicLessons, topicLessons } from "../../content/lessons/lessons.ts";
import { allTopicVideos } from "../../content/videos/videos.ts";
import { allQuizzes, quizSlug } from "./quiz.ts";
import { allShorts, shortPicture, shortQueue, shortUrl } from "./shorts.ts";
import { type Queued, clock, courseQueue, thumb } from "./watch.ts";

export type SearchKind = "topic" | "video" | "short" | "quiz" | "lesson" | "blog";

export type SearchEntry = {
  kind: SearchKind;
  title: string;
  url: string;
  sub: string;
  meta: string;
  accent: string;
  terms: string;
  /** A video's picture, what's on its play mark, and what plays it (static/trailer.ts). */
  img?: string; long?: string; pop?: Queued[]; tall?: 1;
};

/** Build the static search index written to static/search-index.json. */
export function buildSearchIndex(posts: Post[]): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const key of learnTopics()) {
    const play = playground(key);
    const lessons = topicLessons(key);
    const accent = topicAccent(key);
    const extras = [topicWatch(key), ...topicHas(key)].filter(Boolean).join(" · ");
    entries.push({
      kind: "topic",
      title: `Learn ${TOPICS[key].name}`,
      url: `/learn/${key}/`,
      sub: extras ? `${TOPICS[key].tagline}. ${extras}.` : `${TOPICS[key].tagline}.`,
      meta: play ? "Topic · Live playground" : "Topic",
      accent,
      terms: [
        key, TOPICS[key].name, TOPICS[key].word, TOPICS[key].tagline, topicTitle(key),
        play ? "playground repl try live sandbox editor" : "",
        ...(lessons ? lessons.lessons.map((l) => `${l.title} ${l.summary}`) : []),
      ].join(" "),
    });
  }

  entries.push({
    kind: "quiz", title: "Daily code review", url: "/daily/",
    sub: "Does this AI’s code work? Find its mistake, if there is one, in three quick questions.",
    meta: "Quiz · 3 questions a day", accent: "#3de092",
    terms: "daily quiz lesson AI code review practice debugging testing Python JavaScript SQL",
  });

  for (const quiz of allQuizzes()) {
    const g = GAMES[quiz.game];
    entries.push({
      kind: "quiz",
      title: quiz.title,
      url: `/quiz/${quizSlug(quiz)}/`,
      sub: `10 questions on ${quiz.topic}, asked by ${quiz.host.name}.`,
      meta: `Quiz · ${TOPICS[quiz.key as TopicKey]?.word ?? quiz.topic}`,
      accent: g.accent,
      terms: `${quiz.key} ${quiz.topic} ${quiz.host.name} quiz test questions`,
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
      terms: `${s.name} ${s.topic} ${TOPICS[s.topic].name} ${s.level} video ${codeText}`,
      img: shortPicture(s, "/"), long: "Short", pop: shortQueue([s], "/"), tall: 1,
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
      img: thumb(v, "/"), long: clock(v.durationIso), pop: courseQueue([v], "/"),
    });
  }

  for (const post of posts) {
    if (post.kind === "news") continue; // a game's announcement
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
    ["video", "Video courses"],
    ["short", "1-min Shorts"],
    ["lesson", "Written lessons"],
    ["topic", "Topics"],
    ["quiz", "Quizzes"],
    ["blog", "Blog"],
  ].map(([value, label], i) =>
    `<label><input type="radio" name="kind" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`).join("");
  const picks = EXAMPLES.map((q) => `<button type="button" class="search-pick" data-q="${esc(q)}">${esc(q)}</button>`).join("");
  const body = `
<section class="section page-head search-page">
  <h1>Looking for somebody in particular?</h1>
  <p class="lede">Search all ${totalEntries} videos, lessons, quizzes and topics. The videos play right here.</p>
  <form class="search-form" id="dq-search-form" role="search">
    <label class="sr" for="dq-search-q">Search Dunder Quest</label>
    <input id="dq-search-q" name="q" type="search" placeholder="Try LEFT JOIN, flex-wrap, git revert, lifetimes, OAuth…" autocomplete="off" autofocus>
    <button type="submit" class="btn btn-small">Search</button>
  </form>
  <div class="search-picks" aria-label="Example searches"><span>Try:</span>${picks}</div>
  <form class="post-filter search-filter" id="dq-search-filter" aria-label="Filter by kind">${filters}</form>
  <p class="search-status fine" id="dq-search-status" role="status"></p>
  <ul class="search-results" id="dq-search-results" data-yt-list></ul>
  <div class="search-more" id="dq-search-more" hidden>
    <button type="button" class="btn btn-small btn-ghost" id="dq-search-more-btn">Show more results</button>
  </div>
  <noscript>
    <p class="lede">Search needs JavaScript. You can still browse every corner of the site directly:</p>
    <ul class="chips">
      <li><a href="${prefix}learn/">Learn by topic</a></li>
      <li><a href="${prefix}videos/">Videos</a></li>
      <li><a href="${prefix}shorts/">One-minute Shorts</a></li>
      <li><a href="${prefix}quiz/">Quizzes</a></li>
      <li><a href="${prefix}blog/">Blog</a></li>
    </ul>
  </noscript>
</section>`;
  return page("Search", body, prefix, {
    description: "Search across every Dunder Quest video course, one-minute Short, written lesson, live playground, quiz and topic.",
    path: "search/", active: "search/", ...SITE_PAGE, social: true,
    fullTitle: "Search · Dunder Quest",
    scripts: `<script src="${prefix}static/search.js" defer></script>\n<script src="${prefix}static/trailer.js" defer></script>`,
  });
}
