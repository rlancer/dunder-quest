// The Blood lessons, without the compiler (verify-blood.ts has that): the recorded results are for the programs as they
// are now, every job can be done and isn't done already, and the page numbers the versions the way they were recorded.
import { expect, test } from "bun:test";
import { deskSection, hearsesSection, shiftFiles } from "../../site/pages/shift.ts";
import pinned from "../videos/blood/toolchain.json";
import { JOBS, fingerprint, play, results } from "./blood/jobs.ts";
import { orders, versions } from "./blood/versions.ts";
import { topicLessons } from "./lessons.ts";

const lessons = topicLessons("blood")!.lessons, kept = results();

test("every lesson has a job, and its results are for this program and this Blood", () => {
  expect(Object.keys(JOBS)).toEqual(lessons.map((l) => l.slug));
  expect(Object.keys(kept.jobs)).toEqual(Object.keys(JOBS));
  expect(kept.blood).toBe(pinned.version);
  for (const [slug, job] of Object.entries(JOBS)) {
    expect(kept.jobs[slug].programs).toBe(fingerprint(job));
    expect(kept.jobs[slug].which).toHaveLength(versions(job).length);
  }
});

test("every job can be done, isn't done already, and is never done by a program that's refused or warned about", () => {
  for (const slug of Object.keys(JOBS)) {
    const { all } = play(slug)!;
    expect(all[0].won).toBe(false);
    expect(all.some((v) => v.won)).toBe(true);
    for (const v of all) {
      expect(v.says[1].length).toBeGreaterThan(10);
      if (!v.won) continue;
      expect(v.did.refused).toBeUndefined();
      expect(v.did.runs.every((r) => r.ok && !r.out.some((l) => l.includes(" lint[")))).toBe(true);
    }
  }
});

test("neither stamp is always the right one", () => {
  const letIn = Object.keys(JOBS).filter((slug) => !play(slug)!.all[0].did.refused);
  expect(letIn).toEqual(["read-the-warnings", "provide", "who-else", "views", "property-tests"]);
});

test("the versions are numbered the order first, then each slot in turn", () => {
  expect(orders(3).map((o) => o.join(""))).toEqual(["012", "021", "102", "120", "201", "210"]);
  for (const job of Object.values(JOBS)) {
    const slots = Object.entries(job.slots ?? {}), each = slots.reduce((n, [, p]) => n * p.length, 1), all = orders(job.moves ? job.moves[1] - job.moves[0] + 1 : 0);
    versions(job).forEach((v, i) => {
      expect(all.findIndex((o) => o.join() === v.order.join()) * each + slots.reduce((n, [name, p]) => n * p.length + v.at[name], 0)).toBe(i);
      expect(v.source).not.toContain("[[");
    });
  }
});

test("what Warren says about 535 guests, and the window on line 13, is what happened", () => {
  const said = (slug: string, text: string) => play(slug)!.all.filter((v) => v.says[1].includes(text));
  for (const v of said("property-tests", "535")) {
    const out = v.did.runs.at(-1)!.out.join("\n");
    expect(out).toMatch(/original: .*_535$/m);
    expect(out).toMatch(/reduced: .*_1$/m);
  }
  for (const v of said("defer", "line 13")) {
    expect(v.version.lines[12]).toContain("return");
    expect(v.version.lines[14]).toContain("give_back");
    expect(v.did.refused!.line).toBe(13);
  }
});

test("the page has the program, what Blood said without a script, and says it's recorded", () => {
  for (const { slug } of lessons) {
    const html = deskSection(slug, "../../../");
    expect(html).toContain("This isn’t a live compiler");
    expect(html).toContain("$ blood check");
    expect(html).not.toMatch(/\bREPL\b|playground/i);
  }
  expect(Object.keys(shiftFiles()).filter((f) => f.endsWith(".svg"))).toHaveLength(7);
});

test("the hearses in the page work", async () => {
  expect(hearsesSection("")).toContain("18446744073709551615");
  const wasm = await WebAssembly.compile(shiftFiles()["vendor/blood/hearses.wasm"] as Uint8Array<ArrayBuffer>);
  const blood = () => new WebAssembly.Instance(wasm, {}).exports as Record<string, (...a: bigint[]) => bigint | number>;
  expect([5n, 8n].map((g) => [blood().bats(g), blood().spare(g), blood().kor(g)])).toEqual([[1n, 2n, 2n], [2n, 3n, 2n]]);
  expect(() => blood().kor(2n ** 64n - 1n)).toThrow();
});
