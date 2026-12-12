// /about/: the story behind Dunder Quest, the promise of teaching only real
// code, and how the site fits together. Facts about Rob stay strictly to what
// AGENTS.md records.

import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED } from "../static/social/games.ts";
import { playground } from "../../content/try/try.ts";
import { CHANNEL, REPO, SITE_PAGE, esc, page, topicList } from "../lib.ts";
import { learnTopics } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts } from "./shorts.ts";

export function buildAbout(prefix: string): string {
  const topics = learnTopics();
  const playgrounds = topics.filter((t) => Boolean(playground(t))).length;
  const levels = RELEASED.reduce((n, k) => n + GAMES[k].levels.length, 0);
  const shorts = allShorts().length;
  const quizzes = allQuizzes().length;
  const body = `
<section class="section page-head about-page">
  <p class="kicker">About</p>
  <h1>Why Dunder Quest exists</h1>
  <p class="lede">Free pixel-art games, live playgrounds, quizzes and one-minute lessons that teach real programming in your browser — with nothing to sign up for.</p>

  <div class="about-stats">
    <p><b>${RELEASED.length}</b> games</p>
    <p><b>${levels}</b> levels</p>
    <p><b>${playgrounds}</b> live playgrounds</p>
    <p><b>${quizzes}</b> quizzes</p>
    <p><b>${shorts}</b> one-minute lessons</p>
  </div>

  <h2>How it started</h2>
  <p>Rob, who makes Dunder Quest, is dyslexic and used to fail his spelling tests until his dad wrote him a spelling game in BASIC. After that, he got 100 on every one. Dunder Quest is built on that same belief: when an idea is wrapped in a game you actually want to play, it sticks.</p>
  <p>It began with one Python platformer, <a href="${prefix}dunder-quest/">Dunder Quest</a> (named after Python's <code>__dunder__</code> double-underscore methods), and grew into ${RELEASED.length} free browser games teaching ${esc(topicList())}, each with a cast, a world and a play style of its own — plus <a href="${prefix}learn/">topic hubs</a> with live playgrounds, <a href="${prefix}quiz/">ten-question quizzes</a> and <a href="${prefix}shorts/">one-minute video lessons</a>.</p>

  <h2>Never teach anything that isn't real</h2>
  <p>Every snippet across the games, playgrounds, quizzes and Shorts is checked automatically against the real thing: Python (and CPython in WebAssembly), Node, <code>rustc</code>, <code>git</code>, SQLite, JavaScript's <code>RegExp</code>, <code>bash</code>, real HTTP <code>fetch</code>, a real Docker daemon and headless Chrome. If a game has to simplify a rule for gameplay, it says so right on screen.</p>
  <p>The <a href="${prefix}blog/checked-against-the-real-thing/">blog post on how the checks work</a> goes into the details.</p>

  <h2>Free, no sign-up, and open source</h2>
  <p>You never have to create an account to play a game, run a playground, take a quiz or show up on the <a href="${prefix}leaderboards/">leaderboards</a>. Optional Google sign-in keeps your saves synced across devices without storing your email or name (details on the <a href="${prefix}privacy/">privacy page</a>). The source code is <a href="${REPO}">MIT-licensed on GitHub</a>; the games' art, music, voices, characters and stories remain all rights reserved (see <a href="${prefix}terms/">terms</a>).</p>

  <div class="cta">
    <a class="btn" href="${prefix}learn/">Explore by topic</a>
    <a class="btn btn-ghost" href="${prefix}teachers/">For teachers &amp; classrooms</a>
    <a class="btn btn-ghost" href="${prefix}blog/">Read the blog</a>
    <a class="btn btn-ghost" href="${CHANNEL}">YouTube channel</a>
  </div>
</section>

<section class="section" aria-labelledby="about-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="about-club-h">Hear when the next game is ready</h2>
      <p class="lede">Club members get the <a href="${prefix}blog/">blog</a> by email: a note when a new game or act is ready to play, and now and then the story of how one got made. Nothing else, free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "about")}</div>
  </div>
</section>`;
  return page("About", body, prefix, {
    description: `The story behind Dunder Quest: ${RELEASED.length} free browser games, live playgrounds, quizzes and one-minute lessons teaching real programming, verified against the real tools.`,
    path: "about/", ...SITE_PAGE, social: true,
    fullTitle: "About Dunder Quest · Games, playgrounds and lessons that teach real code",
  });
}
