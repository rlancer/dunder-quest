// Written lessons for any topic with content/lessons/<topic>.json:
// renders the ordered syllabus section on /learn/<topic>/ and one page per
// lesson at /learn/<topic>/<slug>/, with concept cards, interactive quick
// checks (falling back to native <details> without JS), and prev/next paging.

import { LEVEL_LABELS } from "../../content/shorts/levels.ts";
import { type LessonCard, type LessonCheck, type TopicLesson, type TopicLessonBank } from "../../content/lessons/lessons.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page } from "../lib.ts";
import { topicIcon } from "../static/social/bar.ts";

/** URL for a topic's written lesson under `prefix`. */
export const topicLessonUrl = (key: TopicKey, slug: string, prefix: string): string =>
  `${prefix}learn/${key}/${slug}/`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Ordered syllabus list shown on /learn/<topic>/. */
export function topicLessonsListHtml(key: TopicKey, bank: TopicLessonBank, accent: string, prefix: string): string {
  const items = bank.lessons.map((lesson, i) => `
    <li style="--tint:${accent}">
      <a href="${topicLessonUrl(key, lesson.slug, prefix)}">
        <span class="li-stage">Lesson ${i + 1} · <span class="short-level short-level-${lesson.level}">${esc(LEVEL_LABELS[lesson.level])}</span></span>
        <span class="li-topic">${esc(lesson.title)}</span>
        <span class="li-scrolls">${esc(lesson.summary)}</span>
        <span class="li-meta">${count(lesson.cards.length, "concept", "concepts")} · ${count(lesson.checks.length, "quick check", "quick checks")}</span>
      </a>
    </li>`).join("");
  return `
  <p class="lede">${esc(bank.intro)}</p>
  <ol class="lesson-list topic-lesson-list">${items}
  </ol>
  <p class="fine topic-spec-note">${esc(bank.specNote)}</p>`;
}

function conceptCardHtml(card: LessonCard): string {
  const warn = card.warning ? `<p class="raises">${esc(card.warning)}</p>` : "";
  return `
    <article class="scroll topic-scroll" id="${esc(card.id)}">
      <p class="scroll-kick">${esc(card.kicker)}</p>
      <h3>${esc(card.title)}</h3>
      <figure class="code"><figcaption>${esc(card.lang)}</figcaption><pre><code>${esc(card.code.join("\n"))}</code></pre></figure>
      <p class="insight">${esc(card.insight)}</p>${warn}
    </article>`;
}

function checkItemHtml(chk: LessonCheck, index: number, total: number): string {
  const letters = "ABCD";
  const code = chk.code
    ? `<figure class="code">${chk.lang ? `<figcaption>${esc(chk.lang)}</figcaption>` : ""}<pre><code>${esc(chk.code.join("\n"))}</code></pre></figure>`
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

/** /learn/<topic>/<slug>/: one written lesson with concept cards, self-checks, and prev/next navigation. */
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

  const cards = lesson.cards.map(conceptCardHtml).join("");
  const checks = lesson.checks.map((c, i) => checkItemHtml(c, i, lesson.checks.length)).join("");

  const pager = `<nav class="pager" aria-label="${esc(word)} lessons">`
    + (prev
      ? `<a href="${topicLessonUrl(key, prev.slug, prefix)}" rel="prev"><small>Previous · Lesson ${index}</small>${esc(prev.title)}</a>`
      : `<a href="${prefix}learn/${key}/" rel="prev"><small>All ${esc(word)} lessons</small>Back to Learn ${esc(TOPICS[key].name)}</a>`)
    + (next
      ? `<a href="${topicLessonUrl(key, next.slug, prefix)}" rel="next"><small>Next · Lesson ${index + 2}</small>${esc(next.title)}</a>`
      : `<a href="${prefix}learn/${key}/" rel="next"><small>Finished all ${bank.lessons.length} lessons</small>Back to Learn ${esc(TOPICS[key].name)}</a>`)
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
<article class="lesson topic-lesson" style="--tint:${accent};--accent:${accent}">
  <header class="lesson-head">
    <p class="kicker"><a href="${prefix}learn/${key}/">← Learn ${esc(TOPICS[key].name)}</a> · Lesson ${index + 1} of ${bank.lessons.length} · <span class="short-level short-level-${lesson.level}">${esc(LEVEL_LABELS[lesson.level])}</span></p>
    <h1 class="learn-head"><img src="${topicIcon(key, prefix)}" alt="" width="44" height="44">${esc(lesson.title)}</h1>
    <p class="lede">${esc(lesson.intro)}</p>
    <p class="fine">${esc(bank.specNote)}</p>
  </header>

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
    <ol class="check-list" data-lesson-checks>${checks}
    </ol>
    <p class="check-score" data-check-score hidden role="status"></p>
  </section>
  ${pager}
</article>`;

  return page(`${lesson.title} · ${word}`, body, prefix, {
    active: "learn/",
    path: `learn/${key}/${lesson.slug}/`,
    description: `${lesson.summary} Lesson ${index + 1} of ${bank.lessons.length} in Learn ${title} on Dunder Quest.`,
    fullTitle: `${lesson.title} · Learn ${title} · Dunder Quest`,
    ...SITE_PAGE,
    social: true,
    head: ld,
    scripts: `<script src="${prefix}static/lesson-check.js" defer></script>`,
  });
}
