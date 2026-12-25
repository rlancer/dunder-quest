// Holds the JavaScript lessons (content/lessons/javascript.json) to the real thing: every card and every quick
// check with code runs in Node and in headless Chrome, and must print exactly what the lesson says.
//
// What a card prints is written in it: `console.log(x); // 20`, or, where the order isn't the order of the lines,
// `// prints ...` lines at the end. A check's right answer is what its code prints (lines joined with ", "), or the
// name of the error it ends in. The fetch lesson runs in Chrome only, against a real server (relative addresses
// need a page), and the form lesson runs on its own HTML card.
//
// In CI both must be there; elsewhere a missing one is skipped with a warning.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cardIn } from "./cards.ts";
import { topicLessons } from "./lessons.ts";
import { SHORT_LEVELS } from "../shorts/levels.ts";

const bank = topicLessons("javascript")!;
const PAGE_ONLY = new Set(["fetch-and-errors", "form-in-the-page"]);

type Job = { id: string; code: string; want: string[]; html: string };

/** What a card says it prints. */
function said(code: string[]): string[] {
  const listed = code.flatMap((l) => l.match(/^\/\/ prints (.+)$/)?.[1] ?? []);
  return listed.length ? listed : code.flatMap((l) => l.match(/^\s*console\.log\(.*\); \/\/ (.+)$/)?.[1] ?? []);
}

const jobs: Job[] = bank.lessons.flatMap((lesson) => {
  const html = lesson.slug === "form-in-the-page" ? cardIn(bank, "form-html").code.join("\n").replace(/<script.*/s, "") : "";
  return [
    ...lesson.cards.filter((c) => c.lang === "JavaScript").map((c) => ({ id: `${lesson.slug}/${c.id}`, code: c.code.join("\n"), want: said(c.code), html })),
    ...lesson.checks.flatMap((c, i) => (c.code ? [{ id: `${lesson.slug}/check-${i + 1}`, code: c.code.join("\n"), want: [c.options[c.answer]], html }] : [])),
  ];
});
const matches = (job: Job, out: string[]) =>
  job.id.includes("/check-") ? expect(out.join(", "), job.id).toBe(job.want[0]) : expect(out, job.id).toEqual(job.want);

function findChrome(): string | null {
  const found = [process.env.CHROME, Bun.which("google-chrome"), Bun.which("google-chrome-stable"), Bun.which("chromium")];
  for (const dir of existsSync("/opt/pw-browsers") ? readdirSync("/opt/pw-browsers") : []) {
    if (dir.startsWith("chromium-")) found.push(join("/opt/pw-browsers", dir, "chrome-linux64", "chrome"), join("/opt/pw-browsers", dir, "chrome-linux", "chrome"));
  }
  return found.find((p): p is string => Boolean(p && existsSync(p))) ?? null;
}
const node = Bun.which("node"), chrome = findChrome();
if (!node || !chrome) console.warn(`javascript lessons: ${!node ? "node" : "Chrome"} isn't here, so its checks are skipped`);
const scratch = mkdtempSync(join(tmpdir(), "js-lessons-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("JavaScript lessons", () => {
  test("twelve lessons, easiest first, and every card that can say what it prints does", () => {
    expect(bank.lessons).toHaveLength(12);
    const levels = bank.lessons.map((l) => SHORT_LEVELS.indexOf(l.level));
    expect(levels).toEqual([...levels].sort());
    for (const job of jobs) if (job.id !== "form-in-the-page/submit") expect(job.want.length, job.id).toBeGreaterThan(0);
    // Every console.log is accounted for, so none can be left without its answer.
    for (const job of jobs) if (!job.code.includes("// prints ") && !job.id.includes("/check-")) expect(job.want.length, job.id).toBe(job.code.match(/console\.log\(/g)?.length ?? 0);
  });

  test("tools are here in CI", () => {
    if (process.env.CI) expect([node, chrome].every(Boolean)).toBe(true);
  });

  test.skipIf(!node)("Node prints what the lessons say", async () => {
    await Promise.all(jobs.filter((j) => !PAGE_ONLY.has(j.id.split("/")[0])).map(async (job, i) => {
      const file = join(scratch, `${i}.mjs`);
      writeFileSync(file, `process.on("uncaughtException", (e) => { console.log(e.name); });\n${job.code}\n`);
      const proc = Bun.spawn([node!, file], { stdout: "pipe", stderr: "pipe" });
      const out = (await new Response(proc.stdout).text()).trimEnd().split("\n");
      matches(job, out);
    }));
  }, 60000);

  describe.skipIf(!chrome)("in Chrome", () => {
    let results: Record<string, string[]> = {};
    beforeAll(async () => {
      let done: (r: Record<string, string[]>) => void;
      const reported = new Promise<Record<string, string[]>>((r) => { done = r; });
      const server = Bun.serve({
        port: 0,
        routes: {
          "/": new Response(`<!doctype html><meta charset="utf-8"><script type="module" src="/run.js"></script>`, { headers: { "content-type": "text/html" } }),
          "/run.js": new Response(RUNNER, { headers: { "content-type": "text/javascript" } }),
          "/jobs": Response.json(jobs),
          "/api/mates/jazz": Response.json({ name: "Jazz", paid: 0 }),
          "/api/payments": { POST: async (req) => { const b = await req.json(); return Response.json(b, { status: b.paid === 20 ? 201 : 400 }); } },
          "/api/slow": async () => { await Bun.sleep(1500); return new Response("late"); },
          "/done": { POST: async (req) => { done(await req.json() as Record<string, string[]>); return new Response("ok"); } },
        },
        fetch: () => new Response("no", { status: 404 }),
      });
      const proc = Bun.spawn([chrome!, "--headless=new", "--no-sandbox", "--disable-gpu", `--user-data-dir=${join(scratch, "chrome")}`, `http://127.0.0.1:${server.port}/`], { stdout: "ignore", stderr: "ignore" });
      results = await Promise.race([reported, Bun.sleep(50000).then(() => { throw new Error("Chrome never reported back"); })]);
      proc.kill();
      await proc.exited;
      await server.stop(true);
    }, 60000);

    test("Chrome prints what the lessons say", () => {
      for (const job of jobs) if (job.want.length) matches(job, results[job.id]);
    });
    test("the rent form answers without leaving the page", () => {
      expect(results["form-in-the-page/submit"]).toEqual(["Jazz owes £430", "stayed"]);
    });
  });
});

// Runs in the page: each job is a module of its own with its own console, then everything goes back to the server.
const RUNNER = `
const jobs = await (await fetch("/jobs")).json(), results = {};
let current;
addEventListener("error", (e) => { results[current].push(e.error?.name ?? e.message); e.preventDefault(); });
for (const job of jobs) {
  current = job.id;
  results[current] = [];
  window.__log = (...a) => results[job.id].push(a.map(String).join(" "));
  document.body.innerHTML = job.html;
  const src = URL.createObjectURL(new Blob(["const console = { log: window.__log };\\n" + job.code.replaceAll('"/api/', '"' + location.origin + "/api/").replaceAll("\`/api/", "\`" + location.origin + "/api/")], { type: "text/javascript" }));
  try { await import(src); } catch (e) { results[current].push(e.name); }
  if (job.id === "form-in-the-page/submit") {
    const form = document.querySelector("#rent");
    form.elements.mate.value = "Jazz"; form.elements.paid.value = "20";
    form.requestSubmit();
    results[current].push(document.querySelector("#status").textContent, location.pathname === "/" && !location.search ? "stayed" : "left");
  }
  await new Promise((r) => setTimeout(r, job.code.includes("setTimeout") || job.code.includes("await") ? 300 : 10));
}
await fetch("/done", { method: "POST", body: JSON.stringify(results) });
`;
