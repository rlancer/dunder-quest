// The quizzes (/quiz/<slug>/, drawn by site/build.ts from content/quiz/*.json).
// The page is the whole quiz as a plain list, each answer behind a
// <details>, so it reads without a script; this turns it into a game: one
// question at a time, a choice is a button, the answer and why show at once,
// and at the end the score, its rank and a row of share buttons that link
// to /quiz/<slug>/<score>/, whose preview card shows the score.
//
// The best score is kept on this device only (localStorage), and shown on
// the quiz cards here and on /quiz/. Nothing is sent anywhere.

import { shareButtons } from "./social/share.ts";
import { wireShareRows } from "./social/ui.ts";

type Rank = { min: number; title: string; line: string };
type Saved = { best: number; last: number };

const KEY = (slug: string) => `dq-quiz:${slug}`;

function saved(slug: string): Saved | null {
  try {
    const raw = localStorage.getItem(KEY(slug));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(slug: string, score: number): Saved {
  const was = saved(slug);
  const now = { best: Math.max(score, was?.best ?? 0), last: score };
  try { localStorage.setItem(KEY(slug), JSON.stringify(now)); } catch { /* private mode: fine */ }
  return now;
}

/** "Your best: 8/10" on every quiz card the player has taken. */
function markCards(): void {
  for (const card of document.querySelectorAll<HTMLElement>("[data-quiz-card]")) {
    const was = saved(card.dataset.quizCard!);
    const best = card.querySelector<HTMLElement>(".quiz-card-best");
    if (was && best) {
      best.textContent = `Your best: ${was.best}/10`;
      best.hidden = false;
    }
  }
}

const LETTERS = "ABCD";

function quiz(root: HTMLElement): void {
  const slug = root.dataset.quiz!;
  const title = root.dataset.title!;
  const ranks: Rank[] = JSON.parse(root.dataset.ranks!);
  const items = [...root.querySelectorAll<HTMLLIElement>(".quiz-q")];
  const total = items.length;
  const start = root.querySelector<HTMLElement>(".quiz-start")!;
  const go = root.querySelector<HTMLButtonElement>(".quiz-go")!;
  const bestLabel = root.querySelector<HTMLElement>(".quiz-best")!;
  const bar = root.querySelector<HTMLElement>(".quiz-bar")!;
  const ticks = [...bar.querySelectorAll<HTMLElement>("i")];
  const end = root.querySelector<HTMLElement>(".quiz-end")!;
  let results: boolean[] = [];
  let at = 0;

  root.classList.add("quiz-on");
  start.hidden = false;
  const was = saved(slug);
  if (was) bestLabel.textContent = `Your best so far: ${was.best}/${total}`;

  // Each choice becomes a button with its letter; the answer's <details> waits until one is picked.
  items.forEach((item, i) => {
    const answer = Number(item.dataset.answer);
    const list = item.querySelector<HTMLOListElement>(".quiz-choices")!;
    const why = item.querySelector<HTMLDetailsElement>(".quiz-why")!;
    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn quiz-next";
    next.textContent = i === total - 1 ? "See your score" : "Next question";
    next.hidden = true;
    next.addEventListener("click", () => advance());
    why.after(next);
    const buttons = [...list.children].map((li, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "quiz-choice";
      b.innerHTML = `<span class="quiz-letter" aria-hidden="true">${LETTERS[k]}</span><span class="quiz-text"></span>`;
      b.querySelector(".quiz-text")!.textContent = li.textContent;
      b.setAttribute("aria-label", `${LETTERS[k]}: ${li.textContent}`);
      li.textContent = "";
      li.append(b);
      b.addEventListener("click", () => {
        if (item.classList.contains("quiz-done")) return;
        item.classList.add("quiz-done");
        const right = k === answer;
        results[i] = right;
        buttons.forEach((other, j) => {
          other.disabled = true;
          if (j === answer) other.classList.add("quiz-right");
        });
        if (!right) b.classList.add("quiz-wrong");
        ticks[i].className = right ? "quiz-tick-right" : "quiz-tick-wrong";
        why.querySelector("summary")!.textContent = right ? "Right!" : "Not quite";
        why.classList.add(right ? "quiz-why-right" : "quiz-why-wrong");
        why.open = true;
        next.hidden = false;
        next.focus({ preventScroll: true });
      });
      return b;
    });
  });

  function show(i: number): void {
    items.forEach((item, k) => (item.hidden = k !== i));
    ticks.forEach((tick, k) => tick.classList.toggle("quiz-tick-now", k === i));
    items[i].scrollIntoView({ block: "start", behavior: "smooth" });
    items[i].querySelector<HTMLButtonElement>(".quiz-choice")?.focus({ preventScroll: true });
  }

  function reset(): void {
    results = [];
    at = 0;
    for (const item of items) {
      item.classList.remove("quiz-done");
      for (const b of item.querySelectorAll<HTMLButtonElement>(".quiz-choice")) {
        b.disabled = false;
        b.classList.remove("quiz-right", "quiz-wrong");
      }
      const why = item.querySelector<HTMLDetailsElement>(".quiz-why")!;
      why.open = false;
      why.classList.remove("quiz-why-right", "quiz-why-wrong");
      item.querySelector<HTMLElement>(".quiz-next")!.hidden = true;
    }
    ticks.forEach((tick) => (tick.className = ""));
  }

  function begin(): void {
    reset();
    root.classList.add("quiz-playing");
    root.classList.remove("quiz-over");
    start.hidden = true;
    end.hidden = true;
    bar.hidden = false;
    show(0);
  }

  function advance(): void {
    if (at < total - 1) show(++at);
    else finish();
  }

  function finish(): void {
    const score = results.filter(Boolean).length;
    const rank = [...ranks].reverse().find((r) => score >= r.min)!;
    const was = saved(slug);
    const now = save(slug, score);
    const grid = results.map((r) => (r ? "🟩" : "🟥")).join("");
    const url = `${location.origin}/quiz/${slug}/${score}/`;
    const text = `${title}: ${score}/${total}, ${rank.title}. ${grid} Can you beat it?`;
    const better = was && score > was.best ? `A new best: up from ${was.best}.` : was ? `Your best is ${now.best}/${total}.` : "";
    end.innerHTML = `
      <p class="kicker">Your score</p>
      <p class="quiz-score"><b>${score}</b>/${total}</p>
      <p class="quiz-grid" aria-label="${score} right, ${total - score} wrong">${grid}</p>
      <h2 class="quiz-rank"></h2>
      <p class="quiz-rank-line"></p>
      <p class="fine quiz-better"></p>
      <p class="quiz-share-label">Share your score: the link shows it, and asks them to beat it.</p>
      ${shareButtons(text, url)}
      <div class="cta"><button type="button" class="btn quiz-again">Try again</button><button type="button" class="btn btn-ghost quiz-review">Go through the answers</button><a class="btn btn-ghost" href="../">Every quiz</a></div>`;
    end.querySelector(".quiz-rank")!.textContent = rank.title;
    end.querySelector(".quiz-rank-line")!.textContent = rank.line;
    end.querySelector(".quiz-better")!.textContent = better;
    end.querySelector(".quiz-again")!.addEventListener("click", begin);
    end.querySelector(".quiz-review")!.addEventListener("click", review);
    wireShareRows(end);
    items.forEach((item) => (item.hidden = true));
    ticks.forEach((tick) => tick.classList.remove("quiz-tick-now"));
    root.classList.add("quiz-over");
    end.hidden = false;
    end.scrollIntoView({ block: "start", behavior: "smooth" });
    end.tabIndex = -1;
    end.focus({ preventScroll: true });
    markCards();
  }

  /** Every question at once, as answered, under the score. */
  function review(): void {
    root.classList.remove("quiz-playing");
    items.forEach((item) => {
      item.hidden = false;
      item.querySelector<HTMLElement>(".quiz-next")!.hidden = true;
    });
    items[0].scrollIntoView({ block: "start", behavior: "smooth" });
  }

  go.addEventListener("click", begin);

  // A to D (or 1 to 4) picks, Enter goes on.
  document.addEventListener("keydown", (e) => {
    if (!root.classList.contains("quiz-playing") || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const item = items[at];
    if (!item || item.hidden) return;
    const k = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
    const choices = item.querySelectorAll<HTMLButtonElement>(".quiz-choice");
    if (k >= 0 && k < choices.length && !item.classList.contains("quiz-done")) {
      e.preventDefault();
      choices[k].click();
    }
  });
}

const root = document.querySelector<HTMLElement>("[data-quiz]");
if (root) quiz(root);
markCards();
