// /about/: the story behind Dunder Quest, the promise of teaching only real
// code, and how the site fits together. Nothing about the person who makes it
// (AGENTS.md).

import { TOPICS, topicTitle } from "../../content/topics.ts";
import { allTopicLessons } from "../../content/lessons/lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { CHANNEL, REPO, SITE_PAGE, esc, page } from "../lib.ts";
import { learnTopics } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts } from "./shorts.ts";

/**
 * What each topic's code is run in, for the table at /about/#checks. Keep it
 * true to the scripts that do it (content/verify.ts, content/quiz/verify.ts,
 * content/try/verify.ts, content/lessons/), and say what they can't reach.
 * A new topic needs a line here: the build stops without one.
 */
const CHECKED: Record<string, string> = {
  python: "CPython: every example runs, and what it prints is compared with what the page says.",
  javascript: "Node and headless Chrome, with what they print compared with what the lesson says.",
  rust: "<code>rustc</code>: what compiles, what it prints, and the exact error code when it doesn't.",
  git: "Real <code>git</code> in a scratch repository, with its output compared.",
  databases: "DuckDB: every lesson's SQL runs from top to bottom, and the last result is compared.",
  hosting: "Vite, Docker, Git, Cloudflare's local Workers runtime and a DNS zone checker. Every price has its source and the day we looked it up, and a check fails once they're 90 days old.",
  auth: "A real Keycloak, an MIT Kerberos server and OpenLDAP, started for the check.",
  ai: "Most of the code runs, with made-up replies in place of a model's, and the schemas go through a real validator. <b>No model is called</b>, so nothing here proves what one would say.",
  mcp: "Every message is parsed and held to the JSON-RPC rules. The TypeScript is <b>only checked for syntax</b>: it isn't run against an MCP server yet.",
  blood: "The Blood compiler, at one pinned version, because the language is young and still changes.",
  sql: "SQLite, with the rows compared.",
  regex: "JavaScript's own <code>RegExp</code>.",
  shell: "<code>bash</code> and GNU coreutils, with the output and the files left behind compared.",
  http: "Real requests to a real server on the same machine.",
  docker: "A real Docker daemon, at a pinned version.",
  css: "Headless Chrome, measuring where each box lands.",
};

function checksTable(topics: string[], prefix: string): string {
  const rows = topics.map((key) => {
    if (!CHECKED[key]) throw new Error(`site/pages/about.ts: CHECKED has no line for ${key}`);
    return `
      <tr>
        <th scope="row"><a href="${prefix}learn/${key}/">${esc(topicTitle(key))}</a></th>
        <td data-label="Checked with">${CHECKED[key]}</td>
      </tr>`;
  }).join("");
  return `
  <div class="table-wrap">
    <table class="controls">
      <thead><tr><th scope="col">Topic</th><th scope="col">What its code is run in</th></tr></thead>
      <tbody>${rows}
      </tbody>
    </table>
  </div>`;
}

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

  <h2 id="checks">Never teach anything that isn't real</h2>
  <p>A tutorial's output is usually typed in by whoever wrote it, and nobody notices when it goes out of date. So we run the code we teach in the real tool and compare. The scripts that do it run whenever we change a video, a lesson, a quiz or a playground, and again before anything reaches this site. If one fails, the change doesn't go out.</p>
  ${checksTable(topics, prefix)}
  <p>What a script can't check is the explaining. The words around the code can still be wrong, and so can a video made before a tool changed. If you find something that isn't true, <a href="${REPO}/issues">open an issue</a> or <a href="${prefix}feedback/">tell us here</a>.</p>
  <p>All the checks are <a href="${REPO}#how-the-checks-work">in the repository</a>, to read or to run. The games have their own, and there's <a href="${prefix}blog/checked-against-the-real-thing/">a blog post about those</a>.</p>

  <h2>Made with AI, checked without it</h2>
  <p>We use AI models for a lot of this: writing code and scripts, and making most of the art, music and voices. That's part of why the checks exist. They don't ask a model whether something is right. They run it.</p>

  <h2>Free, no sign-up, and open source</h2>
  <p>You never have to create an account to watch a video, read a lesson, run a playground or take a quiz (details on the <a href="${prefix}privacy/">privacy page</a>). The source code is <a href="${REPO}">MIT-licensed on GitHub</a>; the art, music, voices, characters and stories remain all rights reserved (see <a href="${prefix}terms/">terms</a>).</p>

  <div class="cta">
    <a class="btn btn-play" href="${prefix}videos/">Watch the videos</a>
    <a class="btn btn-ghost" href="${prefix}learn/">Pick a topic</a>
    <a class="btn btn-ghost" href="${prefix}teachers/">For teachers &amp; classrooms</a>
    <a class="btn btn-ghost" href="${CHANNEL}">YouTube channel</a>
  </div>
</section>`;
  return page("About", body, prefix, {
    description: "The story behind Dunder Quest: free videos, written lessons, live playgrounds and quizzes teaching real programming, checked against the real tools.",
    path: "about/", ...SITE_PAGE, social: true,
    fullTitle: "About Dunder Quest · Videos, lessons and playgrounds that teach real code",
  });
}
