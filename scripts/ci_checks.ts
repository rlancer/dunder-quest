// Says which checks a CI run needs, so a change to the site doesn't wait on
// every game's bot, and holds a deploy until those checks have passed
// (.github/workflows/deploy.yml).
//
//   bun scripts/ci_checks.ts           prints, for $GITHUB_OUTPUT:
//                                        games=["curb","who"]  the games whose
//                                          tests/check.sh must run
//                                        desktop=true  whether Dunder Quest's
//                                          desktop builds are exported
//                                        quiz=true  whether the quizzes'
//                                          check (content/quiz/verify.ts) runs
//                                        lessons=true  whether the written
//                                          lessons' check against real servers
//                                          (content/lessons/verify.ts) runs, with
//                                          the Blood Shorts' against its compiler
//                                        videos=true  whether every other Short's
//                                          and course video's check
//                                          (content/verify.ts) runs
//   bun scripts/ci_checks.ts --wait    waits for this run's "check (<game>)"
//                                      jobs (and "check (quiz)", "check
//                                      (lessons)" and "check (videos)"), and
//                                      fails if one of them did
//
// A game has a check if it has games/<game>/tests/check.sh: a new game needs
// nothing here. On a pull request ($PR is its number) a game's check runs
// when something under its folder changed, apart from its game.json (which
// only the site reads, so it runs the quizzes' check instead) and its notes
// for agents. Everything runs when CI itself changed (.github/, scripts/),
// since every check leans on those, and on
// every push to main or dev ($PR is empty), because the checks hold the
// games to the runner's own tools (bash, git, rustc, Chrome, Docker), and
// those change without a commit here.
//
// Needs $GH_TOKEN and the variables every GitHub Actions step has.

import { Glob } from "bun";
import { dirname, join } from "node:path";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");

/** Changes here can break any check. */
const SHARED = [".github/", "scripts/"];
/** What the desktop builds are exported from. */
const DESKTOP = "games/dunder-quest/";
/** The quizzes at /quiz/, and what their check leans on (each game's game.json names its topic, the quiz's address). */
const QUIZ = ["content/quiz/", "content/topics.", "site/static/social/games.ts"];
/** The written lessons, the topics and levels they're checked against, and the Blood Shorts, whose compiler is pinned. */
const LESSONS = ["content/lessons/", "content/shorts/blood/", "content/videos/blood/", "content/topics.", "content/shorts/levels.ts"];
/** The Shorts and course videos, the lesson cards their snippets come from, and the Pyodide the Python ones run in. */
const VIDEOS = ["content/verify.ts", "content/shorts/", "content/videos/", "content/lessons/", "content/topics.", "site/bun.lock"];
const GAME_SETTINGS = /^games\/[^/]+\/game\.json$/;
/** Files in a game's folder that its check never reads: its settings for the site, and its notes for agents. */
const NOT_CHECKED = /^games\/[^/]+\/(game\.json|AGENTS\.md|CLAUDE\.md)$/;
/** The most files GitHub lists for a pull request: at this many, some may be missing. */
const LISTED_AT_MOST = 3000;
/** How long --wait gives the checks, and how often it looks. */
const WAIT_MINUTES = 30;
const LOOK_EVERY_MS = 5000;

export type Picked = { games: string[]; desktop: boolean; quiz: boolean; lessons: boolean; videos: boolean };

export function gamesWithChecks(root = ROOT): string[] {
  const found = [...new Glob("games/*/tests/check.sh").scanSync({ cwd: root })];
  return found.map((path) => path.split("/")[1]).sort();
}

export function pick(files: string[] | "all", games: string[]): Picked {
  if (files === "all" || files.length >= LISTED_AT_MOST || files.some((file) => SHARED.some((dir) => file.startsWith(dir)))) {
    return { games, desktop: true, quiz: true, lessons: true, videos: true };
  }
  return {
    games: games.filter((game) => files.some((file) => file.startsWith(`games/${game}/`) && !NOT_CHECKED.test(file))),
    desktop: files.some((file) => file.startsWith(DESKTOP) && !NOT_CHECKED.test(file)),
    quiz: files.some((file) => QUIZ.some((path) => file.startsWith(path)) || GAME_SETTINGS.test(file)),
    lessons: files.some((file) => LESSONS.some((path) => file.startsWith(path))),
    videos: files.some((file) => VIDEOS.some((path) => file.startsWith(path))),
  };
}

export type Job = { name: string; status: string; conclusion: string | null };

/** What --wait makes of the run's jobs: still waiting, passed, or the reason it failed. */
export function verdict(jobs: Job[], games: string[]): { done: boolean; failed: string[]; waiting: string[] } {
  const failed: string[] = [];
  const waiting: string[] = [];
  // If the job that picks the checks fails, the checks never start.
  const changes = jobs.find((job) => job.name === "changes");
  if (changes?.status === "completed" && changes.conclusion !== "success") {
    failed.push(`changes (${changes.conclusion})`);
  }
  for (const game of games) {
    const name = `check (${game})`;
    const job = jobs.find((each) => each.name === name);
    if (job?.status !== "completed") waiting.push(name);
    else if (job.conclusion !== "success") failed.push(`${name} (${job.conclusion})`);
  }
  return { done: failed.length > 0 || waiting.length === 0, failed, waiting };
}

/** Seconds to wait before asking GitHub again after it answers 5xx: listing a PR of a thousand files can time out (504). */
const RETRY_SECONDS = [5, 15, 45];

async function github(path: string): Promise<any> {
  const api = process.env.GITHUB_API_URL ?? "https://api.github.com";
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${api}/repos/${process.env.GITHUB_REPOSITORY}/${path}`, {
      headers: {
        authorization: `Bearer ${process.env.GH_TOKEN}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
      },
    });
    if (response.ok) return response.json();
    const why = `GitHub answered ${response.status} for ${path}: ${await response.text()}`;
    if (response.status < 500 || attempt >= RETRY_SECONDS.length) throw new Error(why);
    console.error(`${why}; asking again in ${RETRY_SECONDS[attempt]} s`);
    await Bun.sleep(RETRY_SECONDS[attempt] * 1000);
  }
}

async function changedFiles(pr: string): Promise<string[]> {
  const files: string[] = [];
  for (let page = 1; ; page++) {
    const batch: { filename: string; previous_filename?: string }[] = await github(`pulls/${pr}/files?per_page=100&page=${page}`);
    for (const file of batch) {
      files.push(file.filename);
      // A file moved out of a game's folder changes that game too.
      if (file.previous_filename) files.push(file.previous_filename);
    }
    if (batch.length < 100) return files;
  }
}

export function pickForEvent(eventName: string, files: string[] | "all", games: string[]): Picked {
  if (eventName === "schedule" || eventName === "workflow_dispatch") {
    return { games: [], desktop: false, quiz: false, lessons: false, videos: false };
  }
  return pick(files, games);
}

async function picked(): Promise<Picked> {
  const eventName = process.env.EVENT_NAME ?? "";
  if (eventName === "schedule" || eventName === "workflow_dispatch") {
    return pickForEvent(eventName, "all", gamesWithChecks());
  }
  const pr = process.env.PR ?? "";
  return pick(pr ? await changedFiles(pr) : "all", gamesWithChecks());
}

async function wait(games: string[]): Promise<void> {
  const until = Date.now() + WAIT_MINUTES * 60_000;
  let said = "";
  while (true) {
    const jobs: Job[] = [];
    for (let page = 1; ; page++) {
      const batch = await github(`actions/runs/${process.env.GITHUB_RUN_ID}/jobs?per_page=100&page=${page}`);
      jobs.push(...batch.jobs);
      if (batch.jobs.length < 100) break;
    }
    const now = verdict(jobs, games);
    if (now.failed.length) {
      console.error(`Not deploying: ${now.failed.join(", ")} did not pass.`);
      process.exit(1);
    }
    if (now.done) {
      console.log(games.length ? `Every check passed: ${games.join(", ")}.` : "No checks to wait for.");
      return;
    }
    if (Date.now() > until) {
      console.error(`Not deploying: still waiting on ${now.waiting.join(", ")} after ${WAIT_MINUTES} minutes.`);
      process.exit(1);
    }
    const saying = `Waiting on ${now.waiting.join(", ")}`;
    if (saying !== said) console.log(saying);
    said = saying;
    await Bun.sleep(LOOK_EVERY_MS);
  }
}

if (import.meta.main) {
  const { games, desktop, quiz, lessons, videos } = await picked();
  if (process.argv.includes("--wait")) {
    // The quizzes', lessons' and videos' jobs are called "check (quiz)", "check
    // (lessons)" and "check (videos)", so they're waited on like a game's.
    await wait([...games, ...(quiz ? ["quiz"] : []), ...(lessons ? ["lessons"] : []), ...(videos ? ["videos"] : [])]);
  } else {
    console.log(`games=${JSON.stringify(games)}`);
    console.log(`desktop=${desktop}`);
    console.log(`quiz=${quiz}`);
    console.log(`lessons=${lessons}`);
    console.log(`videos=${videos}`);
  }
}
