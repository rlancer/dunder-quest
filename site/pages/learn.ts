// The topic pages: /learn/, and /learn/<topic>/ for each topic in
// content/topics.json, gathering everything on the site that teaches it: its
// games, its quiz, its public Shorts and the blog posts that discuss it
// (docs/decisions/content-by-topic.md). Nothing here is written by hand: a new
// game, Short or post shows up on its topic's page by itself.

import { gamePage } from "../static/social/bar.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { type Post } from "../../deploy/src/post.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, esc, page } from "../lib.ts";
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
  const items = learnTopics().map((key) => {
    const all = gather(key, posts);
    const accent = GAMES[all.games[0]].accent;
    const has = [all.games.map((g) => esc(GAMES[g].name)).join(", "), all.play ? "a playground" : "", all.quiz.length ? "a quiz" : "",
      all.shorts.length ? count(all.shorts.length, "Short", "Shorts") : "", all.posts.length ? count(all.posts.length, "post", "posts") : ""].filter(Boolean);
    return `
    <li style="--accent:${accent}"><a href="${prefix}learn/${key}/"><b>${esc(topicTitle(key))}</b><span>${has.join(" · ")}</span></a></li>`;
  }).join("");
  const body = `
<section class="section page-head">
  <p class="kicker">Learn</p>
  <h1>Pick what you want to learn</h1>
  <p class="lede">Everything on the site, by what it teaches: the game, the quiz, the one-minute lessons and what we've written about it, and for some, a playground to try it in. All of it free, and nothing to sign up for.</p>
  <ul class="learn-topics">${items}
  </ul>
</section>`;
  return page("Learn", body, prefix, {
    description: LEARN_DESC, path: "learn/", ...SITE_PAGE,
    fullTitle: "Learn to code by topic: Python, JavaScript, Rust, Git, SQL and more · Dunder Quest",
  });
}

/** /learn/<topic>/: a topic's games, quiz, Shorts and posts. */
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
<section class="section" aria-labelledby="learn-${id}-h">
  <p class="kicker">${kicker}</p>
  <h2 id="learn-${id}-h">${heading}</h2>${inner}
</section>`;
  const body = `
<section class="section page-head learn" style="--accent:${accent}">
  <p class="kicker"><a href="${prefix}learn/">Learn</a></p>
  <h1>Learn ${esc(TOPICS[key].name)}</h1>
  <p class="lede">Everything on the site that teaches ${esc(TOPICS[key].name)}, free and with nothing to sign up for: ${all.games.length === 1 ? "a game" : `${all.games.length} games`}${all.play ? ", a playground to try it in" : ""}${all.quiz.length ? ", a ten-question quiz" : ""}${all.shorts.length ? `, ${count(all.shorts.length, "one-minute lesson", "one-minute lessons")}` : ""}${all.posts.length ? ` and ${count(all.posts.length, "post", "posts")} from the blog` : ""}.</p>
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
  </ul>`) : ""}
${all.posts.length ? section("posts", "The blog", "What we've written about it", `
  <ul class="posts">${all.posts.map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>`) : ""}`;
  return page(`Learn ${title}`, body, prefix, {
    description: `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, a free game in your browser, plus a quiz, one-minute lessons and blog posts.`,
    path: `learn/${key}/`, ...SITE_PAGE, image: GAMES[all.games[0]].og, imageAlt: GAMES[all.games[0]].ogAlt,
    fullTitle: `Learn ${title}: a free game, a quiz and one-minute lessons · Dunder Quest`,
    scripts: `<script src="${prefix}static/quiz.js" defer></script>${all.play ? `\n<script src="${prefix}static/try.js" defer></script>` : ""}`,
  });
}
