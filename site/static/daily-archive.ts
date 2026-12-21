// Shows this device's own results beside the dates in the review archive.
import { dailyStats, loadPlay, QUESTIONS } from "./lessons/daily.ts";

const list = document.querySelector<HTMLElement>(".daily-archive")!;

function show(): void {
  for (const row of list.querySelectorAll<HTMLElement>("[data-day]")) {
    const play = loadPlay(Number(row.dataset.day));
    const box = row.querySelector<HTMLElement>("[data-result]")!;
    const right = play ? [...play.marks].filter(m => m === "1").length : 0;
    box.textContent = !play ? "Not played" : play.picks.length < QUESTIONS ? "In progress"
      : `${[...play.marks].map(m => m === "1" ? "🟩" : "🟧").join("")} ${right}/${QUESTIONS}`;
  }
  const { played, perfect, streak, best } = dailyStats(Number(list.dataset.today));
  const totals = document.querySelector<HTMLElement>("[data-totals]")!;
  totals.textContent = `Played ${played} · Perfect ${perfect} · Streak ${streak} · Best ${best}`;
  totals.hidden = played === 0;
}
show();
window.addEventListener("pageshow", show);
