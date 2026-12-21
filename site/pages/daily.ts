import type { Review } from "../../content/daily/reviews.ts";
import { dateLabel, isoDay, reviewPath } from "../../content/daily/calendar.ts";
import { esc } from "../../deploy/src/pages.ts";

export const language = { javascript: "JavaScript", python: "Python", sql: "SQLite" };
const letters = "ABCD";

export function reviewCard(review: Review): string {
  const { topic, tests, code, fix } = review;
  const format = (value: unknown) => {
    if (topic === "python" && typeof value === "boolean") return value ? "True" : "False";
    return esc(JSON.stringify(value));
  };
  const snippet = (label: string, source: string) => `<figure class="code"><figcaption>${label}</figcaption>
    <pre><code>${esc(source)}</code></pre></figure>`;
  const failed = tests.findIndex(t => t[2] !== undefined);
  const answer = failed < 0 ? 3 : failed;
  const verdict = failed < 0 ? "All three tests pass."
    : `Test ${letters[failed]} fails. Expected <code>${format(tests[failed][1])}</code>, got <code>${format(tests[failed][2])}</code>.`;
  const choices = tests.map(([input, expected]) =>
    `<span class="quiz-text">${esc(input)} <span class="daily-expected">→ ${format(expected)}</span></span>`);
  choices.push("All three pass");
  const options = choices.map((choice, i) =>
    `<li><button class="quiz-choice" type="button"><span class="quiz-letter">${letters[i]}</span>${choice}</button></li>`).join("");
  const lesson = `<p><strong>${verdict}</strong></p><p>${esc(review.why)}</p>
    ${fix ? snippet("Fix · passes all three tests", fix) : ""}
    <a href="/learn/${topic}/#try">Try it in the ${language[topic]} playground →</a>`;
  return `<article class="quiz-q" data-review="${esc(review.id)}" data-answer="${answer}">
    <p class="quiz-n">${language[topic]}</p>
    <h2>${esc(review.title)}</h2>
    <p>${esc(review.task)}</p>
    ${snippet("AI suggestion", code)}
    <h3>Which test fails?</h3>
    <p class="daily-hint">${topic === "sql" ? `Rows in <code>${esc(review.table)}</code>` : "Call"} → expected result</p>
    <noscript><ol type="A">${choices.map(c => `<li>${c}</li>`).join("")}</ol>
      <details><summary>Show the answer</summary>${lesson}</details></noscript>
    <ol class="quiz-choices" type="A" hidden>${options}</ol>
    <div class="daily-result" hidden tabindex="-1"><h3></h3>${lesson}
      <p class="fine" data-save></p>
      <section class="daily-share" aria-label="Share result">
        <h3>Challenge a friend</h3>
        <p data-message></p>
        <div data-buttons></div>
        <button class="btn btn-small" type="button" data-copy>Copy result</button>
        <p class="fine" role="status" data-status></p>
      </section>
    </div>
  </article>`;
}

export function dailyBody(review: Review, day: number, today: number, live: boolean, now: number, result: string): string {
  return `
<section class="section quiz daily" id="daily" data-day="${day}" data-today="${today}" data-now="${now}" data-live="${live}">
  <p class="kicker">Daily code review · 2-minute practice</p>
  <h1>Code review for <time datetime="${isoDay(day)}">${dateLabel(day)}</time></h1>
  <nav class="daily-nav" aria-label="Choose a review">
    ${day > 0 ? `<a href="${reviewPath(day - 1)}">← Previous day</a>` : ""}
    <a href="/daily/archive/">Review archive</a>
    ${day < today ? `<a href="${reviewPath(day + 1)}">Next day →</a> <a href="/daily/">Today</a>` : ""}
  </nav>
  ${result ? `<p class="daily-challenge">Shared result · <strong>${esc(result)}</strong> Your turn to try it.</p>` : ""}
  <p class="lede">Your AI assistant proposed a change. Which test would catch a bug? Make your call, then compare it with the results from running the code.</p>
  <div class="daily-week" hidden>
    <span data-progress></span><span class="daily-days" aria-hidden="true"></span>
  </div>
  <div class="quiz-on">${reviewCard(review)}</div>
  <p class="fine">New review at midnight Eastern time · Choices saved on this device · Share without revealing the answer</p>
</section>
<script src="/static/daily.js" defer></script>`;
}
