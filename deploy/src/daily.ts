import { dateLabel, isoDay, publishedDay, releaseDay, reviewNumber, reviewPath } from "../../content/daily/calendar";
import { reminderFile, reminderTime } from "../../content/daily/reminder";
import { reviews } from "../../content/daily/reviews";
import { dailyBody, language } from "../../site/pages/daily";
import { esc, html, png, shell } from "./pages";
import { Pixels } from "./png";

// A shared link ends in how its three questions went, "1" for right ("101").
// Links from before there were three say only "solved" or "missed".
function resultLine(outcome: string): string {
  if (outcome === "solved") return "I got it right!";
  if (outcome === "missed") return "This one got me!";
  return /^[01]{3}$/.test(outcome) ? `I got ${outcome.replaceAll("0", "").length} out of 3.` : "";
}

const reviewFor = (day: number) => reviews[day % reviews.length];

function unavailable(): Response {
  return html('<p>No review is available for this date. <a href="/daily/">Open today’s review</a></p>', 404, "no-store");
}

// Page backwards in groups of 30. The cursor is the last date on the
// preceding page, so a new release won't shift any existing page.
function archive(url: URL, today: number): Response {
  const before = url.searchParams.get("before");
  const end = before === null ? today : publishedDay(before, today);
  if (end === null || end <= 0 && before !== null) return unavailable();
  const last = before === null ? end : end - 1;
  const first = Math.max(0, last - 29);
  const rows = [];
  for (let day = last; day >= first; day--) {
    const review = reviewFor(day);
    rows.push(`<li><a href="${reviewPath(day)}" data-day="${day}">
      <b>#${reviewNumber(day)}</b><time datetime="${isoDay(day)}">${dateLabel(day)}</time>
      <strong>${esc(review.title)}</strong><span>${language[review.topic]}</span><em data-result></em></a></li>`);
  }
  const body = `<section class="section quiz daily">
    <p class="kicker"><a href="/daily/">← Today’s review</a></p>
    <h1>Code review archive</h1>
    <p class="lede">Pick a date to try that day’s challenge. A new review opens at midnight Eastern time.</p>
    <p class="daily-totals" data-totals hidden></p>
    <ul class="daily-archive" data-today="${today}">${rows.join("")}</ul>
    <nav class="daily-nav" aria-label="Archive pages">
      ${first > 0 ? `<a href="/daily/archive/?before=${isoDay(first)}">← Older reviews</a>` : ""}
      ${last < today ? '<a href="/daily/archive/">Most recent reviews →</a>' : ""}
    </nav>
  </section>
  <script src="/static/daily-archive.js" defer></script>`;
  return html(shell(url.origin, {
    title: "Code review archive · Dunder Quest", description: "Practice with past daily code reviews.",
    url: url.href, image: url.origin + "/static/img/og/home.png", imageAlt: "Dunder Quest",
  }, body), 200, "no-store");
}

async function preview(day: number, outcome: string): Promise<Response> {
  const p = new Pixels(600, 315, "#111216");
  const marks = /^[01]{3}$/.test(outcome) ? [...outcome] : [];
  const good = outcome === "solved" || outcome === "111";
  const accent = good ? "#3de092" : outcome === "review" ? "#58b8ff" : "#ffc233";
  const headline = resultLine(outcome) || "Does this AI’s code work?";
  p.rect(12, 12, 576, 291, "#1b1e26");
  p.frame(17, 17, 566, 281, 2, accent);
  p.text(`DUNDER QUEST  /  DAILY CODE REVIEW #${reviewNumber(day)}`, 38, 35, accent, 2);
  p.text(dateLabel(day), 38, 72, "#f8f5ec", 2);
  p.text(headline, 38, 104, accent, p.fit(headline, 524, 4));
  ["CHECK", "CHOOSE", "PREDICT"].forEach((step, i) => {
    const x = 38 + i * 132;
    if (marks.length) p.rect(x, 168, 120, 30, marks[i] === "1" ? "#3de092" : "#ffc233");
    else p.frame(x, 168, 120, 30, 2, accent);
    p.text(step, x + 60, 174, marks.length ? "#111216" : "#f8f5ec", 1, "center");
  });
  p.text(`${language[reviewFor(day).topic]}  /  3 questions`, 38, 218, "#f8f5ec", 2);
  p.text(`dunderquest.com${reviewPath(day)}`, 38, 260, "#b9becb", 1);
  return png(await p.png());
}

export async function dailyResponse(url: URL, now: Date): Promise<Response> {
  const today = releaseDay(now);
  if (today < 0) return unavailable();
  const path = url.pathname.replace(/\/$/, "");
  if (path === "/daily/archive") return archive(url, today);

  if (path === "/daily/reminder.ics") {
    const at = reminderTime(url.searchParams.get("at"));
    if (!at) return unavailable();
    return new Response(reminderFile(url.origin, today, at, now), { headers: {
      "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store",
      "Content-Disposition": 'attachment; filename="daily-code-review.ics"',
    } });
  }

  // Validate the date before looking up any review, including image requests.
  const match = /^\/daily\/(\d{4}-\d{2}-\d{2})(?:\/(solved|missed|review|[01]{3})(\.png)?)?$/.exec(path);
  const live = path === "/daily";
  const day = live ? today : match && publishedDay(match[1], today);
  if (day === null) return unavailable();
  const outcome = match?.[2] ?? "review";
  if (match?.[3]) return preview(day, outcome);
  if (match?.[2] === "review") return unavailable();

  const review = reviewFor(day);
  const title = `Daily code review #${reviewNumber(day)}, ${dateLabel(day)}`;
  const result = resultLine(outcome);
  const base = url.origin + reviewPath(day);
  const meta = {
    title: `${result ? result + " " : ""}${title} · Dunder Quest`,
    description: `Does this AI’s ${language[review.topic]} code work? Find its mistake, if there is one, in three quick questions.`,
    url: base + (result ? outcome + "/" : ""),
    image: base + outcome + ".png",
    imageAlt: `${title} · ${language[review.topic]} · ${result || "Does this AI’s code work?"}`,
  };
  const body = dailyBody(review, day, today, live, now.getTime(), result);
  const response = html(shell(url.origin, meta, body), 200, "no-store");
  if (result) response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
