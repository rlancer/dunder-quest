import { reviews, type Review } from "../../content/daily/reviews.ts";
import { SITE_PAGE, esc, page } from "../lib.ts";

const language = { javascript: "JavaScript", python: "Python", sql: "SQLite" };
const letters = "ABCD";

function reviewCard(review: Review, prefix: string, sample = false): string {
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
  const options = choices.map((choice, i) => sample ? `<li>${choice}</li>` :
    `<li><button class="quiz-choice" type="button"><span class="quiz-letter">${letters[i]}</span>${choice}</button></li>`).join("");
  const lesson = `<p><strong>${verdict}</strong></p><p>${esc(review.why)}</p>
    ${fix ? snippet("Fix · passes all three tests", fix) : ""}
    <a href="${prefix}learn/${topic}/#try">Try it in the ${language[topic]} playground →</a>`;
  return `<article class="quiz-q" data-review="${esc(review.id)}" data-answer="${answer}"${sample ? "" : " hidden"}>
    <p class="quiz-n">${language[topic]} · ${sample ? "Sample review" : '<span data-date></span>'}</p>
    <h2>${esc(review.title)}</h2>
    <p>${esc(review.task)}</p>
    ${snippet("AI suggestion", code)}
    <h3>Which test fails?</h3>
    <p class="daily-hint">${topic === "sql" ? `Rows in <code>${esc(review.table)}</code>` : "Call"} → expected result</p>
    <ol class="quiz-choices" type="A">${options}</ol>
    ${sample ? `<details class="quiz-why"><summary>Show the answer</summary>${lesson}</details>`
      : `<div class="daily-result" hidden tabindex="-1"><h3></h3>${lesson}
        <p class="fine" data-save></p></div>`}
  </article>`;
}

export function buildDaily(prefix: string): string {
  return page("Daily code review", `
<section class="section quiz daily">
  <p class="kicker">2-minute practice · Python, JavaScript &amp; SQL</p>
  <h1>Daily code review</h1>
  <p class="lede">Your AI assistant proposed a change. Which test would catch a bug? Make your call, then compare it with the results from running the code.</p>
  <noscript><p>Turn on JavaScript for today’s review and your practice history, or try this sample.</p>
    ${reviewCard(reviews[0], prefix, true)}</noscript>
  <div class="daily-week" hidden>
    <span data-progress></span><span class="daily-days" aria-hidden="true"></span>
  </div>
  <div class="quiz-on" id="daily">
    ${reviews.map(review => reviewCard(review, prefix)).join("\n")}
  </div>
  <p class="fine">Changes at local midnight · ${reviews.length} reviews in rotation · Your answers stay in this browser.</p>
</section>`, prefix, {
    ...SITE_PAGE, path: "daily/", active: "quiz/", social: true,
    description: "Keep your code review skills sharp when you work with AI. Predict a failing test and check your reasoning in two minutes a day.",
    scripts: `<script src="${prefix}static/daily.js" defer></script>`,
  });
}
