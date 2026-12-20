// Count local calendar days, including 23- and 25-hour days.
export function dayNumber(date: Date): number {
  return (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 11, 20)) / 86400000;
}

export function reviewIndex(day: number, count: number): number {
  return ((day % count) + count) % count;
}

// Rotate seven slots. A different review or a new cycle starts unanswered.
const key = (day: number) => `dq-daily:${reviewIndex(day, 7)}`;

export function loadChoice(day: number, id: string): number | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key(day)) ?? "null");
    if (entry?.day === day && entry.id === id && Number.isInteger(entry.choice)
      && entry.choice >= 0 && entry.choice <= 3) return entry.choice;
  } catch { /* Malformed data or storage disabled. */ }
  return null;
}

export function saveChoice(day: number, id: string, choice: number): boolean {
  try {
    localStorage.setItem(key(day), JSON.stringify({ day, id, choice }));
    return true;
  } catch {
    return false;
  }
}
