import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { reviews, type Review } from "../../content/daily/reviews.ts";
import { dailyStats, loadPlay, type Play, savePlay, unplayedDay } from "../static/lessons/daily.ts";
import { isoDay, nextRelease, releaseDay, reviewPath } from "../../content/daily/calendar.ts";
import { dailyResponse } from "../../deploy/src/daily.ts";
import { literal, reviewCard, round, youtube } from "./daily.ts";
import { googleReminder, reminderTime } from "../../content/daily/reminder.ts";
import { buildSearchIndex } from "./search.ts";

// Only run trusted, checked-in snippets, never player input. Use the exact
// expressions and SQL rows that appear on the buttons.
function run(review: Review, code: string, inputs = review.tests.map(([input]) => input)) {
  if (review.topic === "javascript") {
    return inputs.map(input => new Function(`${code}\nreturn (${input})`)());
  }
  if (review.topic === "python") {
    const source = `import json\n${code}\nprint(json.dumps([${inputs.join(", ")}]))`;
    const result = Bun.spawnSync([process.env.JSONSCHEMA_PYTHON || "python3", "-c", source]);
    if (!result.success) throw new Error(result.stderr.toString());
    return JSON.parse(result.stdout.toString());
  }
  const db = new Database(":memory:");
  try {
    return inputs.map(rows => {
      const result = db.query(`WITH ${review.table} AS (VALUES ${rows}) ${code}`).values();
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveLength(1);
      return result[0][0];
    });
  } finally {
    db.close();
  }
}

describe("daily code review", () => {
  const get = (path: string, at = "2026-12-22T04:59:59Z") =>
    dailyResponse(new URL(path, "https://dunderquest.test"), new Date(at));
  for (const review of reviews) {
    test(review.id, () => {
      const expected = review.tests.map(t => t[1]);
      const actual = run(review, review.code);
      expect(actual).toEqual(review.tests.map(t => t[2] === undefined ? t[1] : t[2]));
      const failures = actual.flatMap((value: unknown, i: number) =>
        JSON.stringify(value) === JSON.stringify(expected[i]) ? [] : [i]);
      expect(failures).toHaveLength(review.fix ? 1 : 0);

      // Exactly one patch passes, and each wrong one fails first where, and how, the page says.
      const right = (review.fix ?? review.rewrite)!;
      expect(run(review, right)).toEqual(expected);
      for (const [code, at, returned] of review.wrong) {
        const got = run(review, code);
        expect(got.findIndex((value: unknown, i: number) => JSON.stringify(value) !== JSON.stringify(expected[i]))).toBe(at);
        expect(got[at]).toEqual(returned);
      }
      expect(new Set([review.code, right, ...review.wrong.map(w => w[0])]).size).toBe(4);

      // The extra input, on the version that passes (and on a suggestion that was right all along).
      const { input, answer, decoys } = review.next;
      expect(run(review, right, [input])).toEqual([answer]);
      if (!review.fix) expect(run(review, review.code, [input])).toEqual([answer]);
      expect(new Set([answer, ...decoys].map(v => JSON.stringify(v))).size).toBe(3);

      const { answers, patches, values } = round(review);
      expect(answers[0]).toBe(failures[0] ?? 3);
      expect(patches[answers[1]].code).toBe(right);
      expect(values[answers[2]]).toEqual(answer);
      const html = reviewCard(review);
      expect(html).toContain(`data-review="${review.id}" data-answers="${answers.join(",")}"`);
      expect(html.match(/class="quiz-choice"/g)).toHaveLength(10);
    });
  }

  test("the right option isn't always in the same place", () => {
    for (const n of [1, 2]) {
      const places = reviews.map(review => round(review).answers[n]);
      for (const at of [0, 1, 2]) expect(places.filter(p => p === at).length).toBeGreaterThanOrEqual(6);
    }
  });

  test("values are written the way their language writes them", () => {
    expect(literal("python", [true, null, "a"])).toBe('[True, None, "a"]');
    expect(literal("sql", null)).toBe("NULL");
    expect(literal("javascript", [false, null])).toBe("[false, null]");
  });

  test("the countdown ends exactly when the next review opens", () => {
    for (const at of ["2026-12-22T04:59:59Z", "2026-12-22T05:00:00Z", "2027-03-14T05:30:00Z", "2027-03-15T03:00:00Z", "2027-11-07T04:30:00Z", "2027-11-08T04:59:00Z"]) {
      const now = new Date(at);
      const next = nextRelease(now);
      expect(next.getTime()).toBeGreaterThan(now.getTime());
      expect(releaseDay(next)).toBe(releaseDay(now) + 1);
      expect(releaseDay(new Date(next.getTime() - 1))).toBe(releaseDay(now));
    }
  });

  test("each dated link survives rollover and appears once per cycle", async () => {
    expect(new Set(reviews.map(r => r.id)).size).toBe(reviews.length);
    expect(reviews.length).toBeGreaterThanOrEqual(30);
    expect(buildSearchIndex([], {}).filter(e => e.url === "/daily/")).toHaveLength(1);
    for (let day = 0; day <= reviews.length; day++) {
      const response = await get(reviewPath(day), "2027-12-01T12:00:00Z");
      const html = await response.text();
      expect(html.match(/data-review="/g)).toHaveLength(1);
      expect(html).toContain(`data-review="${reviews[day % reviews.length].id}"`);
      expect(html).toContain(`datetime="${isoDay(day)}"`);
    }
  });

  test("the server publishes one review at midnight Eastern, including daylight saving time", async () => {
    for (const midnight of ["2026-12-22T05:00:00Z", "2027-03-15T04:00:00Z", "2027-11-08T05:00:00Z"]) {
      const now = new Date(midnight);
      const before = new Date(now.getTime() - 1);
      expect(releaseDay(now)).toBe(releaseDay(before) + 1);
      const path = reviewPath(releaseDay(now));
      expect((await get(path, before.toISOString())).status).toBe(404);
      expect((await get(path, midnight)).status).toBe(200);
    }
    const html = await (await get("/daily/")).text();
    expect(html).toContain("<time datetime=\"2026-12-21\">December 21, 2026");
    expect(html).toContain("/daily/2026-12-20/");
    expect(html).not.toContain("Next day");
    expect(html).not.toContain(reviews[2].title);
    expect(html).not.toContain(reviews[2].code);
    expect(await (await get("/daily/2026-12-20/")).text()).toContain("Next day");
  });

  test("archive lists only released dates and bounds every route including previews", async () => {
    const archive = await (await get("/daily/archive/")).text();
    expect(archive).toContain("December 20, 2026");
    expect(archive).toContain("December 21, 2026");
    expect(archive).not.toContain("December 22, 2026");
    for (const date of ["2026-12-19", "2026-12-22", "2027-02-30", "nonsense"]) {
      for (const suffix of ["", "solved/", "missed/", "101/", "review.png", "solved.png", "missed.png", "101.png"]) {
        expect((await get(`/daily/${date}/${suffix}`)).status).toBe(404);
      }
      expect((await get(`/daily/archive/?before=${date}`)).status).toBe(404);
    }
    expect((await get("/daily/2027-02-30/", "2027-05-01T12:00:00Z")).status).toBe(404);
    const older = await (await get("/daily/archive/?before=2027-01-01", "2027-02-01T12:00:00Z")).text();
    expect(older).toContain("December 31, 2026");
    expect(older).not.toContain("January 1, 2027");
  });

  test("shared outcomes lead to the same playable question with spoiler-free previews", async () => {
    for (const [outcome, line] of [["solved", "I got it right!"], ["missed", "This one got me!"], ["101", "I got 2 out of 3."], ["000", "I got 0 out of 3."]]) {
      const url = `/daily/2026-12-20/${outcome}`;
      const response = await get(url + "/");
      const html = await response.text();
      expect(response.headers.get("x-robots-tag")).toBe("noindex");
      expect(html).toContain('data-review="retries"');
      expect(html).toContain('aria-labelledby="daily-score" hidden');
      const head = html.split("</head>")[0];
      expect(head).toContain(line);
      expect(head).not.toContain("Test B");
      expect(head).toContain(`https://dunderquest.test${url}.png`);
      const image = await get(url + ".png");
      expect(image.headers.get("content-type")).toBe("image/png");
      const bytes = new DataView(await image.arrayBuffer());
      expect([bytes.getUint32(16), bytes.getUint32(20)]).toEqual([1200, 630]);
    }
    for (const bad of ["11", "1111", "102"]) expect((await get(`/daily/2026-12-20/${bad}/`)).status).toBe(404);
  });

  test("the reminder is one daily event from tomorrow, at the player's own time", async () => {
    const response = await get("/daily/reminder.ics?at=23:58");
    expect(response.headers.get("content-type")).toContain("text/calendar");
    const file = await response.text();
    const lines = file.split("\r\n");
    expect(file.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(75);
    // No Z and no TZID: the calendar's own time zone.
    for (const line of ["DTSTART:20261222T235800", "RRULE:FREQ=DAILY", "DTSTAMP:20261222T045959Z", "URL:https://dunderquest.test/daily/"]) {
      expect(lines).toContain(line);
    }
    const google = new URL(googleReminder("https://dunderquest.test", 1, "23:58")).searchParams;
    expect(google.get("dates")).toBe("20261222T235800/20261223T000300");
    expect(google.get("recur")).toBe("RRULE:FREQ=DAILY");
    expect(google.get("details")).toContain("https://dunderquest.test/daily/");
    for (const bad of ["", "?at=", "?at=24:00", "?at=9:00", "?at=09:00%0D%0AX:1"]) {
      expect((await get(`/daily/reminder.ics${bad}`)).status).toBe(404);
    }
    expect(reminderTime("09:00")).toBe("09:00");
    expect(await Bun.file(new URL("../lib.ts", import.meta.url)).text()).toContain(`CHANNEL = "${youtube}"`);
  });

  test("streaks count reviews played on their own day", () => {
    const on = (days: Record<number, Partial<Play>>) => (day: number) =>
      days[day] ? { picks: [0, 0, 0], marks: "111", on: day, ...days[day] } : null;
    expect(dailyStats(4, on({}))).toEqual({ played: 0, perfect: 0, streak: 0, best: 0 });
    expect(dailyStats(4, on({ 0: {}, 1: {}, 2: { marks: "110" }, 4: {} }))).toEqual({ played: 4, perfect: 3, streak: 1, best: 3 });
    // Today still to play: yesterday's streak stands.
    expect(dailyStats(3, on({ 1: {}, 2: {} })).streak).toBe(2);
    expect(dailyStats(4, on({ 1: {}, 2: {} })).streak).toBe(0);
    // Catching up from the archive counts as played, but not towards a streak.
    expect(dailyStats(3, on({ 1: {}, 2: { on: 3 }, 3: {} }))).toEqual({ played: 3, perfect: 3, streak: 1, best: 1 });
    expect(unplayedDay(3, 3, on({ 2: {} }))).toBe(1);
    expect(unplayedDay(1, 1, on({ 0: {} }))).toBeNull();
  });

  test("old and current reviews keep independent answers and tolerate blocked storage", () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const values = new Map<string, string>();
    try {
      Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (k: string) => values.get(k) ?? null,
        setItem: (k: string, v: string) => values.set(k, v),
      } });
      const play = (day: number): Play => ({ picks: [day % 4, 1], marks: "10", on: day });
      for (let day = 0; day < 8; day++) expect(savePlay(day, "a", play(day))).toBeTrue();
      expect(values.size).toBe(8);
      expect(loadPlay(7)).toEqual(play(7));
      expect(loadPlay(7, "b")).toBeNull();
      for (let day = 0; day <= 7; day++) expect(loadPlay(day, "a")).toEqual(play(day));
      // An answer saved before there were three questions picks up at the second.
      values.set("dq-daily:0", JSON.stringify({ day: 0, id: "a", choice: 2 }));
      expect(loadPlay(0, "a")).toEqual({ picks: [2], marks: "", on: 0 });
      for (const picks of [[], [4], [0, 1, 2, 3], ["0"], "012"]) {
        values.set("dq-daily:0", JSON.stringify({ day: 0, id: "a", picks }));
        expect(loadPlay(0, "a")).toBeNull();
      }
      for (const key of values.keys()) values.set(key, "{");
      expect(loadPlay(7, "a")).toBeNull();
      Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("blocked"); } });
      expect(loadPlay(7, "a")).toBeNull();
      expect(savePlay(7, "a", play(7))).toBeFalse();
    } finally {
      if (before) Object.defineProperty(globalThis, "localStorage", before);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});
