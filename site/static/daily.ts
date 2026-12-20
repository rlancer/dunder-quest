import { dayNumber, loadChoice, reviewIndex, saveChoice } from "./lessons/daily.ts";

const cards = [...document.querySelectorAll<HTMLElement>("#daily [data-review]")];
const cardFor = (day: number) => cards[reviewIndex(day, cards.length)];
const read = (day: number) => loadChoice(day, cardFor(day).dataset.review!);
const week = document.querySelector<HTMLElement>(".daily-week")!;
let today: number;
let midnight: number;

function showWeek(done: boolean): void {
  const days = week.querySelector(".daily-days")!;
  days.replaceChildren();
  let count = 0;
  for (let day = today - 6; day <= today; day++) {
    const tick = document.createElement("i");
    if (day === today ? done : read(day) !== null) {
      tick.className = "practiced";
      count++;
    }
    days.append(tick);
  }
  week.querySelector("[data-progress]")!.textContent = `Last 7 days · ${count} of 7 reviewed`;
  week.hidden = false;
}

function reveal(card: HTMLElement, choice: number, saved: boolean, focus: boolean): void {
  const correct = Number(card.dataset.answer);
  card.querySelectorAll("button").forEach((button, i) => {
    button.disabled = true;
    button.classList.toggle("quiz-right", i === correct);
    button.classList.toggle("quiz-wrong", i === choice && choice !== correct);
  });
  const result = card.querySelector<HTMLElement>(".daily-result")!;
  result.querySelector("h3")!.textContent = choice === correct
    ? "You called it." : `You chose ${"ABCD"[choice]}. The answer is ${"ABCD"[correct]}.`;
  result.querySelector("[data-save]")!.textContent = saved
    ? "Review complete. Come back tomorrow for another one."
    : "Review complete. This browser couldn’t save your answer.";
  result.hidden = false;
  showWeek(true);
  if (focus) result.focus();
}

function refresh(): void {
  const now = new Date();
  const day = dayNumber(now);
  const card = cardFor(day);
  if (day !== today) {
    today = day;
    for (const item of cards) item.hidden = item !== card;
    card.querySelector("[data-date]")!.textContent = now.toLocaleDateString("en", { month: "long", day: "numeric" });
    card.querySelector<HTMLElement>(".daily-result")!.hidden = true;
    card.querySelectorAll("button").forEach((button, i) => {
      button.disabled = false;
      button.classList.remove("quiz-right", "quiz-wrong");
      button.onclick = () => {
        if (dayNumber(new Date()) !== day) return refresh();
        const existing = read(day);
        const saved = existing !== null || saveChoice(day, card.dataset.review!, i);
        reveal(card, existing ?? i, saved, true);
      };
    });
  }
  const choice = read(day);
  if (choice !== null) reveal(card, choice, true, false);
  else showWeek(!card.querySelector<HTMLElement>(".daily-result")!.hidden);

  window.clearTimeout(midnight);
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  midnight = window.setTimeout(refresh, next.getTime() - now.getTime());
}

refresh();
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", event => {
  if (event.key?.startsWith("dq-daily:")) refresh();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
