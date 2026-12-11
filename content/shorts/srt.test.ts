import { describe, expect, test } from "bun:test";
import { buildSrt, formatSrtTime } from "./srt.ts";

describe("SRT caption formatting", () => {
  test("formats integer milliseconds without rounding overflow", () => {
    expect(formatSrtTime(0)).toBe("00:00:00,000");
    expect(formatSrtTime(-0.5)).toBe("00:00:00,000");
    expect(formatSrtTime(0.25)).toBe("00:00:00,250");
    expect(formatSrtTime(59.9999)).toBe("00:01:00,000");
    expect(formatSrtTime(3661.042)).toBe("01:01:01,042");
  });

  test("builds sequential non-overlapping cues from beat sentences", () => {
    const srt = buildSrt([
      {
        end: 2.0,
        sentences: [
          { words: [{ text: "The", start: 0.25 }, { text: "rug.", start: 0.6 }], start: 0.25, end: 1.2 },
          { words: [{ text: "Dead", start: 1.2 }, { text: "center.", start: 1.45 }], start: 1.2, end: 2.0 },
        ],
      },
      {
        end: 2.5,
        sentences: [
          { words: [{ text: "Fixed.", start: 2.2 }], start: 2.2, end: 2.2 },
        ],
      },
    ]);
    expect(srt).toBe(
      "1\n00:00:00,250 --> 00:00:01,200\nThe rug.\n\n" +
      "2\n00:00:01,200 --> 00:00:02,000\nDead center.\n\n" +
      "3\n00:00:02,200 --> 00:00:02,500\nFixed.\n",
    );
  });

  test("falls back to next sentence start or beat end when sentence.end is 0", () => {
    const srt = buildSrt([
      {
        end: 4.2,
        sentences: [
          { words: [{ text: "First.", start: 0.25 }], start: 0.25, end: 0 },
          { words: [{ text: "Second.", start: 2.45 }], start: 2.45, end: 0 },
          { words: [{ text: "Third.", start: 3.86 }], start: 3.86, end: 4.2 },
        ],
      },
    ]);
    expect(srt).toBe(
      "1\n00:00:00,250 --> 00:00:02,450\nFirst.\n\n" +
      "2\n00:00:02,450 --> 00:00:03,860\nSecond.\n\n" +
      "3\n00:00:03,860 --> 00:00:04,200\nThird.\n",
    );
  });

  test("skips empty sentences and returns empty string when there are no cues", () => {
    expect(buildSrt([{ sentences: [{ words: [], start: 0, end: 1 }] }])).toBe("");
  });
});
