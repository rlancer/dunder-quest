import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { reviews, type Review } from "../../content/daily/reviews.ts";
import { loadChoice, saveChoice } from "../static/lessons/daily.ts";
import { isoDay, releaseDay, reviewPath } from "../../content/daily/calendar.ts";
import { dailyResponse } from "../../deploy/src/daily.ts";
import { reviewCard } from "./daily.ts";
import { buildSearchIndex } from "./search.ts";

// Only run trusted, checked-in snippets, never player input. Use the exact
// expressions and SQL rows that appear on the buttons.
function run(review: Review, code: string) {
  const inputs = review.tests.map(([input]) => input);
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
      const html = reviewCard(review);
      expect(html).toContain(`data-review="${review.id}" data-answer="${failures[0] ?? 3}"`);
      expect(html.match(/class="quiz-choice"/g)).toHaveLength(4);
      if (review.fix) expect(run(review, review.fix)).toEqual(expected);
    });
  }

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
    expect(html).toContain("Code review for <time datetime=\"2026-12-21\">December 21, 2026");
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
      for (const suffix of ["", "solved/", "missed/", "review.png", "solved.png", "missed.png"]) {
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
    for (const outcome of ["solved", "missed"]) {
      const url = `/daily/2026-12-20/${outcome}`;
      const response = await get(url + "/");
      const html = await response.text();
      expect(response.headers.get("x-robots-tag")).toBe("noindex");
      expect(html).toContain('data-review="retries"');
      expect(html).toContain('class="daily-result" hidden');
      const head = html.split("</head>")[0];
      expect(head).toContain(outcome === "solved" ? "I got it right!" : "This one got me!");
      expect(head).not.toContain("Test B");
      expect(head).toContain(`https://dunderquest.test${url}.png`);
      const image = await get(url + ".png");
      expect(image.headers.get("content-type")).toBe("image/png");
      const bytes = new DataView(await image.arrayBuffer());
      expect([bytes.getUint32(16), bytes.getUint32(20)]).toEqual([1200, 630]);
    }
  });

  test("old and current reviews keep independent answers and tolerate blocked storage", () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const values = new Map<string, string>();
    try {
      Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (k: string) => values.get(k) ?? null,
        setItem: (k: string, v: string) => values.set(k, v),
      } });
      for (let day = 0; day < 8; day++) expect(saveChoice(day, "a", day % 4)).toBeTrue();
      expect(values.size).toBe(8);
      expect(loadChoice(0, "a")).toBe(0);
      expect(loadChoice(7)).toBe(3);
      expect(loadChoice(7, "b")).toBeNull();
      for (let day = 1; day <= 7; day++) expect(loadChoice(day, "a")).toBe(day % 4);
      for (const key of values.keys()) values.set(key, "{");
      expect(loadChoice(7, "a")).toBeNull();
      Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("blocked"); } });
      expect(loadChoice(7, "a")).toBeNull();
      expect(saveChoice(7, "a", 0)).toBeFalse();
    } finally {
      if (before) Object.defineProperty(globalThis, "localStorage", before);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});
