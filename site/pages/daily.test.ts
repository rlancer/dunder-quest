import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { reviews, type Review } from "../../content/daily/reviews.ts";
import { dayNumber, loadChoice, reviewIndex, saveChoice } from "../static/lessons/daily.ts";
import { buildDaily } from "./daily.ts";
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
  const html = buildDaily("../").split('id="daily"')[1];
  for (const review of reviews) {
    test(review.id, () => {
      const expected = review.tests.map(t => t[1]);
      const actual = run(review, review.code);
      expect(actual).toEqual(review.tests.map(t => t[2] === undefined ? t[1] : t[2]));
      const failures = actual.flatMap((value: unknown, i: number) =>
        JSON.stringify(value) === JSON.stringify(expected[i]) ? [] : [i]);
      expect(failures).toHaveLength(review.fix ? 1 : 0);
      expect(html).toContain(`data-review="${review.id}" data-answer="${failures[0] ?? 3}"`);
      if (review.fix) expect(run(review, review.fix)).toEqual(expected);
    });
  }

  test("every card appears once per cycle, with four choices", () => {
    expect(html.match(/class="quiz-choice"/g)).toHaveLength(reviews.length * 4);
    expect(new Set(reviews.map(r => r.id)).size).toBe(reviews.length);
    expect(reviews.length).toBeGreaterThanOrEqual(30);
    expect(buildSearchIndex([], {}).filter(e => e.url === "/daily/")).toHaveLength(1);
    const cycle = reviews.map((_, i) => reviewIndex(i - 5, reviews.length));
    expect(new Set(cycle).size).toBe(reviews.length);
    expect(reviewIndex(reviews.length - 5, reviews.length)).toBe(cycle[0]);
  });

  test("changes at local midnight, including clock changes", () => {
    for (let i = 0; i < 366; i++) {
      const day = dayNumber(new Date(2026, 0, 1 + i));
      expect(dayNumber(new Date(2026, 0, 1 + i, 23, 59, 59))).toBe(day);
      expect(dayNumber(new Date(2026, 0, 2 + i))).toBe(day + 1);
    }
  });

  test("seven slots restore choices and tolerate corrupt or blocked storage", () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const values = new Map<string, string>();
    try {
      Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (k: string) => values.get(k) ?? null,
        setItem: (k: string, v: string) => values.set(k, v),
      } });
      for (let day = 0; day < 8; day++) expect(saveChoice(day, "a", day % 4)).toBeTrue();
      expect(values.size).toBe(7);
      expect(loadChoice(0, "a")).toBeNull();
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
