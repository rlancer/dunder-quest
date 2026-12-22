import { nextRelease, releaseDay, reviewNumber, reviewPath } from "../../content/daily/calendar.ts";
import { googleReminder, reminderTime } from "../../content/daily/reminder.ts";
import { dailyStats, loadPlay, type Play, QUESTIONS, savePlay, unplayedDay } from "./lessons/daily.ts";
import { shareButtons } from "./social/share.ts";
import { copyText, wireShareRows } from "./social/ui.ts";

const root = document.querySelector<HTMLElement>("#daily")!;
const day = Number(root.dataset.day);
const today = Number(root.dataset.today);
const live = root.dataset.live === "true";
const card = root.querySelector<HTMLElement>("[data-review]")!;
const id = card.dataset.review!;
const answers = card.dataset.answers!.split(",").map(Number);
const questions = [...card.querySelectorAll<HTMLElement>(".daily-step")];
const track = card.querySelector<HTMLElement>(".daily-track")!;
const end = card.querySelector<HTMLElement>(".daily-end")!;
const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;

// Estimate server time from elapsed time. The Worker decides what is public.
const offset = Number(root.dataset.now) - Date.now();
const serverNow = () => new Date(Date.now() + offset);

let play: Play = { picks: [], marks: "", on: today };
let saved = true;
const marksOf = (picks: number[]) => picks.map((pick, i) => pick === answers[i] ? "1" : "0").join("");
// Keeps this page's round in the totals when the browser couldn't store it.
const load = (d: number) => d === day && play.picks.length ? play : loadPlay(d);

function showWeek(): void {
  const days = find(".daily-days");
  days.replaceChildren();
  for (let d = today - 6; d <= today; d++) {
    const tick = document.createElement("i");
    if (d >= 0 && load(d)) tick.className = "practiced";
    days.append(tick);
  }
  const { streak } = dailyStats(today, load);
  find("[data-progress]").textContent = !streak ? "Play today to start a streak"
    : `🔥 ${streak}-day streak${load(today)?.on === today ? "" : " · play today to keep it"}`;
  find(".daily-week").hidden = false;
}

/** Marks a question's options and opens what it reveals. */
function reveal(n: number): void {
  const pick = play.picks[n];
  const right = answers[n];
  const box = questions[n];
  box.querySelectorAll<HTMLButtonElement>(".quiz-choice").forEach((button, i) => {
    button.disabled = true;
    button.classList.toggle("quiz-right", i === right);
    button.classList.toggle("quiz-wrong", i === pick && pick !== right);
  });
  for (const note of box.querySelectorAll<HTMLElement>(".daily-note")) note.hidden = false;
  const panel = box.querySelector<HTMLElement>(".daily-reveal")!;
  panel.classList.toggle("daily-missed", pick !== right);
  panel.querySelector("h4")!.textContent = pick === right
    ? "Correct." : `You chose ${"ABCD"[pick]}. The answer is ${"ABCD"[right]}.`;
  panel.hidden = false;
}

function showEnd(): void {
  const squares = [...play.marks].map(m => m === "1" ? "🟩" : "🟧").join("");
  const score = [...play.marks].filter(m => m === "1").length;
  find(".daily-squares").textContent = squares;
  find("#daily-score").textContent = `${score} out of ${QUESTIONS}`;
  find("[data-rank]").textContent = [
    "A tough one. The explanations above are worth a second read.",
    "One right. The next review is a fresh start.",
    "Nearly. Only one slipped past you.",
    "Perfect. Nothing got past you.",
  ][score];
  const stats = dailyStats(today, load);
  for (const box of end.querySelectorAll<HTMLElement>("[data-stat]")) {
    box.textContent = String(stats[box.dataset.stat as keyof typeof stats]);
  }

  const more = find<HTMLAnchorElement>("[data-unplayed]");
  const other = unplayedDay(today, day, load);
  more.hidden = other === null;
  if (other !== null) {
    more.href = other === today ? "/daily/" : reviewPath(other);
    more.textContent = other === today ? "Play today’s review →" : `Play review #${reviewNumber(other)} next →`;
  }

  const language = card.querySelector(".quiz-n")!.textContent;
  const streak = day === today && stats.streak > 1 ? ` · 🔥 ${stats.streak}-day streak` : "";
  const text = `Dunder Quest Daily #${reviewNumber(day)} · ${language}\n${squares} ${score}/${QUESTIONS}${streak}\nDoes this AI’s code work?`;
  const url = `${location.origin}${reviewPath(day)}${play.marks}/`;
  find("[data-message]").textContent = text;
  find("[data-buttons]").innerHTML = shareButtons(text, url, { networks: ["linkedin", "x", "bluesky", "whatsapp", "email"] });
  wireShareRows(end);
  find<HTMLButtonElement>("[data-copy]").onclick = async () => {
    const post = `${text}\n${url}`;
    find("[data-status]").textContent = await copyText(post) ? "Result and link copied!" : post;
  };
  find("[data-save]").textContent = saved ? "Saved on this device." : "This browser couldn’t save your answers.";
  showReminder();
  end.hidden = false;
  tick();
}

/** Points the calendar buttons at the time in the box, or at the last good one while it's being typed. */
function showReminder(): void {
  const at = reminderTime(find<HTMLInputElement>("[data-remind-time]").value);
  if (!at) return;
  const from = releaseDay(serverNow());
  find<HTMLAnchorElement>('[data-remind="google"]').href = googleReminder(location.origin, from, at);
  find<HTMLAnchorElement>('[data-remind="file"]').href = `/daily/reminder.ics?at=${at}`;
}
find("[data-remind-time]").addEventListener("input", showReminder);

/** Draws everything answered so far, and the next question. */
function render(): void {
  const done = play.picks.length;
  play.picks.forEach((_, n) => reveal(n));
  questions.forEach((box, n) => { box.hidden = n > done; });
  [...track.children].forEach((item, n) => {
    item.className = n < done ? (play.marks[n] === "1" ? "daily-hit" : "daily-miss") : "";
    if (n === done) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  track.hidden = false;
  showWeek();
  if (done === QUESTIONS) showEnd();
}

/** Takes up a round saved here before, or further along in another tab. */
function resume(): void {
  const stored = loadPlay(day, id);
  if (stored && stored.picks.length > play.picks.length) {
    play = { ...stored, marks: marksOf(stored.picks) };
    // An entry from before there were marks gets them, for the archive.
    if (!stored.marks) saved = savePlay(day, id, play);
  }
}

questions.forEach((box, n) => {
  box.querySelectorAll<HTMLButtonElement>(".quiz-choice").forEach((button, i) => {
    button.onclick = () => {
      resume();
      if (play.picks.length === n) {
        const picks = [...play.picks, i];
        play = { picks, marks: marksOf(picks), on: n === 0 ? releaseDay(serverNow()) : play.on };
        saved = savePlay(day, id, play);
      }
      render();
      box.querySelector<HTMLElement>(".daily-reveal")!.focus();
    };
  });
});

function tick(): void {
  const box = find("[data-countdown]");
  box.hidden = day !== today || end.hidden;
  if (box.hidden) return;
  const now = serverNow();
  if (releaseDay(now) > today) {
    if (!box.querySelector("a")) box.innerHTML = '<a href="/daily/">The next review is open. Play it →</a>';
    return;
  }
  const seconds = Math.max(0, Math.ceil((nextRelease(now).getTime() - now.getTime()) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  box.textContent = `Next review in ${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
}

// Only the live page rolls over: a dated link always stays on its own review.
// It never reloads under someone partway through, or reading their result,
// but does when they come back to a finished one.
function refresh(returning: boolean): void {
  resume();
  const done = play.picks.length;
  if (live && releaseDay(serverNow()) > today && (done === 0 || returning && done === QUESTIONS)) {
    location.reload();
    return;
  }
  render();
}
refresh(false);
window.setInterval(tick, 1000);
if (live) {
  window.setInterval(() => {
    if (!play.picks.length && releaseDay(serverNow()) > today) location.reload();
  }, 30000);
}
window.addEventListener("pageshow", event => { if (event.persisted) refresh(true); });
window.addEventListener("storage", event => {
  if (event.key?.startsWith("dq-daily:")) refresh(false);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh(true);
});
