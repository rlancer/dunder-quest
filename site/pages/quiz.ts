// The quizzes at /quiz/: the index, each quiz, a page for every score, and
// their preview cards (content/quiz/ has the questions).

import { PLAYGROUND_TOPICS, gamePage } from "../static/social/bar.ts";
import { GAMES, type GameKey } from "../static/social/games.ts";
import { type TopicKey } from "../../content/topics.ts";
import { Pixels } from "../../deploy/src/png.ts";
import { THEMES } from "../../deploy/src/cards.ts";
import { QUESTIONS, type Quiz, loadQuizzes, quizWord, rankFor } from "../../content/quiz/quiz.ts";
import { SITE_PAGE, esc, page, topic } from "../lib.ts";

// The quizzes (content/quiz/<topic>.json; content/quiz/quiz.ts says what's in one
// and content/quiz/verify.ts holds every answer to the real tool). /quiz/ lists
// them, /quiz/<slug>/ is one quiz, played by static/quiz.ts, and
// /quiz/<slug>/<score>/ is the page a shared score links to, with a card of
// its own for the link preview, drawn here like the Worker's certificates.

export const QUIZ_DESC = "Ten-question quizzes on Python, JavaScript, Rust, Git, SQL, regex, the shell, HTTP, Docker and CSS, asked by the characters of the Dunder Quest games. Every answer is checked by running it.";
export let quizzesRead: Quiz[] | undefined;
export const allQuizzes = (): Quiz[] => (quizzesRead ??= loadQuizzes());
export const quizSlug = (quiz: Quiz) => quiz.key;
/** "Python", "the shell": what the quiz asks about, mid-sentence. */
export const quizTopic = (quiz: Quiz) => quiz.topic;
/** What the real tool is called in "every answer was checked by running it in ...". */
export const QUIZ_TOOL: Record<Quiz["tool"], string> = {
  python: "Python", node: "Node", rust: "rustc", git: "git", sqlite: "SQLite", bash: "bash",
  http: "a real HTTP server and fetch", docker: "Docker", chrome: "Chrome",
};

/** A quiz's card for link previews: its score and rank, or, with score null, the quiz itself. */
export async function quizPng(quiz: Quiz, score: number | null): Promise<Uint8Array> {
  const t = THEMES[quiz.game];
  const p = new Pixels(600, 315, t.bg);
  p.rect(12, 12, 576, 291, t.panel);
  p.frame(18, 18, 564, 279, 2, t.accent);
  p.text("DUNDER QUEST  •  QUIZ", 36, 32, t.muted, 1);
  p.text(quiz.title, 36, 52, t.title, p.fit(quiz.title, 528, 3));
  const big = score === null ? `?/${QUESTIONS}` : `${score}/${QUESTIONS}`;
  p.text(big, 36, 104, t.ink, 7);
  const x = 36 + p.measure(big, 7) + 28;
  const width = 564 - x;
  if (score === null) {
    p.wrap(`${QUESTIONS} questions, asked by ${quiz.host.name}. How many can you get?`, width, 2).slice(0, 4)
      .forEach((line, i) => p.text(line, x, 110 + i * 32, t.title, 2));
  } else {
    const rank = rankFor(quiz, score);
    p.text("RANK", x, 112, t.muted, 1);
    const scale = p.fit(rank.title, width, 3);
    p.wrap(rank.title, width, scale).slice(0, 3).forEach((line, i) => p.text(line, x, 132 + i * 16 * scale, t.title, scale));
  }
  // A square a question, filled for each one right.
  for (let i = 0; i < QUESTIONS; i++) {
    const sx = 36 + i * 26;
    if (score !== null && i < score) p.rect(sx, 232, 20, 20, t.seal);
    else p.frame(sx, 232, 20, 20, 2, t.muted);
  }
  if (score === null) p.text("Every answer checked by running it", 564, 236, t.ink, 1, "right");
  else p.text("Can you beat it?", 564, 230, t.ink, 2, "right");
  p.text(`dunderquest.com/quiz/${quizSlug(quiz)}/`, 300, 270, t.muted, 1, "center");
  return p.png(2);
}

/** "Take the Rust quiz", linking to the quiz on a game's topic, for its own page ("" if there's none). */
export function quizLink(key: GameKey, prefix: string, cls: string): string {
  const quiz = allQuizzes().find((q) => q.key === GAMES[key].topic);
  return quiz ? `<a class="${cls}" href="${prefix}quiz/${quizSlug(quiz)}/">Take the ${esc(quizWord(quiz))} quiz${cls.endsWith("-more") ? " →" : ""}</a>` : "";
}

/** /quiz/'s card: every subject, in the colours of its game. */
export async function quizIndexPng(quizzes: Quiz[]): Promise<Uint8Array> {
  const p = new Pixels(600, 315, "#15122a");
  p.rect(10, 10, 580, 295, "#232849");
  p.frame(14, 14, 572, 287, 2, "#4a4f86");
  p.text("DUNDER QUEST  •  QUIZZES", 32, 30, "#b0a9d0", 1);
  p.text("How good are you, really?", 32, 52, "#f4e4c4", p.fit("How good are you, really?", 536, 4));
  let x = 32;
  let y = 130;
  for (const quiz of quizzes) {
    const name = quizWord(quiz);
    const w = p.measure(name, 2) + 20;
    if (x + w > 568) { x = 32; y += 44; }
    p.rect(x, y, w, 36, "#15122a");
    p.frame(x, y, w, 36, 2, GAMES[quiz.game].accent);
    p.text(name, x + 10, y + 3, "#f4e4c4", 2);
    x += w + 10;
  }
  p.text(`${quizzes.length} quizzes  •  ${QUESTIONS} questions each  •  every answer checked by running it`, 300, 270, "#b0a9d0", 1, "center");
  return p.png(2);
}

/** A quiz's question, its code and its answers; the page works as a plain list without a script, with each answer behind a <details>. */
export function quizQuestion(quiz: Quiz, q: Quiz["questions"][number], i: number): string {
  const letters = "ABCD";
  const html = quiz.tool === "chrome" && q.run.html ? `<figure class="code"><figcaption>HTML</figcaption><pre><code>${esc(q.run.html.trim())}</code></pre></figure>` : "";
  const code = q.code ? `<figure class="code"><figcaption>${esc(q.lang ?? quiz.lang)}</figcaption><pre><code>${esc(q.code)}</code></pre></figure>` : "";
  // Choices that are output, word for word, are shown in the code face; choices in words aren't.
  const mono = q.run.out === undefined ? " quiz-mono" : "";
  const choices = q.choices.map((c) => `<li>${esc(c)}</li>`).join("");
  return `
    <li class="quiz-q" id="q${i + 1}" data-answer="${q.answer}">
      <p class="quiz-n">Question ${i + 1} of ${quiz.questions.length}</p>
      <h2>${esc(q.ask)}</h2>
      ${code}${html}
      <ol class="quiz-choices${mono}" type="A">${choices}</ol>
      <details class="quiz-why"><summary>Show the answer</summary><p><b>${letters[q.answer]}: ${esc(q.choices[q.answer])}.</b> ${esc(q.why)}</p></details>
    </li>`;
}

/** A card for each quiz, for /quiz/ and under each quiz. */
export function quizCards(quizzes: Quiz[], prefix: string): string {
  return quizzes.map((quiz) => `
    <li class="quiz-card" style="--accent:${GAMES[quiz.game].accent}" data-quiz-card="${quizSlug(quiz)}">
      <a href="${prefix}quiz/${quizSlug(quiz)}/"><img src="${prefix}static/img/${quiz.host.img}" alt="" loading="lazy">
        <span class="quiz-card-copy"><span class="kicker">${esc(GAMES[quiz.game].name)}</span><b>${esc(quiz.title)}</b><span class="quiz-card-host">Asked by ${esc(quiz.host.name)}</span><span class="quiz-card-best" hidden></span></span></a>
    </li>`).join("");
}

export function buildQuizIndex(quizzes: Quiz[], prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Quizzes</p>
  <h1>How good are you, really?</h1>
  <p class="daily-invite">Daily code review: <a href="${prefix}daily/">Would you merge today’s AI suggestion? →</a></p>
  <p class="lede">Ten questions on each thing our games teach, asked by their characters. Most are about the traps that catch people out, so a good score is harder than it looks. Every answer was checked by running the code in the real thing, from Python and rustc to git, SQLite, bash, Docker and Chrome. When you're done, share your score and see if your friends can beat it.</p>
  <ul class="quiz-cards">${quizCards(quizzes, prefix)}
  </ul>
  <p class="fine">No sign-up, and nothing you answer leaves your browser: your best score is kept on this device only.</p>
</section>`;
  return page("Quizzes", body, prefix, {
    description: QUIZ_DESC, path: "quiz/", active: "quiz/", ...SITE_PAGE, social: true, image: "quiz/index.png",
    imageAlt: "Dunder Quest quizzes: how good are you, really? Python, JavaScript, Rust, Git, SQL, regex, the shell, HTTP, Docker and CSS.",
    fullTitle: "Programming quizzes: Python, JavaScript, Rust, Git, SQL and more · Dunder Quest",
    scripts: `<script src="${prefix}static/quiz.js" defer></script>`,
  });
}

export function buildQuiz(quiz: Quiz, quizzes: Quiz[], prefix: string): string {
  const game = GAMES[quiz.game];
  const slug = quizSlug(quiz);
  const ranks = JSON.stringify(quiz.ranks.map((r) => ({ min: r.min, title: r.title, line: r.line })));
  const others = quizzes.filter((q) => q !== quiz);
  const hasPlay = PLAYGROUND_TOPICS.has(quiz.key as TopicKey);
  const body = `
<section class="section quiz" id="quiz" style="--accent:${game.accent}" data-quiz="${slug}" data-title="${esc(quiz.title)}" data-ranks="${esc(ranks)}">
  <div class="quiz-head">
    <img class="quiz-host" src="${prefix}static/img/${quiz.host.img}" alt="${esc(quiz.host.name)}">
    <div class="quiz-intro">
      <p class="kicker">Quiz · <a href="${prefix}learn/${slug}/">${esc(quizTopic(quiz))}</a> · from <a href="${gamePage(quiz.game, prefix)}">${esc(game.name)}</a></p>
      <h1>${esc(quiz.title)}</h1>
      <p class="quiz-blurb"><b>${esc(quiz.host.name)}:</b> “${esc(quiz.blurb)}”</p>
      <p class="fine">${quiz.questions.length} questions, about three minutes. Every answer was checked by running the code in ${QUIZ_TOOL[quiz.tool]}.</p>
      <p class="quiz-start" hidden><button type="button" class="btn quiz-go">Start the quiz</button><span class="quiz-best"></span></p>
    </div>
  </div>
  <div class="quiz-bar" hidden aria-hidden="true">${quiz.questions.map(() => "<i></i>").join("")}</div>
  <ol class="quiz-qs">${quiz.questions.map((q, i) => quizQuestion(quiz, q, i)).join("")}
  </ol>
  <div class="quiz-end" hidden></div>
</section>

<section class="section quiz-more" aria-labelledby="quiz-learn-h">
  <div class="quiz-learn" style="--accent:${game.accent}">
    <img src="${prefix}static/img/og/${game.og}" alt="" width="1200" height="630" loading="lazy">
    <div>
      <p class="kicker">Learn ${esc(topic(quiz.game))} properly</p>
      <h2 id="quiz-learn-h">Play ${esc(game.name)}</h2>
      <p>${GAMES[quiz.game].home.hook}</p>
      <div class="cta"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${prefix}learn/${slug}/">${hasPlay ? "Playground &amp; lessons" : "Topic hub &amp; Shorts"}</a><a class="btn btn-ghost" href="${gamePage(quiz.game, prefix)}">${esc(GAMES[quiz.game].home.more)}</a></div>
    </div>
  </div>
  <h2>More quizzes</h2>
  <ul class="quiz-cards">${quizCards(others, prefix)}
  </ul>
</section>`;
  return page(quiz.title, body, prefix, {
    description: `${quiz.questions.length} questions on ${quizTopic(quiz)}, asked by ${quiz.host.name} from ${game.name}. Mostly the traps that catch people out, and every answer checked in ${QUIZ_TOOL[quiz.tool]}. How many can you get?`,
    path: `quiz/${slug}/`, active: "quiz/", ...SITE_PAGE, social: true, image: `quiz/${slug}.png`,
    imageAlt: `${quiz.title}: ${quiz.questions.length} questions from ${game.name}. How many can you get?`,
    fullTitle: `${quiz.title}: ${quiz.questions.length} questions on ${quizTopic(quiz)} · Dunder Quest`,
    scripts: `<script src="${prefix}static/quiz.js" defer></script>`,
  });
}

/** /quiz/<slug>/<score>/: where a shared score lands, with its own preview card. Kept out of search: it's the same page eleven times. */
export function buildQuizScore(quiz: Quiz, score: number, prefix: string): string {
  const game = GAMES[quiz.game];
  const slug = quizSlug(quiz);
  const rank = rankFor(quiz, score);
  const body = `
<section class="section page-head quiz-shared" style="--accent:${game.accent}">
  <p class="kicker">A shared score</p>
  <h1>${score} out of ${QUESTIONS} on ${esc(quiz.title.replace(/^The /, "the "))}</h1>
  <img class="quiz-shared-card" src="${prefix}static/img/og/quiz/${slug}-${score}.png" alt="" width="1200" height="630">
  <p class="lede">Rank: <b>${esc(rank.title)}</b>. ${esc(rank.line)}</p>
  <p class="lede">${QUESTIONS} questions on ${esc(quizTopic(quiz))}, asked by ${esc(quiz.host.name)} from ${esc(game.name)}. Can you beat it?</p>
  <div class="cta"><a class="btn" href="${prefix}quiz/${slug}/">Take ${esc(quiz.title.replace(/^The /, "the "))}</a><a class="btn btn-ghost" href="${prefix}quiz/">Every quiz</a></div>
</section>`;
  return page(`${score}/${QUESTIONS} on ${quiz.title.replace(/^The /, "the ")}`, body, prefix, {
    description: `${rank.title}: ${score} out of ${QUESTIONS} on ${quiz.title.replace(/^The /, "the ")}, from ${game.name}. Can you beat it?`,
    path: `quiz/${slug}/${score}/`, ...SITE_PAGE, social: true, noindex: true, image: `quiz/${slug}-${score}.png`,
    imageAlt: `${score} out of ${QUESTIONS} on ${quiz.title}. Rank: ${rank.title}.`,
  });
}
