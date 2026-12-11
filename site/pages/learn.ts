// The topic pages: /learn/, and /learn/<topic>/ for each topic in
// content/topics.json, gathering everything on the site that teaches it: its
// games, its quiz, its public Shorts and the blog posts that discuss it
// (docs/decisions/content-by-topic.md). Nothing here is written by hand: a new
// game, Short or post shows up on its topic's page by itself.

import { PLAYGROUND_TOPICS, gamePage } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { type Post } from "../../deploy/src/post.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page } from "../lib.ts";
import { postCard, postTopics } from "./blog.ts";
import { allQuizzes, quizCards } from "./quiz.ts";
import { allShorts, shortUrl } from "./shorts.ts";
import { playground } from "../../content/try/try.ts";
import { playgroundSection } from "./try.ts";

export const LEARN_DESC = "Learn Python, JavaScript, Rust, Git, SQL, regular expressions, the Unix shell, HTTP and REST, Docker or CSS layout: each topic's games, quiz, one-minute lessons and blog posts in one place.";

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
    shorts: allShorts().filter((s) => s.topic === key),
    posts: posts.filter((post) => postTopics(post).includes(key)),
  };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** /learn/: every topic, each with what it has. */
export function buildLearnIndex(posts: Post[], prefix: string): string {
  const topics = learnTopics();
  for (const key of topics) {
    const hasPlay = Boolean(playground(key));
    if (hasPlay !== PLAYGROUND_TOPICS.has(key)) {
      throw new Error(`site/static/social/bar.ts: PLAYGROUND_TOPICS is out of step with content/try/ for "${key}"`);
    }
  }
  const items = topics.map((key) => {
    const all = gather(key, posts);
    const accent = GAMES[all.games[0]].accent;
    const has = [all.games.map((g) => esc(GAMES[g].name)).join(", "), all.play ? "live playground" : "", all.quiz.length ? "a quiz" : "",
      all.shorts.length ? count(all.shorts.length, "Short", "Shorts") : "", all.posts.length ? count(all.posts.length, "post", "posts") : ""].filter(Boolean);
    const badge = all.play ? '<i class="learn-try-tag">Try it live</i>' : "";
    return `
    <li style="--accent:${accent}"><a href="${prefix}learn/${key}/"><b>${esc(topicTitle(key))}${badge}</b><span>${has.join(" · ")}</span></a></li>`;
  }).join("");
  const body = `
<section class="section page-head">
  <p class="kicker">Learn</p>
  <h1>Pick what you want to learn</h1>
  <p class="lede">Everything on the site, by what it teaches: the game, the quiz, the one-minute lessons and what we've written about it, and for six topics, a live playground to run real code in your browser. All of it free, and nothing to sign up for.</p>
  <p class="fine">Looking for a specific concept like <code>LEFT JOIN</code>, <code>flex-wrap</code> or <code>git revert</code>? <a href="${prefix}search/">Search the whole site →</a></p>
  <ul class="learn-topics">${items}
  </ul>
</section>

<section class="section" aria-labelledby="learn-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="learn-club-h">Know when the next topic or game lands</h2>
      <p class="lede">A new game, act or post goes out every few weeks. Join the club and we'll email you when it's ready to play, and nothing else.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "learn")}</div>
  </div>
</section>`;
  return page("Learn", body, prefix, {
    description: LEARN_DESC, path: "learn/", active: "learn/", ...SITE_PAGE, social: true,
    fullTitle: "Learn to code by topic: Python, JavaScript, Rust, Git, SQL and more · Dunder Quest",
  });
}

/** /learn/<topic>/: a topic's games, playground, quiz, Shorts and posts. */
export function buildLearnTopic(key: TopicKey, posts: Post[], prefix: string): string {
  const all = gather(key, posts);
  const title = topicTitle(key);
  const accent = GAMES[all.games[0]].accent;
  const gameCard = (game: GameKey) => {
    const def = GAMES[game];
    return `
    <li class="learn-game" style="--accent:${def.accent}">
      <a class="post-art" href="${gamePage(game, prefix)}" tabindex="-1" aria-hidden="true"><img src="${prefix}static/img/og/${def.og}" alt="" width="1200" height="630" loading="lazy"></a>
      <div>
        <h3><a href="${gamePage(game, prefix)}">${esc(def.name)}</a></h3>
        <p>${def.home.hook}</p>
        <div class="cta"><a class="btn" href="${prefix}${def.play.slice(1)}">Play ${esc(def.name)}</a><a class="btn btn-ghost" href="${gamePage(game, prefix)}">${esc(def.home.more)}</a></div>
      </div>
    </li>`;
  };
  const shorts = all.shorts.map((s) => `
    <li style="--accent:${GAMES[s.game].accent}"><a href="${shortUrl(s, prefix)}">
      <img src="${prefix}static/img/shorts/${s.name}.png" alt="" width="480" height="270" loading="lazy">
      <span class="kicker">${esc(GAMES[s.game].name)}</span><b>${esc(s.title)}</b></a></li>`).join("");
  const section = (id: string, kicker: string, heading: string, inner: string) => `
<section class="section" id="learn-${id}" aria-labelledby="learn-${id}-h">
  <p class="kicker">${kicker}</p>
  <h2 id="learn-${id}-h">${heading}</h2>${inner}
</section>`;
  const jumpLinks = [
    `<a href="#learn-games">${all.games.length === 1 ? "The game" : "The games"}</a>`,
    all.play ? `<a href="#try">Live playground</a>` : "",
    all.quiz.length ? `<a href="#learn-quiz">Quiz</a>` : "",
    shorts ? `<a href="#learn-shorts">${count(all.shorts.length, "Short", "Shorts")}</a>` : "",
    key === "python" ? `<a href="${prefix}lessons/">6 stage lessons →</a>` : "",
    all.posts.length ? `<a href="#learn-posts">Blog</a>` : "",
  ].filter(Boolean).join("");
  const otherTopics = learnTopics().filter((other) => other !== key).map((other) => {
    const g = RELEASED.find((id) => GAMES[id].topic === other)!;
    return `<li><a href="${prefix}learn/${other}/" style="--accent:${GAMES[g].accent}">${esc(TOPICS[other].word)}</a></li>`;
  }).join("");
  const pythonLessons = key === "python" ? section("lessons", "Written lessons", "Read all six Python stages", `
  <p class="lede">Every lore scroll, stage puzzle and guardian trial from Dunder Quest is also readable and playable here on the site, from lists and dictionaries to functions and comprehensions.</p>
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
  <p class="kicker"><a href="${prefix}learn/">Learn</a></p>
  <h1>Learn ${esc(TOPICS[key].name)}</h1>
  <p class="lede">Everything on the site that teaches ${esc(TOPICS[key].name)}, free and with nothing to sign up for: ${all.games.length === 1 ? "a game" : `${all.games.length} games`}${all.play ? ", a playground to try it in" : ""}${all.quiz.length ? ", a ten-question quiz" : ""}${all.shorts.length ? `, ${count(all.shorts.length, "one-minute lesson", "one-minute lessons")}` : ""}${all.posts.length ? ` and ${count(all.posts.length, "post", "posts")} from the blog` : ""}.</p>
  <nav class="shorts-jump" aria-label="On this page">${jumpLinks}</nav>
</section>
${section("games", all.games.length === 1 ? "The game" : "The games", "Play it", `
  <ul class="learn-games">${all.games.map(gameCard).join("")}
  </ul>`)}
${all.play ? playgroundSection(all.play, prefix) : ""}
${all.quiz.length ? section("quiz", "The quiz", "How good are you, really?", `
  <ul class="quiz-cards">${quizCards(all.quiz, prefix)}
  </ul>`) : ""}
${shorts ? section("shorts", "Shorts", "One-minute lessons", `
  <ul class="shorts-home">${shorts}
  </ul>
  <div class="cta"><a class="btn btn-small btn-ghost" href="${prefix}shorts/${key}/">All ${all.shorts.length} ${esc(TOPICS[key].word)} Shorts with code →</a></div>`) : ""}
${pythonLessons}
${all.posts.length ? section("posts", "The blog", "What we've written about it", `
  <ul class="posts">${all.posts.map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>`) : ""}
<section class="section" aria-labelledby="learn-more-h">
  <p class="kicker">Keep exploring</p>
  <h2 id="learn-more-h">Other topics</h2>
  <ul class="chips">${otherTopics}</ul>
</section>
<section class="section" aria-labelledby="learn-topic-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="learn-topic-club-h">Know when the next game is ready</h2>
      <p class="lede">Club members get an email when a new game or act is ready to play, and the <a href="${prefix}blog/">blog</a>'s other posts in between. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, `learn-${key}`)}</div>
  </div>
</section>`;
  return page(`Learn ${title}`, body, prefix, {
    description: `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, a free game in your browser, plus a quiz, one-minute lessons and blog posts.`,
    path: `learn/${key}/`, active: "learn/", ...SITE_PAGE, social: true, head: ld,
    image: GAMES[all.games[0]].og, imageAlt: GAMES[all.games[0]].ogAlt,
    fullTitle: `Learn ${title}: a free game, a quiz and one-minute lessons · Dunder Quest`,
    scripts: `<script src="${prefix}static/quiz.js" defer></script>${all.play ? `\n<script src="${prefix}static/try.js" defer></script>` : ""}`,
  });
}
