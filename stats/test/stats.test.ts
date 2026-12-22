// The play stats end to end: what a game's page sends (site/static/social/stats.ts),
// through the endpoint, to what the overview shows, on bun:sqlite standing in
// for D1: bun test test

import { beforeEach, expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { d1 } from "../../deploy/dev";
import { PlayStats } from "../../site/static/social/stats";

const env: any = { GAME_ORIGINS: "https://dunderquest.com", EVENT_LIMITER: { limit: async () => ({ success: true }) } };
mock.module("cloudflare:workers", () => ({ env }));
const { handleEvents } = await import("../src/server/events");
const { overview, stageDetail } = await import("../src/server/stats.server");

const migration = (name: string) => readFileSync(join(import.meta.dir, "../migrations", name), "utf8");
const post = async (body: string) =>
  (await handleEvents(new Request("https://stats.dunderquest.com/api/events", { method: "POST", body, headers: { Origin: "https://dunderquest.com" } }), env)).status;

let clock: number;
let sent: any[];
beforeEach(async () => {
  env.DB = d1(":memory:");
  await env.DB.exec(migration("0001_events.sql"));
  await env.DB.exec(migration("0002_game.sql"));
  clock = Date.now();
  sent = [];
});

function browser() {
  const kept = new Map<string, string>();
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
}
function playing(game: "shell" | "prince" = "shell", store = browser(), send = post) {
  return new PlayStats(game, { store, now: () => clock, send: async (body) => (sent.push(JSON.parse(body)), send(body)) });
}
const types = () => sent.flatMap((b) => b.events.map((e: any) => e.type + (e.stage ?? "")));

test("a level started, cleared and left reaches the overview, under its own game", async () => {
  const stats = playing();
  stats.track("start", 1);
  clock += 30_000;
  stats.track("clear", 1, 4);
  stats.track("leave", 1); // back to the board after the clear: not a quit
  stats.track("start", 2);
  clock += 5000;
  stats.close(); // the tab closes mid-level
  await Bun.sleep(0);
  expect(types()).toEqual(["session_start", "stage_start1", "stage_clear1", "stage_start2", "stage_quit2"]);
  expect(sent[0].events[2].data).toEqual({ time: 30, tries: 4 });

  const shell = await overview("shell", 7);
  expect(shell.totals).toEqual({ players: 1, sessions: 1, events: 5 });
  expect(shell.stages.map((s) => [s.stage, s.started, s.cleared, s.quits, s.medianTime]).slice(0, 2)).toEqual([[1, 1, 1, 0, 30], [2, 1, 0, 1, 0]]);
  expect(shell.games[0]).toMatchObject({ game: "shell", players: 1, started: 1, cleared: 1, finished: 0 });
  expect((await overview("dunder-quest", 7)).totals.events).toBe(0);
  expect((await stageDetail(1, 7)).times).toEqual([]);
});

test("Dunder Quest's builds, which name no game, are still counted as Dunder Quest", async () => {
  const id = "a".repeat(32);
  const batch = { install_id: id, session_id: id, platform: "windows", version: "1.0", events: [{ type: "stage_start", at: clock, stage: 1 }] };
  expect(await post(JSON.stringify(batch))).toBe(204);
  const dq = await overview("dunder-quest", 7);
  expect(dq.stages[0]).toMatchObject({ name: "Shrubbery Wood", started: 1 });
  expect(dq.platforms).toEqual([{ platform: "windows", players: 1 }]);
  expect(await post(JSON.stringify({ ...batch, game: "chess" }))).toBe(400);
});

test("events from before games were named become Dunder Quest's", async () => {
  env.DB = d1(":memory:");
  await env.DB.exec(migration("0001_events.sql"));
  await env.DB.prepare("INSERT INTO events (received_at, install_id, session_id, platform, version, type, stage, at) VALUES (1, 'a', 'b', 'web', '1', 'stage_start', 1, ?)").bind(clock).run();
  await env.DB.exec(migration("0002_game.sql"));
  expect((await overview("dunder-quest", 7)).stages[0].started).toBe(1);
});

test("starting a level over isn't quitting it, and hidden time isn't counted", async () => {
  const stats = playing("prince");
  stats.track("start", 1);
  clock += 4000;
  stats.track("leave", 1);
  stats.track("start", 1);
  clock += 10_000;
  stats.visible(false);
  clock += 600_000;
  stats.visible(true);
  clock += 5000;
  stats.track("clear", 1);
  await Bun.sleep(0);
  await stats.flush();
  expect(types()).toEqual(["session_start", "stage_start1", "stage_start1", "stage_clear1"]);
  expect(sent.at(-1).events.at(-1).data).toEqual({ time: 15 });
});

test("switched off, nothing is kept or sent, and the id is forgotten", async () => {
  const store = browser();
  const stats = playing("shell", store);
  await stats.flush();
  expect(store.getItem("dq.stats.id")).toMatch(/^[0-9a-f]{32}$/);
  stats.track("start", 1);
  stats.setEnabled(false);
  stats.track("clear", 1);
  stats.close();
  expect(sent.length).toBe(1);
  expect(store.getItem("dq.stats.id")).toBeNull();
  await playing("prince", store).flush(); // the same switch for every game
  expect(sent.length).toBe(1);
});

test("a batch that didn't arrive is sent again; one refused isn't", async () => {
  let status = 503;
  const stats = playing("shell", browser(), async () => status);
  await stats.flush();
  status = 400;
  await stats.flush();
  await stats.flush();
  expect(types()).toEqual(["session_start", "session_start"]);
});
