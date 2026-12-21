// What this device remembers about the daily reviews. One key per published
// date, so playing an old review can't overwrite today's. An entry from before
// reviews had three questions holds only `choice`, the answer to the first.
export const QUESTIONS = 3;

export type Play = {
  /** The option picked for each question answered so far, one to three of them. */
  picks: number[];
  /** Which of those were right, as "1" and "0". Empty in an old entry. */
  marks: string;
  /** The release day it was started on. A streak counts only same-day plays. */
  on: number;
};

export type Stats = { played: number; perfect: number; streak: number; best: number };

const key = (day: number) => `dq-daily:${day}`;
const isPick = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 3;

export function loadPlay(day: number, id?: string): Play | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key(day)) ?? "null");
    if (entry?.day !== day || (id !== undefined && entry.id !== id)) return null;
    const picks: unknown = entry.picks ?? [entry.choice];
    if (!Array.isArray(picks) || !picks.length || picks.length > QUESTIONS || !picks.every(isPick)) return null;
    const marks = typeof entry.marks === "string" && /^[01]+$/.test(entry.marks) && entry.marks.length === picks.length
      ? entry.marks : "";
    return { picks, marks, on: Number.isInteger(entry.on) ? entry.on : day };
  } catch { /* Malformed data or storage disabled. */ }
  return null;
}

export function savePlay(day: number, id: string, play: Play): boolean {
  try {
    // `choice` keeps a page cached from before the three questions working.
    localStorage.setItem(key(day), JSON.stringify({ day, id, choice: play.picks[0], ...play }));
    return true;
  } catch {
    return false;
  }
}

/** Streaks and totals up to `today`. Not having played today yet doesn't end a streak. */
export function dailyStats(today: number, load: (day: number) => Play | null = loadPlay): Stats {
  const stats: Stats = { played: 0, perfect: 0, streak: 0, best: 0 };
  let run = 0;
  for (let day = 0; day <= today; day++) {
    const play = load(day);
    if (play) stats.played++;
    if (play?.marks === "1".repeat(QUESTIONS)) stats.perfect++;
    if (play?.on === day) run++;
    else if (day < today) run = 0;
    stats.best = Math.max(stats.best, run);
  }
  stats.streak = run;
  return stats;
}

/** The newest review this device hasn't started, other than `except`. */
export function unplayedDay(today: number, except: number, load: (day: number) => Play | null = loadPlay): number | null {
  for (let day = today; day >= 0; day--) if (day !== except && !load(day)) return day;
  return null;
}
