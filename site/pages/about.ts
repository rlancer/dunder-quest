// /about/: the story behind Dunder Quest, the promise of teaching only real
// code, and how the site fits together. Nothing about the person who makes it
// (AGENTS.md).

import { clubJoinHtml } from "../static/social/club_button.ts";
import { TOPICS } from "../../content/topics.ts";
import { allTopicLessons } from "../../content/lessons/lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { CHANNEL, REPO, SITE_PAGE, esc, page } from "../lib.ts";
import { learnTopics } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts } from "./shorts.ts";

export function buildAbout(prefix: string): string {
  const topics = learnTopics();
  const names = topics.map((key) => TOPICS[key].name);
  const playgrounds = topics.filter((t) => Boolean(playground(t))).length;
  const episodes = topics.reduce((n, key) => n + topicVideos(key).length, 0);
  const lessons = [...allTopicLessons().values()].reduce((n, bank) => n + bank.lessons.length, 0);
  const shorts = allShorts().length;
  const quizzes = allQuizzes().length;
  const body = `
<section class="section page-head about-page">
  <h1>Why Dunder Quest exists</h1>
  <p class="lede">Free videos, written lessons, live playgrounds and quizzes that teach real programming in your browser, with nothing to sign up for.</p>

  <div class="about-stats">
    <p><b>${episodes}</b> course videos</p>
    <p><b>${shorts}</b> one-minute Shorts</p>
    <p><b>${lessons}</b> written lessons</p>
    <p><b>${quizzes}</b> quizzes</p>
    <p><b>${playgrounds}</b> live playgrounds</p>
  </div>

  <h2>How it started</h2>
  <p>Dunder Quest is built on one belief: an idea sticks when somebody funny is having a terrible time with it.</p>
  <p>It began as a pixel-art game about Python, named after Python's <code>__dunder__</code> double-underscore methods. The cast it picked up along the way now make videos: <a href="${prefix}videos/">short courses and one-minute lessons</a>, with written lessons, playgrounds and <a href="${prefix}quiz/">quizzes</a> beside them, on ${esc(names.slice(0, -1).join(", "))} and ${esc(names.at(-1)!)}.</p>

  <h2>Never teach anything that isn't real</h2>
  <p>Every snippet we teach is checked automatically against the real thing: Python (and CPython in WebAssembly), Node, <code>rustc</code>, <code>git</code>, SQLite, JavaScript's <code>RegExp</code>, <code>bash</code>, real HTTP <code>fetch</code>, a real Docker daemon and headless Chrome.</p>
  <p>The <a href="${prefix}blog/checked-against-the-real-thing/">blog post on how the checks work</a> goes into the details.</p>

  <h2>Free, no sign-up, and open source</h2>
  <p>You never have to create an account to watch a video, read a lesson, run a playground or take a quiz (details on the <a href="${prefix}privacy/">privacy page</a>). The source code is <a href="${REPO}">MIT-licensed on GitHub</a>; the art, music, voices, characters and stories remain all rights reserved (see <a href="${prefix}terms/">terms</a>).</p>

  <div class="cta">
    <a class="btn btn-play" href="${prefix}videos/">Watch the videos</a>
    <a class="btn btn-ghost" href="${prefix}learn/">Pick a topic</a>
    <a class="btn btn-ghost" href="${prefix}teachers/">For teachers &amp; classrooms</a>
    <a class="btn btn-ghost" href="${CHANNEL}">YouTube channel</a>
  </div>
</section>

<section class="section" aria-labelledby="about-club-h">
  <div class="club-end">
    <div>
      <h2 id="about-club-h">Hear when there’s something new</h2>
      <p class="lede">Club members get the <a href="${prefix}blog/">blog</a> by email: a note when there's something new to watch or try, and now and then the story of how it got made. Nothing else, free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "about")}</div>
  </div>
</section>`;
  return page("About", body, prefix, {
    description: "The story behind Dunder Quest: free videos, written lessons, live playgrounds and quizzes teaching real programming, checked against the real tools.",
    path: "about/", ...SITE_PAGE, social: true,
    fullTitle: "About Dunder Quest · Videos, lessons and playgrounds that teach real code",
  });
}
