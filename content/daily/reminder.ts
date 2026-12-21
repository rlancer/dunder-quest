// The daily calendar event behind "Get a reminder". Its time has no time zone,
// so it stays at the hour the player picked wherever they are. The first one is
// the day after the review they've just played.
import { isoDay } from "./calendar.ts";

const TITLE = "Daily code review";
const NOTE = "Does today's AI code work? Three quick questions:";
const MINUTES = 5;

/** "HH:MM" from a time box or a link, or null if it isn't a time. */
export function reminderTime(at: string | null): string | null {
  return at !== null && /^([01]\d|2[0-3]):[0-5]\d$/.test(at) ? at : null;
}

const stamp = (date: Date) => date.toISOString().slice(0, 19).replace(/[-:]/g, "");
const start = (today: number, at: string) => new Date(`${isoDay(today + 1)}T${at}:00Z`);

/** Google Calendar's own "add event" page, filled in. Nothing is saved until the player saves it there. */
export function googleReminder(origin: string, today: number, at: string): string {
  const from = start(today, at);
  const to = new Date(from.getTime() + MINUTES * 60000);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: TITLE, details: `${NOTE} ${origin}/daily/`,
    dates: `${stamp(from)}/${stamp(to)}`, recur: "RRULE:FREQ=DAILY",
  })}`;
}

/** The same event as a file, for Apple Calendar, Outlook and the rest. */
export function reminderFile(origin: string, today: number, at: string, now: Date): string {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dunder Quest//Daily code review//EN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:daily-code-review@dunderquest.com", // the same every time, so adding it twice needn't make two
    `DTSTAMP:${stamp(now)}Z`, `DTSTART:${stamp(start(today, at))}`, `DURATION:PT${MINUTES}M`, "RRULE:FREQ=DAILY",
    `SUMMARY:${TITLE}`, `DESCRIPTION:${NOTE}\\n${origin}/daily/`, `URL:${origin}/daily/`, "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${TITLE}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(line => line.replace(/.{74}(?=.)/g, "$&\r\n ")).join("\r\n"); // no line over 75 characters
}
