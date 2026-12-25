// /teachers/: a practical overview for CS teachers, bootcamps and study clubs.
// The curriculum table is built straight from topics.json and what's in content/,
// so it never drifts out of date.

import { clubJoinHtml } from "../static/social/club_button.ts";
import { TOPICS, topicTitle } from "../../content/topics.ts";
import { topicLessons } from "../../content/lessons/lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { SITE_PAGE, esc, page } from "../lib.ts";
import { learnTopics } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts, sortShortsByLevel } from "./shorts.ts";
import { clock } from "./watch.ts";

export function buildTeachers(prefix: string): string {
  const shorts = allShorts();
  const quizzes = allQuizzes();
  const rows = learnTopics().map((key) => {
    const lessons = topicLessons(key);
    const videos = topicVideos(key);
    const mine = sortShortsByLevel(shorts.filter((s) => s.topic === key));
    const concepts = (lessons?.lessons ?? mine).map((l) => esc(l.title)).join(" · ") || esc(TOPICS[key].tagline);
    const hasPlay = Boolean(playground(key));
    const hasQuiz = quizzes.some((q) => q.key === key);
    const tools = [
      videos.length ? `<a class="has-vid" href="${prefix}learn/${key}/#learn-video">${videos.length} ${videos.length === 1 ? "video" : "videos"}</a>` : "",
      mine.length ? `<a class="has-vid" href="${prefix}shorts/${key}/">${mine.length} ${mine.length === 1 ? "Short" : "Shorts"}</a>` : "",
      lessons ? `<a href="${prefix}learn/${key}/#learn-lessons">${lessons.lessons.length} lessons</a>` : "",
      hasPlay ? `<a href="${prefix}learn/${key}/#try">Live playground</a>` : "",
      hasQuiz ? `<a href="${prefix}quiz/${key}/">Quiz</a>` : "",
      
    ].filter(Boolean).join(" · ") || `<a href="${prefix}learn/${key}/">Its page</a>`;
    return `
      <tr>
        <th scope="row"><a href="${prefix}learn/${key}/">${esc(topicTitle(key))}</a></th>
        <td data-label="What it covers">${concepts}</td>
        <td data-label="Resources">${tools}</td>
      </tr>`;
  }).join("");
  const longest = Math.max(...learnTopics().flatMap((key) => topicVideos(key)).map((v) => Number(clock(v.durationIso).split(":")[0]) + 1));

  const body = `
<section class="section page-head teachers-page">
  <h1>Use Dunder Quest in your class</h1>
  <p class="lede">Every video, written lesson, live playground and quiz on Dunder Quest is free, runs in the browser with nothing to install, and asks students for no personal information.</p>

  <ul class="teachers-pillars">
    <li>
      <h3>No accounts, no student data</h3>
      <p>Students open the page and start. No sign-ups and no email addresses. Nothing loads from YouTube until somebody presses play, and then it’s in YouTube’s privacy-enhanced player. See our <a href="${prefix}privacy/">privacy page</a> for the full picture.</p>
    </li>
    <li>
      <h3>Verified against real tools</h3>
      <p>Every lesson, quiz question, Short and playground example is checked automatically against real Python, Node, rustc, git, SQLite, RegExp, bash, HTTP, Docker and Chrome.</p>
    </li>
    <li>
      <h3>Short enough for a lesson</h3>
      <p>No course video is longer than ${longest} minutes, and each has chapters. The Shorts are about a minute. Each written lesson ends with quick checks that explain the answers.</p>
    </li>
  </ul>

  <h2>Curriculum map</h2>
  <p class="lede">Every topic currently on the site, in order. Pick a topic to see its videos, written lessons, playground and quiz together.</p>
  <div class="table-wrap">
    <table class="controls teachers-table">
      <thead>
        <tr>
          <th scope="col">Topic</th>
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
    <li><b>Lab or homework assignment:</b> Assign a video and the written lesson that goes with it, then the topic’s <a href="${prefix}quiz/">quiz</a>. Ten questions, about three minutes, and each answer is explained.</li>
  </ul>

  <div class="cta">
    <a class="btn btn-play" href="${prefix}videos/">Browse the videos</a>
    <a class="btn btn-ghost" href="${prefix}learn/">All topics</a>
    <a class="btn btn-ghost" href="${prefix}feedback/">Suggest a topic or ask a question</a>
  </div>
</section>

<section class="section" aria-labelledby="teachers-club-h">
  <div class="club-end">
    <div>
      <h2 id="teachers-club-h">Hear when there’s something new</h2>
      <p class="lede">Join the Dunder Club and we’ll email you when there’s a new course or topic to use in your class.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "teachers")}</div>
  </div>
</section>`;
  return page("For teachers", body, prefix, {
    description: "Free programming videos, written lessons, live browser playgrounds and quizzes, with no sign-up, for CS classrooms, bootcamps and study clubs.",
    path: "teachers/", ...SITE_PAGE, social: true,
    fullTitle: "For teachers and classrooms · Dunder Quest",
  });
}
