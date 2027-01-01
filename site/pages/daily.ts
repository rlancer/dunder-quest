import type { Result, Review } from "../../content/daily/reviews.ts";
import { dateLabel, isoDay, reviewNumber, reviewPath } from "../../content/daily/calendar.ts";
import { esc } from "../../deploy/src/pages.ts";

export const language = { javascript: "JavaScript", python: "Python", sql: "SQLite" };
const letters = "ABCD";
// CHANNEL in site/lib.ts, which the Worker can't import: it reads files.
export const youtube = "https://www.youtube.com/@dunderquest";
const steps = ["Check", "Choose", "Predict"];

/** A value as its own language writes it. */
export function literal(topic: Review["topic"], value: Result): string {
  if (Array.isArray(value)) return `[${value.map(v => literal(topic, v)).join(", ")}]`;
  if (value === null) return { javascript: "null", python: "None", sql: "NULL" }[topic];
  if (topic === "python" && typeof value === "boolean") return value ? "True" : "False";
  return JSON.stringify(value);
}

const keywords = {
  javascript: "const|for|function|in|let|new|null|of|return|if|true|false",
  python: "all|and|any|def|else|False|for|if|in|is|lambda|len|not|None|or|return|sum|True",
  sql: "AND|AS|BETWEEN|BY|CAST|COUNT|DESC|DISTINCT|ESCAPE|FROM|IS|JOIN|LIKE|LIMIT|MAX|NOT|NULL|ON|OR|ORDER|REAL|SELECT|SUM|AVG|UNION|WHERE",
};

/** One line of a review's code as HTML. No snippet has a string or comment across lines. */
export function highlight(topic: Review["topic"], line: string): string {
  const token = new RegExp(`(?<s>"[^"]*"|'[^']*')|(?<k>\\b(?:${keywords[topic]})\\b)|(?<n>\\b\\d+(?:\\.\\d+)?\\b)`, "g");
  let html = "";
  let at = 0;
  for (const m of line.matchAll(token)) {
    const kind = m.groups!.s ? "s" : m.groups!.k ? "k" : "n";
    html += `${esc(line.slice(at, m.index))}<span class="${kind}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return html + esc(line.slice(at));
}

/** The right option's place among three: fixed for a review, but not guessable from its neighbours. */
function slot(id: string, salt: number): number {
  let hash = salt;
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) % 1000003;
  return hash % 3;
}

function place<T>(right: T, others: T[], at: number): T[] {
  return [...others.slice(0, at), right, ...others.slice(at)];
}

type Patch = { code: string; wrong?: Review["wrong"][number] };

/** The options of questions two and three in the order they're shown, and the answer to all three. */
export function round(review: Review): { answers: number[]; patches: Patch[]; values: Result[] } {
  const failed = review.tests.findIndex(t => t[2] !== undefined);
  const patchAt = slot(review.id, 7);
  const valueAt = slot(review.id, 101);
  return {
    answers: [failed < 0 ? 3 : failed, patchAt, valueAt],
    patches: place<Patch>({ code: (review.fix ?? review.rewrite)! },
      review.wrong.map(wrong => ({ code: wrong[0], wrong })), patchAt),
    values: place(review.next.answer, review.next.decoys, valueAt),
  };
}

export function reviewCard(review: Review): string {
  const { topic, tests } = review;
  const { answers, patches, values } = round(review);
  const show = (value: Result) => `<code>${esc(literal(topic, value))}</code>`;
  const block = (source: string) => source.split("\n").map(line => `<span class="daily-line">${highlight(topic, line)}</span>`).join("");
  const original = new Set(review.code.split("\n"));
  // The lines a patch changed are marked, so three versions can be compared at a glance.
  const patchCode = (source: string) => source.split("\n").map(line =>
    `<span class="daily-line${original.has(line) ? "" : " daily-new"}">${highlight(topic, line)}</span>`).join("");

  const failed = answers[0];
  const verdict = failed === 3 ? "The AI’s code gets all three examples right."
    : `The AI’s code gets example ${letters[failed]} wrong.`;
  const report = tests.map(([input, expected, actual], i) => {
    const pass = actual === undefined;
    return `<li class="${pass ? "daily-pass" : "daily-fail"}"><b>${pass ? "✓ right" : "✗ wrong"}</b>
      <span>${letters[i]} · ${esc(input)}<br>${pass ? `returned ${show(expected)}`
        : `should return ${show(expected)}, but returned ${show(actual!)}`}</span></li>`;
  }).join("");
  const outcome = ({ wrong }: Patch) => wrong
    ? `✗ Wrong for <code>${esc(tests[wrong[1]][0])}</code>: should return ${show(tests[wrong[1]][1])}, but returns ${show(wrong[2])}.`
    : "✓ Right for all three examples.";

  const spot = [...tests.map(([input, expected]) =>
    `${esc(input)} <span class="daily-expected"><i>should return</i> ${esc(literal(topic, expected))}</span>`),
    "<i>None. It gets all three right.</i>"];
  const patch = patches.map(p => patchCode(p.code));
  const predict = values.map(v => esc(literal(topic, v)));
  const sql = topic === "sql";
  const given = `Here are three examples${sql ? ` of rows in the table <code>${esc(review.table)}</code>` : ""}, each with the result it should give. Pick the one where the AI’s code gives a different result, or D if it gets them all right.`;
  const patchPrompt = failed === 3 ? "The code works. Which rewrite works too?" : "Which version fixes the code?";
  const patchHint = failed === 3 ? "Here are three other ways to write it. Only one still gets all three examples right. Highlighted lines differ from the AI’s code."
    : "Only one gets all three examples right. Highlighted lines differ from the AI’s code.";
  const input = `<code>${esc(review.next.input)}</code>`;
  const nextHint = sql ? `Take the correct version from question 2 and run it on new rows: ${input}` : `Take the correct version from question 2 and run ${input}`;

  const options = (list: string[], kind: string, notes?: string[]) => `<ol class="quiz-choices" type="A">${list.map((option, i) =>
    `<li><button class="quiz-choice" type="button"><span class="quiz-letter">${letters[i]}</span><span class="quiz-text ${kind}">${option}</span></button>${
      notes ? `<p class="daily-note" hidden>${notes[i]}</p>` : ""}</li>`).join("")}</ol>`;
  const question = (n: number, title: string, hint: string, choices: string, reveal: string) => `
    <section class="daily-step" data-step="${n}" aria-labelledby="daily-q${n}" hidden>
      <h3 id="daily-q${n}"><span class="daily-tag">${n + 1} · ${steps[n]}</span> ${title}</h3>
      <p class="daily-hint">${hint}</p>
      ${choices}
      <div class="daily-reveal" hidden tabindex="-1"><h4></h4>${reveal}</div>
    </section>`;

  const plain = (list: string[]) => `<ol type="A">${list.map(o => `<li><code class="daily-plain">${o}</code></li>`).join("")}</ol>`;
  return `<article class="quiz-q" data-review="${esc(review.id)}" data-answers="${answers.join(",")}">
    <ol class="daily-track" aria-label="Progress" hidden>${steps.map(s => `<li><span>${s}</span></li>`).join("")}</ol>
    <p class="quiz-n">${language[topic]}</p>
    <h2>${esc(review.title)}</h2>
    <p class="daily-label">What the code should do</p>
    <p>${esc(review.task)}</p>
    <figure class="code"><figcaption>What the AI wrote</figcaption><pre><code>${block(review.code)}</code></pre></figure>
    <noscript>
      <h3>1. Which example does the AI’s code get wrong?</h3><p>${given}</p>${plain(spot)}
      <details><summary>Show the answer</summary><p>${verdict}</p><ul class="daily-report">${report}</ul>
        <h3>2. ${patchPrompt}</h3>${plain(patch)}</details>
      <details><summary>Show the correct version</summary><p>${letters[answers[1]]}. ${esc(review.why)}</p>
        <h3>3. What will the correct version return?</h3><p>${nextHint}</p>${plain(predict)}</details>
      <details><summary>Show what it returns</summary><p>${show(review.next.answer)}. ${esc(review.next.why)}</p></details>
    </noscript>
    ${question(0, "Which example does the AI’s code get wrong?", given, options(spot, "daily-call"),
      `<p>${verdict}</p><ul class="daily-report">${report}</ul>`)}
    ${question(1, patchPrompt, patchHint, options(patch, "code daily-patch", patches.map(outcome)), `<p>${esc(review.why)}</p>`)}
    ${question(2, "What will the correct version return?", nextHint, options(predict, "daily-call"), `<p>${esc(review.next.why)}</p>`)}
    <section class="daily-end" aria-labelledby="daily-score" hidden>
      <p class="daily-squares" aria-hidden="true"></p>
      <h3 id="daily-score"></h3>
      <p data-rank></p>
      <dl class="daily-stats">
        <div><dt>Day streak</dt><dd data-stat="streak"></dd></div>
        <div><dt>Best streak</dt><dd data-stat="best"></dd></div>
        <div><dt>Played</dt><dd data-stat="played"></dd></div>
        <div><dt>Perfect</dt><dd data-stat="perfect"></dd></div>
      </dl>
      <p class="daily-countdown" data-countdown hidden></p>
      <p class="daily-more"><a data-unplayed hidden></a>
        <a href="/learn/${topic}/#try">Try it in the ${language[topic]} playground →</a></p>
      <div class="daily-remind" role="group" aria-labelledby="daily-remind-h">
        <h4 id="daily-remind-h">Get a daily reminder</h4>
        <p>Add the review to your calendar at a time that suits you. No sign-up, and you can delete it whenever you like.</p>
        <p class="daily-remind-row">
          <label>Every day at <input type="time" value="09:00" required data-remind-time></label>
          <a class="btn btn-small" target="_blank" rel="noopener" data-remind="google">Google Calendar</a>
          <a class="btn btn-small btn-ghost" data-remind="file">Apple, Outlook or other</a>
        </p>
        <p class="fine">Or <a href="${youtube}?sub_confirmation=1" target="_blank" rel="noopener">subscribe on YouTube</a> for our one-minute coding lessons.</p>
      </div>
      <div class="daily-share" role="group" aria-label="Share result">
        <h4>Challenge a friend</h4>
        <p class="daily-post" data-message></p>
        <button class="btn btn-small" type="button" data-copy>Copy result</button>
        <span class="fine" role="status" data-status></span>
        <div data-buttons></div>
      </div>
      <p class="fine" data-save></p>
    </section>
  </article>`;
}

export function dailyBody(review: Review, day: number, today: number, live: boolean, now: number, result: string): string {
  return `
<section class="section quiz daily" id="daily" data-day="${day}" data-today="${today}" data-now="${now}" data-live="${live}">
  <p class="kicker">Daily code review #${reviewNumber(day)} · <time datetime="${isoDay(day)}">${dateLabel(day)}</time></p>
  <h1>Does this AI’s code work?</h1>
  <p class="lede">Read what the code should do and what the AI wrote, then answer three quick questions. Some days there’s a mistake, and some days there isn’t.</p>
  ${result ? `<p class="daily-challenge">Shared result · <strong>${esc(result)}</strong> Your turn to try it.</p>` : ""}
  <div class="daily-week" hidden>
    <span class="daily-days" aria-hidden="true"></span><span data-progress></span>
  </div>
  <div class="quiz-on">${reviewCard(review)}</div>
  <nav class="daily-nav" aria-label="Choose a review">
    ${day > 0 ? `<a href="${reviewPath(day - 1)}">← Previous day</a>` : ""}
    <a href="/daily/archive/">Review archive</a>
    ${day < today ? `<a href="${reviewPath(day + 1)}">Next day →</a> <a href="/daily/">Today</a>` : ""}
  </nav>
  <p class="fine">New review at midnight Eastern time · Answers saved on this device · Sharing never reveals the answer</p>
  <p class="fine">We ran every version of this code, right and wrong, to get these answers. <a href="/about/#checks">How we check things</a></p>
</section>
<script src="/static/daily.js" defer></script>`;
}
