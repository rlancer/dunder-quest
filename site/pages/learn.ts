// The topic pages: /learn/, and /learn/<topic>/ for each topic in
// content/topics.json, gathering everything on the site that teaches it: its
// games, its live playground, its quiz, its public Shorts and the blog posts
// that discuss it (docs/decisions/content-by-topic.md). Nothing here is
// written by hand: a new game, Short or post shows up by itself.

import { PLAYGROUND_TOPICS, gamePage, topicIcon } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { type Post } from "../../deploy/src/post.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page } from "../lib.ts";
import { postCard, postTopics } from "./blog.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts, shortCard, shortLevelFilter, sortShortsByLevel } from "./shorts.ts";
import { playground } from "../../content/try/try.ts";
import { playgroundSection } from "./try.ts";

export const LEARN_DESC = "Learn Python, JavaScript, Rust, Git, SQL, regular expressions, the Unix shell, HTTP and REST, Docker or CSS layout: each topic's game, live playground, quiz and one-minute lessons in one place.";

/** The topics with a game, in the order their first game came out. */
export function learnTopics(): TopicKey[] {
  return (Object.keys(TOPICS) as TopicKey[]).filter((key) => RELEASED.some((game) => GAMES[game].topic === key))
    .sort((a, b) => RELEASED.findIndex((g) => GAMES[g].topic === a) - RELEASED.findIndex((g) => GAMES[g].topic === b));
}

/** Everything that teaches a topic. */
function gather(key: TopicKey, posts: Post[]) {
  const games = RELEASED.filter((game) => GAMES[game].topic === key);
  return {
    games,
    quiz: allQuizzes().filter((quiz) => quiz.key === key),
    play: playground(key),
    shorts: sortShortsByLevel(allShorts().filter((s) => s.topic === key)),
    posts: posts.filter((post) => postTopics(post).includes(key)),
  };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The 10-topic picker cards shared by `/` and `/learn/`. */
export function topicGridHtml(prefix: string): string {
  return learnTopics().map((key) => {
    const game = RELEASED.find((g) => GAMES[g].topic === key)!;
    const def = GAMES[game];
    const hasPlay = Boolean(playground(key));
    return `
    <li class="topic-card" style="--accent:${def.accent}">
      <a href="${prefix}learn/${key}/">
        <span class="topic-card-top">
          <img src="${topicIcon(key, prefix)}" alt="" width="36" height="36">
          ${hasPlay ? '<span class="topic-pill">Live editor</span>' : ""}
          <span class="dq-card-prog" data-dq-card="${game}" hidden></span>
        </span>
        <b>${esc(TOPICS[key].word)}</b>
        <span class="topic-tag">${esc(TOPICS[key].tagline)}</span>
        <span class="topic-go" aria-hidden="true">Start learning →</span>
      </a>
    </li>`;
  }).join("");
}

/** /learn/: every topic, matching the home page's opening picker. */
export function buildLearnIndex(_posts: Post[], prefix: string): string {
  const topics = learnTopics();
  for (const key of topics) {
    const hasPlay = Boolean(playground(key));
    if (hasPlay !== PLAYGROUND_TOPICS.has(key)) {
      throw new Error(`site/static/social/bar.ts: PLAYGROUND_TOPICS is out of step with content/try/ for "${key}"`);
    }
  }
  const body = `
<section class="section page-head">
  <p class="kicker">Topics</p>
  <h1>What do you want to learn?</h1>
  <p class="lede">Pick a subject to start with a free pixel-art game, a 3-minute quiz, one-minute lessons — and for six topics, a live code playground right in your browser.</p>
  <ul class="topic-grid">${topicGridHtml(prefix)}
  </ul>
  <p class="fine learn-search-hint">Looking for a specific concept like <code>LEFT JOIN</code>, <code>flex-wrap</code> or <code>git revert</code>? <a href="${prefix}search/">Search the whole site →</a></p>
</section>

<section class="section" aria-labelledby="learn-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="learn-club-h">Know when a new topic or game drops</h2>
      <p class="lede">Occasional updates from the blog when something new is ready to play. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "learn")}</div>
  </div>
</section>`;
  return page("Topics", body, prefix, {
    description: LEARN_DESC, path: "learn/", active: "learn/", ...SITE_PAGE, social: true,
    fullTitle: "Learn to code by topic: Python, JavaScript, Rust, Git, SQL and more · Dunder Quest",
  });
}

/** /learn/<topic>/: guided paths into a topic's game, playground, quiz, Shorts and posts. */
export function buildLearnTopic(key: TopicKey, posts: Post[], prefix: string): string {
  const all = gather(key, posts);
  const title = topicTitle(key);
  const lead = GAMES[all.games[0]];
  const accent = lead.accent;
  const word = TOPICS[key].word;

  const paths = [
    `<li class="learn-path learn-path-main">
      <span class="learn-path-kick">Start from scratch</span>
      <b>Play ${esc(lead.name)}</b>
      <p>${lead.levels.length} ${esc(lead.unit[1])} · Learn ${esc(TOPICS[key].name)} step by step in your browser.</p>
      <div class="learn-path-act">
        <a class="btn btn-small" href="${prefix}${lead.play.slice(1)}">Play now</a>
        <a class="learn-path-link" href="${gamePage(all.games[0], prefix)}">About the game →</a>
      </div>
    </li>`,
    all.play ? `<li class="learn-path">
      <span class="learn-path-kick">Experiment with code</span>
      <b>Live ${esc(word)} playground</b>
      <p>Run real ${esc(word)} right on this page with zero setup.</p>
      <div class="learn-path-act"><a class="learn-path-link" href="#try">Jump to playground ↓</a></div>
    </li>` : "",
    all.quiz.length ? `<li class="learn-path">
      <span class="learn-path-kick">Test what you know</span>
      <b>Take the 3-minute quiz</b>
      <p>10 real-tool-verified questions with instant explanations.</p>
      <div class="learn-path-act"><a class="learn-path-link" href="${prefix}quiz/${key}/">Start quiz →</a></div>
    </li>` : "",
    all.shorts.length ? `<li class="learn-path">
      <span class="learn-path-kick">Only have a minute?</span>
      <b>${count(all.shorts.length, "one-minute lesson", "one-minute lessons")}</b>
      <p>Beginner to advanced: the trap first, then the fix, with copyable code.</p>
      <div class="learn-path-act"><a class="learn-path-link" href="#learn-shorts">Browse lessons ↓</a></div>
    </li>` : "",
  ].filter(Boolean).join("");

  const gameCard = (game: GameKey) => {
    const def = GAMES[game];
    const topics = def.levels.map((l) => `<li>${esc(l.lesson)}</li>`).join("");
    return `
    <li class="learn-game" style="--accent:${def.accent}">
      <a class="post-art" href="${gamePage(game, prefix)}" tabindex="-1" aria-hidden="true"><img src="${prefix}static/img/og/${def.og}" alt="" width="1200" height="630" loading="lazy"></a>
      <div>
        <h3><a href="${gamePage(game, prefix)}">${esc(def.name)}</a></h3>
        <p>${def.home.hook}</p>
        <ol class="learn-curriculum">${topics}</ol>
        <div class="cta"><a class="btn" href="${prefix}${def.play.slice(1)}">Play ${esc(def.name)}</a><a class="btn btn-ghost" href="${gamePage(game, prefix)}">${esc(def.home.more)}</a></div>
      </div>
    </li>`;
  };
  const shorts = all.shorts.map((s) => shortCard(s, prefix)).join("");
  const section = (id: string, kicker: string, heading: string, inner: string) => `
<section class="section" id="learn-${id}" aria-labelledby="learn-${id}-h">
  <p class="kicker">${kicker}</p>
  <h2 id="learn-${id}-h">${heading}</h2>${inner}
</section>`;
  const otherTopics = learnTopics().filter((other) => other !== key).map((other) => {
    const g = RELEASED.find((id) => GAMES[id].topic === other)!;
    return `<li><a href="${prefix}learn/${other}/" style="--accent:${GAMES[g].accent}">${esc(TOPICS[other].word)}</a></li>`;
  }).join("");
  const pythonLessons = key === "python" ? section("lessons", "Written lessons", "Read all six Python stages", `
  <p class="lede">Every lore scroll, stage puzzle and guardian trial from Dunder Quest is also readable on the site, from lists and dictionaries to functions and comprehensions.</p>
  <div class="cta"><a class="btn btn-small" href="${prefix}lessons/">Read the six Python lessons</a><a class="btn btn-small btn-ghost" href="${prefix}guide/">How to play Dunder Quest</a></div>`) : "";
  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `Learn ${TOPICS[key].name}`,
    url: `${SITE_URL}learn/${key}/`,
    description: `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, free in your browser.`,
    isAccessibleForFree: true,
    inLanguage: "en",
    educationalUse: "practice",
    provider: { "@type": "Organization", name: "Dunder Quest", url: SITE_URL },
  }).replace(/</g, "\\u003c")}</script>`;
  const body = `
<section class="section page-head learn" style="--accent:${accent}">
  <p class="kicker"><a href="${prefix}">← All topics</a></p>
  <h1 class="learn-head"><img src="${topicIcon(key, prefix)}" alt="" width="44" height="44">Learn ${esc(TOPICS[key].name)}</h1>
  <p class="lede">${esc(TOPICS[key].tagline)} — free in your browser, no sign-up.</p>
  <ul class="learn-paths">${paths}</ul>
</section>
${all.play ? playgroundSection(all.play, prefix) : ""}
${section("games", all.games.length === 1 ? "The game" : "The games", "What you'll build and learn", `
  <ul class="learn-games">${all.games.map(gameCard).join("")}
  </ul>`)}
${shorts ? section("shorts", "Shorts", "One-minute lessons", `
  <p class="lede">Ordered from fundamentals to deep cuts. Pick a skill level or jump straight into any lesson.</p>
  <div class="shorts-filter-wrap">
    ${shortLevelFilter(all.shorts)}
    <ul class="shorts-home">${shorts}
    </ul>
  </div>
  <div class="cta"><a class="btn btn-small btn-ghost" href="${prefix}shorts/${key}/">All ${all.shorts.length} ${esc(word)} Shorts with code →</a></div>`) : ""}
${pythonLessons}
${all.posts.length ? section("posts", "From the blog", "Behind the scenes", `
  <ul class="posts">${all.posts.map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>`) : ""}
<section class="section" aria-labelledby="learn-more-h">
  <p class="kicker">Keep exploring</p>
  <h2 id="learn-more-h">Pick another topic</h2>
  <ul class="chips">${otherTopics}</ul>
</section>
<section class="section" aria-labelledby="learn-topic-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="learn-topic-club-h">Know when a new topic or game drops</h2>
      <p class="lede">Occasional updates from the blog when something new is ready to play. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, `learn-${key}`)}</div>
  </div>
</section>`;
  return page(`Learn ${title}`, body, prefix, {
    description: `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, a free game in your browser, plus a quiz and one-minute lessons.`,
    path: `learn/${key}/`, active: "learn/", ...SITE_PAGE, social: true, head: ld,
    image: lead.og, imageAlt: lead.ogAlt,
    fullTitle: `Learn ${title}: a free game, quiz and one-minute lessons · Dunder Quest`,
    scripts: all.play ? `<script src="${prefix}static/try.js" defer></script>` : "",
  });
}
