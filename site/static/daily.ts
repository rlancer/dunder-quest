import { releaseDay, reviewPath } from "../../content/daily/calendar.ts";
import { loadChoice, saveChoice } from "./lessons/daily.ts";
import { shareButtons } from "./social/share.ts";
import { copyText, wireShareRows } from "./social/ui.ts";

const root = document.querySelector<HTMLElement>("#daily")!;
const day = Number(root.dataset.day);
const today = Number(root.dataset.today);
const card = root.querySelector<HTMLElement>("[data-review]")!;
const id = card.dataset.review!;
const result = card.querySelector<HTMLElement>(".daily-result")!;
const buttons = card.querySelectorAll<HTMLButtonElement>(".quiz-choice");

function showWeek(): void {
  const week = root.querySelector<HTMLElement>(".daily-week")!;
  const days = week.querySelector(".daily-days")!;
  days.replaceChildren();
  let count = 0;
  for (let d = today - 6; d <= today; d++) {
    const tick = document.createElement("i");
    if (d === day ? !result.hidden : d >= 0 && loadChoice(d) !== null) {
      tick.className = "practiced";
      count++;
    }
    days.append(tick);
  }
  week.querySelector("[data-progress]")!.textContent = `Last 7 days · ${count} of 7 reviewed`;
  week.hidden = false;
}

function share(correct: boolean): void {
  const date = root.querySelector("time")!.textContent;
  const language = card.querySelector(".quiz-n")!.textContent;
  const text = `Dunder Quest · ${language} code review for ${date} — ${correct ? "I got it right! 🟩" : "This one got me! 🟧"} Can you predict which test fails?`;
  const url = `${location.origin}${reviewPath(day)}${correct ? "solved" : "missed"}/`;
  result.querySelector("[data-message]")!.textContent = text;
  result.querySelector("[data-buttons]")!.innerHTML = shareButtons(text, url, {
    networks: ["linkedin", "x", "bluesky", "whatsapp", "email"],
  });
  wireShareRows(result);
  result.querySelector<HTMLButtonElement>("[data-copy]")!.onclick = async () => {
    const post = `${text} ${url}`;
    result.querySelector("[data-status]")!.textContent = await copyText(post) ? "Result and link copied!" : post;
  };
}

function reveal(choice: number, saved: boolean, focus: boolean): void {
  const correct = Number(card.dataset.answer);
  buttons.forEach((button, i) => {
    button.disabled = true;
    button.classList.toggle("quiz-right", i === correct);
    button.classList.toggle("quiz-wrong", i === choice && choice !== correct);
  });
  result.querySelector("h3")!.textContent = choice === correct
    ? "You called it." : `You chose ${"ABCD"[choice]}. The answer is ${"ABCD"[correct]}.`;
  result.querySelector("[data-save]")!.textContent = saved
    ? "Review complete. Saved on this device."
    : "Review complete. This browser couldn’t save your answer.";
  result.hidden = false;
  showWeek();
  share(choice === correct);
  if (focus) result.focus();
}

buttons.forEach((button, i) => {
  button.onclick = () => {
    const existing = loadChoice(day, id);
    const saved = existing !== null || saveChoice(day, id, i);
    reveal(existing ?? i, saved, true);
  };
});
card.querySelector<HTMLElement>(".quiz-choices")!.hidden = false;

// Only the live page rolls over. A dated link always stays on its own review.
// Estimate server time from elapsed time. The Worker decides what is public.
const offset = Number(root.dataset.now) - Date.now();
function refresh(): void {
  if (root.dataset.live === "true" && releaseDay(new Date(Date.now() + offset)) > today) {
    location.reload();
    return;
  }
  const choice = loadChoice(day, id);
  if (choice !== null && result.hidden) reveal(choice, true, false);
  else showWeek();
}
refresh();
if (root.dataset.live === "true") window.setInterval(refresh, 30000);
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", event => {
  if (event.key?.startsWith("dq-daily:")) refresh();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
