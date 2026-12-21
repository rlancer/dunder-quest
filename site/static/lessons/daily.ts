// One key per published date so playing an old review can't overwrite today.
// Days 0 through 6 keep the launch week's original storage keys.
const key = (day: number) => `dq-daily:${day}`;

export function loadChoice(day: number, id?: string): number | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key(day)) ?? "null");
    if (entry?.day === day && (id === undefined || entry.id === id) && Number.isInteger(entry.choice)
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
