// The server sets the release boundary. Day zero is the first review, and
// arithmetic on calendar labels (UTC) avoids 23/25 hour Eastern days.
const launch = Date.UTC(2026, 11, 20);
const msPerDay = 86400000;
const eastern = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});

export function releaseDay(now: Date): number {
  const [month, date, year] = eastern.format(now).split("/").map(Number);
  return (Date.UTC(year, month - 1, date) - launch) / msPerDay;
}

export function isoDay(day: number): string {
  return new Date(launch + day * msPerDay).toISOString().slice(0, 10);
}

export function publishedDay(iso: string, today: number): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const day = (Date.parse(iso) - launch) / msPerDay;
  return day >= 0 && day <= today && isoDay(day) === iso ? day : null;
}

export function dateLabel(day: number): string {
  return new Date(launch + day * msPerDay).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

export const reviewPath = (day: number) => `/daily/${isoDay(day)}/`;

/** The number players see: the first review is #1. */
export const reviewNumber = (day: number) => day + 1;

/** When the review after `now`'s opens: midnight Eastern, at whichever offset is in force then. */
export function nextRelease(now: Date): Date {
  const next = releaseDay(now) + 1;
  const utcMidnight = launch + next * msPerDay;
  const edt = new Date(utcMidnight + 4 * 3600000);
  return releaseDay(edt) === next ? edt : new Date(utcMidnight + 5 * 3600000);
}
