// bun test scripts
import { expect, test } from "bun:test";
import { gamesWithChecks, pick, pickForEvent, verdict } from "./ci_checks.ts";

const GAMES = ["curb", "grid", "who"];

test("every game with a check.sh is found", () => {
  const games = gamesWithChecks();
  expect(games).toContain("curb");
  expect(games).toContain("who");
  expect(games).toEqual([...games].sort());
});

test("a push runs everything", () => {
  expect(pick("all", GAMES)).toEqual({ games: GAMES, desktop: true, quiz: true, lessons: true });
  expect(pickForEvent("push", "all", GAMES)).toEqual({ games: GAMES, desktop: true, quiz: true, lessons: true });
});

test("scheduled and manual site rebuilds skip game, desktop and quiz checks", () => {
  expect(pickForEvent("schedule", "all", GAMES)).toEqual({ games: [], desktop: false, quiz: false, lessons: false });
  expect(pickForEvent("workflow_dispatch", "all", GAMES)).toEqual({ games: [], desktop: false, quiz: false, lessons: false });
});

test("a change to the site runs no game's check", () => {
  expect(pick(["site/build.ts", "content/blog/2026-12-06-post.md", "AGENTS.md"], GAMES)).toEqual({ games: [], desktop: false, quiz: false, lessons: false });
});

test("a change to the quizzes runs their check", () => {
  expect(pick(["content/quiz/curb.json"], GAMES)).toEqual({ games: [], desktop: false, quiz: true, lessons: false });
  expect(pick(["site/static/social/games.ts"], GAMES).quiz).toBe(true);
});

test("a change to the written lessons runs their check", () => {
  expect(pick(["content/lessons/auth.json"], GAMES)).toEqual({ games: [], desktop: false, quiz: false, lessons: true });
  expect(pick(["content/lessons/verify.ts"], GAMES).lessons).toBe(true);
  expect(pick(["content/topics.json"], GAMES)).toEqual({ games: [], desktop: false, quiz: true, lessons: true });
  expect(pick(["content/blog/2026-12-06-post.md", "site/pages/lessons.ts"], GAMES).lessons).toBe(false);
});

test("a change to a game runs that game's check", () => {
  expect(pick(["games/who/data/episodes.json", "site/build.ts"], GAMES)).toEqual({ games: ["who"], desktop: false, quiz: false, lessons: false });
  expect(pick(["games/grid/css/css.gd", "games/curb/README.md"], GAMES).games).toEqual(["curb", "grid"]);
});

test("a game's settings for the site run the quizzes' check, not the game's", () => {
  expect(pick(["games/who/game.json"], GAMES)).toEqual({ games: [], desktop: false, quiz: true, lessons: false });
  expect(pick(["games/dunder-quest/game.json"], GAMES)).toEqual({ games: [], desktop: false, quiz: true, lessons: false });
});

test("a game's notes for agents run nothing", () => {
  expect(pick(["games/who/AGENTS.md", "games/grid/CLAUDE.md", "games/dunder-quest/AGENTS.md"], GAMES)).toEqual({ games: [], desktop: false, quiz: false, lessons: false });
});

test("a game's name at the start of another's doesn't count", () => {
  expect(pick(["games/whoever/x.gd"], GAMES).games).toEqual([]);
});

test("a change to Dunder Quest exports the desktop builds", () => {
  expect(pick(["games/dunder-quest/levels/one.tscn"], GAMES)).toEqual({ games: [], desktop: true, quiz: false, lessons: false });
});

test("a change to CI or the shared scripts runs everything", () => {
  expect(pick([".github/workflows/deploy.yml"], GAMES)).toEqual({ games: GAMES, desktop: true, quiz: true, lessons: true });
  expect(pick(["scripts/godot_setup.sh"], GAMES)).toEqual({ games: GAMES, desktop: true, quiz: true, lessons: true });
});

test("a pull request too big for GitHub to list runs everything", () => {
  const files = Array.from({ length: 3000 }, (_, i) => `content/blog/${i}.md`);
  expect(pick(files, GAMES).games).toEqual(GAMES);
});

const job = (name: string, status: string, conclusion: string | null = null) => ({ name, status, conclusion });

test("the deploy waits while a check is running or hasn't started", () => {
  const jobs = [job("changes", "completed", "success"), job("check (curb)", "completed", "success"), job("check (grid)", "in_progress")];
  expect(verdict(jobs, GAMES)).toEqual({ done: false, failed: [], waiting: ["check (grid)", "check (who)"] });
});

test("the deploy goes ahead when every check passed", () => {
  const jobs = [job("changes", "completed", "success"), ...GAMES.map((game) => job(`check (${game})`, "completed", "success"))];
  expect(verdict(jobs, GAMES)).toEqual({ done: true, failed: [], waiting: [] });
  expect(verdict([job("deploy", "in_progress")], []).done).toBe(true);
});

test("a failed, cancelled or skipped check stops the deploy", () => {
  for (const conclusion of ["failure", "cancelled", "skipped", "timed_out"]) {
    const jobs = [job("check (curb)", "completed", "success"), job("check (grid)", "completed", conclusion), job("check (who)", "in_progress")];
    const now = verdict(jobs, GAMES);
    expect(now.done).toBe(true);
    expect(now.failed).toEqual([`check (grid) (${conclusion})`]);
  }
});

test("if the checks were never picked, the deploy stops", () => {
  const now = verdict([job("changes", "completed", "failure"), job("check", "completed", "skipped")], GAMES);
  expect(now.done).toBe(true);
  expect(now.failed).toEqual(["changes (failure)"]);
});
