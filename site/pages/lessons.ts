// Written lessons for any topic with content/lessons/<topic>.json:
// renders the ordered syllabus section on /learn/<topic>/ and one page per
// lesson at /learn/<topic>/<slug>/, with concept cards, interactive quick
// checks (falling back to native <details> without JS), and prev/next paging.

import { LEVEL_LABELS } from "../../content/shorts/levels.ts";
import { type LessonCard, type LessonCheck, type TopicLesson, type TopicLessonBank } from "../../content/lessons/lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { thumb } from "./watch.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page, trailerPlayer } from "../lib.ts";
import { topicIcon } from "../static/social/bar.ts";
import { deskSection, hearsesSection } from "./shift.ts";

/** URL for a topic's written lesson under `prefix`. */
export const topicLessonUrl = (key: TopicKey, slug: string, prefix: string): string =>
  `${prefix}learn/${key}/${slug}/`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The picker, syllabus and lesson map all follow the published order. Only
// send the fields needed to match this browser's saved quick-check scores.
export function courseData(bank: TopicLessonBank): string {
  const checks = bank.lessons.map(l => [l.slug, l.checks.length]);
  return `data-topic-lessons="${esc(bank.topic)}" data-check-counts="${esc(JSON.stringify(checks))}"`;
}

function lessonMap(bank: TopicLessonBank, index: number, prefix: string): string {
  const links = bank.lessons.map((lesson, i) => `
      <li><a href="${topicLessonUrl(bank.topic, lesson.slug, prefix)}"${i === index ? ' aria-current="page"' : ""}>
        <span class="map-number">${i + 1}</span><span>${esc(lesson.title)}</span><span class="li-done" hidden></span>
      </a></li>`).join("");
  return `
    <details class="lesson-map">
      <summary>Lesson map <span data-map-progress></span></summary>
      <nav aria-label="${esc(TOPICS[bank.topic].word)} syllabus">
        <ol ${courseData(bank)}>${links}
        </ol>
      </nav>
    </details>`;
}

/** Ordered syllabus list shown on /learn/<topic>/. */
export function topicLessonsListHtml(key: TopicKey, bank: TopicLessonBank, accent: string, prefix: string): string {
  const published = new Set(topicVideos(key).map(video => video.slug));
  const items = bank.lessons.map((lesson, i) => `
    <li style="--tint:${accent}" data-lesson-slug="${esc(lesson.slug)}">
      <a href="${topicLessonUrl(key, lesson.slug, prefix)}">
        <span class="li-stage">Lesson ${i + 1} · <span class="short-level short-level-${lesson.level}">${esc(LEVEL_LABELS[lesson.level])}</span><span class="li-done" hidden></span></span>
        <span class="li-topic">${esc(lesson.title)}</span>
        <span class="li-scrolls">${esc(lesson.summary)}</span>
        <span class="li-meta">${count(lesson.cards.length, "concept", "concepts")} · ${count(lesson.checks.length, "quick check", "quick checks")}${lesson.video && published.has(lesson.video.slug) ? ' <i class="has-vid">Video</i>' : ""}</span>
      </a>
    </li>`).join("");
  return `
  <p class="lede">${esc(bank.intro)}</p>
  <div class="lesson-progress" data-lesson-progress hidden>
    <span class="lesson-progress-text" role="status"></span>
    <progress aria-label="Lessons completed" max="${bank.lessons.length}" value="0"></progress>
    <a data-lesson-review hidden></a>
  </div>
  <ol class="lesson-list topic-lesson-list" ${courseData(bank)}>${items}
  </ol>
  <p class="fine topic-spec-note">${esc(bank.specNote)}</p>`;
}

/** Parse a pure Markdown pipe table into headers and body rows, or return null if not a pure table. */
export function parseMarkdownTable(lines: string[]): { headers: string[]; rows: string[][] } | null {
  const trimmed = lines.map((line) => line.trim()).filter(Boolean);
  if (trimmed.length < 3) return null;
  if (!trimmed.every((line) => line.startsWith("|") && line.endsWith("|"))) return null;
  if (!/^\|\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|$/.test(trimmed[1])) return null;
  const splitRow = (line: string) => line.slice(1, -1).split("|").map((cell) => cell.trim());
  const headers = splitRow(trimmed[0]);
  const sepCols = splitRow(trimmed[1]);
  if (headers.length < 2 || sepCols.length !== headers.length) return null;
  const rows = trimmed.slice(2).map(splitRow);
  if (rows.some((row) => row.length !== headers.length)) return null;
  return { headers, rows };
}

function conceptCardHtml(card: LessonCard): string {
  const warn = card.warning ? `<p class="raises">${esc(card.warning)}</p>` : "";
  const table = card.lang === "Markdown" ? parseMarkdownTable(card.code) : null;
  const content = table
    ? `<div class="table-wrap lesson-table-wrap"><table class="lesson-table"><thead><tr>${table.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell, ci) => (ci === 0 ? `<th scope="row">${esc(cell)}</th>` : `<td>${esc(cell)}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>`
    : `<figure class="code"><figcaption class="code-bar"><span>${card.kicker.trim().toLowerCase() === card.lang.trim().toLowerCase() ? "" : esc(card.lang)}</span><button type="button" class="code-copy" hidden>Copy</button></figcaption><pre><code>${esc(card.code.join("\n"))}</code></pre></figure>`;
  return `
    <article class="scroll topic-scroll" id="${esc(card.id)}">
      <p class="scroll-kick">${esc(card.kicker)}</p>
      <h3>${esc(card.title)}</h3>
      ${content}
      <p class="insight">${esc(card.insight)}</p>${warn}
    </article>`;
}

function checkItemHtml(chk: LessonCheck, index: number, total: number): string {
  const letters = "ABCD";
  const code = chk.code
    ? `<figure class="code"><figcaption class="code-bar"><span>${chk.lang ? esc(chk.lang) : ""}</span><button type="button" class="code-copy" hidden>Copy</button></figcaption><pre><code>${esc(chk.code.join("\n"))}</code></pre></figure>`
    : "";
  const options = chk.options.map((opt) => `<li>${esc(opt)}</li>`).join("");
  return `
    <li class="check-item" data-answer="${chk.answer}">
      <p class="quiz-n">Check ${index + 1} of ${total}</p>
      <h3>${esc(chk.prompt)}</h3>
      ${code}
      <ol class="check-options" type="A">${options}</ol>
      <div class="check-details">
        <details class="check-hint"><summary>Hint</summary><p>${esc(chk.hint)}</p></details>
        <details class="quiz-why"><summary>Show the answer</summary><p><b>${letters[chk.answer]}: ${esc(chk.options[chk.answer])}.</b> ${esc(chk.explanation)}</p></details>
      </div>
    </li>`;
}

function startToSeconds(start?: string): number {
  if (!start) return 0;
  const [m, s] = start.split(":").map(Number);
  return (m || 0) * 60 + (s || 0);
}

/** /learn/<topic>/<slug>/: one written lesson with companion video, concept cards, self-checks, and prev/next navigation. */
export function buildTopicLesson(
  key: TopicKey,
  bank: TopicLessonBank,
  index: number,
  accent: string,
  prefix: string,
): string {
  const lesson: TopicLesson = bank.lessons[index];
  const prev = index > 0 ? bank.lessons[index - 1] : null;
  const next = index + 1 < bank.lessons.length ? bank.lessons[index + 1] : null;
  const title = topicTitle(key);
  const word = TOPICS[key].word;

  const companion = lesson.video
    ? topicVideos(key).find((v) => v.slug === lesson.video!.slug) ?? null
    : null;
  const cueSec = startToSeconds(lesson.video?.start);
  const videoBlock = companion ? `
  <section class="section lesson-video" id="watch" aria-labelledby="watch-h">
    <p class="kicker">Watch this lesson · ${esc(companion.series)}</p>
    <h2 id="watch-h">${esc(lesson.video?.label ?? companion.title)}</h2>
    ${trailerPlayer(companion.youtube.video, thumb(companion, prefix), companion.thumbnailAlt, companion.title, cueSec)}
    ${companion.slug === "python-before-rust" ? `<p><a href="https://github.com/rlancer/dunder-quest/tree/main/content/videos/python/python-before-rust">Run the Python and Rust benchmark on your machine ↗</a></p>` : ""}
    <p class="fine lesson-video-meta">${cueSec > 0 ? `Cued to <code>${esc(lesson.video!.start!)}</code> in ` : ""}${esc(companion.title)} (${esc(companion.duration)}) · <a href="https://www.youtube.com/watch?v=${companion.youtube.video}" target="_blank" rel="noopener">Watch full video on YouTube ↗</a></p>
  </section>` : "";

  const cards = lesson.cards.map(conceptCardHtml).join("");
  const checks = lesson.checks.map((c, i) => checkItemHtml(c, i, lesson.checks.length)).join("");

  // The Blood lessons open with the day shift: a program to judge and put right (shift.ts).
  const desk = key === "blood" ? deskSection(lesson.slug, prefix) + (lesson.slug === "property-tests" ? hearsesSection(prefix) : "") : "";

  const pager = `<nav class="pager" aria-label="${esc(word)} lessons">`
    + (prev
      ? `<a href="${topicLessonUrl(key, prev.slug, prefix)}" rel="prev"><small>Previous · Lesson ${index}</small>${esc(prev.title)}</a>`
      : `<a href="${prefix}learn/${key}/" rel="prev"><small>All ${esc(word)} lessons</small>Back to Learn ${esc(TOPICS[key].name)}</a>`)
    + (next
      ? `<a href="${topicLessonUrl(key, next.slug, prefix)}" rel="next"><small>Next · Lesson ${index + 2}</small>${esc(next.title)}</a>`
      : `<a href="${prefix}learn/${key}/#learn-lessons" rel="next"><small>End of the course</small>Back to the ${esc(word)} syllabus</a>`)
    + `</nav>`;

  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `${lesson.title} — Learn ${TOPICS[key].name}`,
    url: `${SITE_URL}learn/${key}/${lesson.slug}/`,
    description: lesson.summary,
    isAccessibleForFree: true,
    inLanguage: "en",
    educationalLevel: LEVEL_LABELS[lesson.level],
    provider: { "@type": "Organization", name: "Dunder Quest", url: SITE_URL },
  }).replace(/</g, "\\u003c")}</script>`;

  const body = `
<article class="lesson topic-lesson" data-topic="${esc(key)}" style="--tint:${accent};--accent:${accent}">
  <header class="lesson-head">
    <p class="kicker"><a href="${prefix}learn/${key}/">← Learn ${esc(TOPICS[key].name)}</a> · <span class="lesson-pos">Lesson ${index + 1} of ${bank.lessons.length}</span> · <span class="short-level short-level-${lesson.level}">${esc(LEVEL_LABELS[lesson.level])}</span></p>
    <h1 class="learn-head"><img class="topic-logo" src="${topicIcon(key, prefix)}" alt="" width="48" height="48">${esc(lesson.title)}</h1>
    <p class="lede">${esc(lesson.intro)}</p>
    <p class="fine">${esc(bank.specNote)}${key === "python" ? ` <a href="${prefix}learn/python/#try">Open the Python playground</a>` : ""}</p>
    <nav class="learn-jump" aria-label="In this lesson">
      <ul>
        ${desk ? '<li><a href="#desk">On your desk</a></li>' : ""}
        ${companion ? '<li><a class="has-vid" href="#watch">Video</a></li>' : ""}
        <li><a href="#concepts-h">Concepts (${lesson.cards.length})</a></li>
        <li><a href="#check">Quick check (${lesson.checks.length})</a></li>
      </ul>
    </nav>
    ${lessonMap(bank, index, prefix)}
  </header>
${desk}
${videoBlock}
  <section class="section" aria-labelledby="concepts-h">
    <p class="kicker">Concepts</p>
    <h2 id="concepts-h">What to know</h2>
    <div class="scrolls">${cards}
    </div>
  </section>

  <section class="section" id="check" aria-labelledby="check-h">
    <p class="kicker">Quick check</p>
    <h2 id="check-h">Test yourself</h2>
    <p class="lede">${count(lesson.checks.length, "quick question", "quick questions")} on this lesson. Pick an answer to check it right away, or open a hint if you want a nudge.</p>
    <ol class="check-list" data-lesson-checks data-lesson-topic="${esc(key)}" data-lesson-slug="${esc(lesson.slug)}">${checks}
    </ol>
    <div class="check-foot" data-check-foot hidden>
      <p class="check-score" data-check-score role="status"></p>
      <button type="button" class="btn btn-small check-retry" data-check-missed hidden>Retry missed checks</button>
      <button type="button" class="btn btn-small btn-ghost check-retry" data-check-retry hidden>Retry all</button>
    </div>
  </section>
  ${pager}
</article>`;

  const scripts = [
    `<script src="${prefix}static/lesson-check.js" defer></script>`,
    companion ? `<script src="${prefix}static/trailer.js" defer></script>` : "",
    desk ? `<script src="${prefix}static/shift.js" defer></script>` : "",
  ].filter(Boolean).join("\n");

  return page(`${lesson.title} · ${word}`, body, prefix, {
    active: "learn/",
    path: `learn/${key}/${lesson.slug}/`,
    description: `${lesson.summary} Lesson ${index + 1} of ${bank.lessons.length} in Learn ${title} on Dunder Quest.`,
    fullTitle: `${lesson.title} · Learn ${title} · Dunder Quest`,
    ...SITE_PAGE,
    social: true,
    head: ld,
    scripts,
  });
}
