// /teachers/: a practical overview for CS teachers, bootcamps and study clubs.
// The curriculum table is built straight from games.ts, topics.json, playgrounds
// and Shorts so it never drifts out of date.

import { gamePage } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED } from "../static/social/games.ts";
import { TOPICS, topicTitle } from "../../content/topics.ts";
import { topicLessons } from "../../content/lessons/lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { SITE_PAGE, esc, page } from "../lib.ts";
import { learnTopics } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts } from "./shorts.ts";

export function buildTeachers(prefix: string): string {
  const shorts = allShorts();
  const quizzes = allQuizzes();
  const rows = learnTopics().map((key) => {
    const games = RELEASED.filter((g) => GAMES[g].topic === key);
    const primary = games.length ? GAMES[games[0]] : null;
    const lessons = topicLessons(key);
    const videos = topicVideos(key);
    const concepts = primary
      ? primary.levels.map((l) => esc(l.lesson)).join(" · ")
      : lessons
        ? lessons.lessons.map((l) => esc(l.title)).join(" · ")
        : esc(TOPICS[key].tagline);
    const hasPlay = Boolean(playground(key));
    const hasQuiz = quizzes.some((q) => q.key === key);
    const nShorts = shorts.filter((s) => s.topic === key).length;
    const tools = [
      primary ? `<a href="${prefix}${primary.play.slice(1)}">Game (${primary.levels.length} ${primary.unit[1]})</a>` : "",
      videos.length ? `<a href="${prefix}learn/${key}/#learn-video">${videos.length} ${videos.length === 1 ? "video" : "videos"}</a>` : "",
      lessons ? `<a href="${prefix}learn/${key}/#learn-lessons">${lessons.lessons.length} lessons</a>` : "",
      hasPlay ? `<a href="${prefix}learn/${key}/#try">Live playground</a>` : "",
      hasQuiz ? `<a href="${prefix}quiz/${key}/">Quiz</a>` : "",
      nShorts ? `<a href="${prefix}shorts/${key}/">${nShorts} Shorts</a>` : "",
    ].filter(Boolean).join(" · ") || `<a href="${prefix}learn/${key}/">Topic hub</a>`;
    const gameCell = primary
      ? `<a href="${gamePage(games[0], prefix)}">${esc(primary.name)}</a>`
      : (videos.length && lessons ? "Video course & lessons" : (lessons ? "Written lessons" : "In progress"));
    return `
      <tr>
        <th scope="row"><a href="${prefix}learn/${key}/">${esc(topicTitle(key))}</a></th>
        <td data-label="Format">${gameCell}</td>
        <td data-label="What it covers">${concepts}</td>
        <td data-label="Resources">${tools}</td>
      </tr>`;
  }).join("");

  const body = `
<section class="section page-head teachers-page">
  <p class="kicker">For teachers &amp; classrooms</p>
  <h1>Use Dunder Quest in your class</h1>
  <p class="lede">Every game, live playground, video course, written lesson, quiz and one-minute Short on Dunder Quest is free, runs in the browser with nothing to install, and asks students for zero personal information.</p>

  <ul class="teachers-pillars">
    <li>
      <h3>No accounts, no student data</h3>
      <p>Students click Play and start immediately. No sign-ups, no email addresses, no ads and no cross-site tracking cookies. See our <a href="${prefix}privacy/">privacy page</a> for the full picture.</p>
    </li>
    <li>
      <h3>Verified against real tools</h3>
      <p>Every level, quiz question, Short and playground example is checked automatically against real Python, Node, rustc, git, SQLite, RegExp, bash, HTTP, Docker and Chrome.</p>
    </li>
    <li>
      <h3>Shareable completion certificates</h3>
      <p>When a student clears every level of a game, they earn a dated certificate link with their name on it (and every concept covered), easy to submit in an LMS or share.</p>
    </li>
  </ul>

  <h2>Curriculum map</h2>
  <p class="lede">Every topic currently on the site, in order. Pick a topic to see its game, video course, written lessons, playground, ten-question quiz and one-minute Shorts together.</p>
  <div class="table-wrap">
    <table class="controls teachers-table">
      <thead>
        <tr>
          <th scope="col">Topic</th>
          <th scope="col">Game / course</th>
          <th scope="col">Concepts covered</th>
          <th scope="col">Classroom links</th>
        </tr>
      </thead>
      <tbody>${rows}
      </tbody>
    </table>
  </div>

  <h2>Ways instructors use it</h2>
  <ul class="teachers-ideas">
    <li><b>5-minute class warm-up:</b> Put a <a href="${prefix}shorts/">one-minute Short</a> or a <a href="${prefix}quiz/">quiz</a> question on the projector — every one shows a common trap first, then the real output.</li>
    <li><b>Live demos without setup:</b> Use the browser playgrounds on <a href="${prefix}learn/python/#try">Python</a>, <a href="${prefix}learn/javascript/#try">JavaScript</a>, <a href="${prefix}learn/sql/#try">SQL</a>, <a href="${prefix}learn/css/#try">CSS</a>, <a href="${prefix}learn/regex/#try">Regex</a> and <a href="${prefix}learn/rust/#try">Rust</a> with zero local installation.</li>
    <li><b>Lab or homework assignment:</b> Assign one game (most take 20–40 minutes to clear) and ask students to turn in their completion certificate link or screenshot.</li>
  </ul>

  <div class="cta">
    <a class="btn" href="${prefix}learn/">Browse all topics</a>
    <a class="btn btn-ghost" href="${prefix}feedback/">Suggest a topic or ask a question</a>
  </div>
</section>

<section class="section" aria-labelledby="teachers-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="teachers-club-h">Get an email when new games launch</h2>
      <p class="lede">We release a new game or act every few weeks. Join the club and you'll hear when the next topic is ready for your class.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "teachers")}</div>
  </div>
</section>`;
  return page("For teachers", body, prefix, {
    description: "Free, no-signup programming games, live browser playgrounds, quizzes and one-minute lessons for CS classrooms, bootcamps and study clubs.",
    path: "teachers/", ...SITE_PAGE, social: true,
    fullTitle: "For teachers and classrooms · Dunder Quest",
  });
}
