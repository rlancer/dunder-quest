// The social API end to end, on an in-memory SQLite standing in for D1:
// bun test deploy/test

import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assets, d1 } from "../dev";
import worker, { type Env } from "../src/worker";
import { bestLine, merge, normalize, summarize } from "../../site/static/social/games.ts";
import { CLUB_FROM, CONFIRM_TTL, confirmMail, newsletterMail, renderBody } from "../src/mail";

const CLIENT_ID = "test-client.apps.googleusercontent.com";
let site: string;
let env: Env;
const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "dq-site-"));
  writeFileSync(join(site, "404.html"), "<h1>lost</h1>");
  env = { DB: d1(":memory:"), ASSETS: assets(site), GOOGLE_CLIENT_ID: CLIENT_ID };
});

afterAll(() => rmSync(site, { recursive: true, force: true }));

// Google's side of sign-in, played by a key made here: Google sign-in and
// joining the Dunder Club take ID tokens signed with it.
let keys: CryptoKeyPair;
const KID = "test-key";

beforeAll(async () => {
  keys = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true, ["sign", "verify"],
  )) as CryptoKeyPair;
  const jwk = { ...(await crypto.subtle.exportKey("jwk", keys.publicKey)), kid: KID, alg: "RS256", use: "sig" };
  const real = globalThis.fetch;
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith("https://www.googleapis.com/oauth2/v3/certs")) {
      return new Response(JSON.stringify({ keys: [jwk] }), { headers: { "Cache-Control": "max-age=600" } });
    }
    return real(input, init);
  }) as unknown as typeof fetch;
});

const b64 = (v: string | Uint8Array) => Buffer.from(v).toString("base64url");
async function idToken(sub: string, overrides: Record<string, unknown> = {}) {
  const head = b64(JSON.stringify({ alg: "RS256", kid: KID, typ: "JWT" }));
  const body = b64(JSON.stringify({ iss: "https://accounts.google.com", aud: CLIENT_ID, sub, exp: Math.floor(Date.now() / 1000) + 600, ...overrides }));
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(`${head}.${body}`)));
  return `${head}.${body}.${b64(sig)}`;
}


async function call(method: string, path: string, { token = "", body }: { token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await worker.fetch(new Request(`https://dunderquest.test${path}`, { method, headers, body: payload }), env, ctx);
  const type = res.headers.get("Content-Type") ?? "";
  return { status: res.status, type, body: type.includes("json") ? await res.json() : type.startsWith("image/") ? new Uint8Array(await res.arrayBuffer()) : await res.text() } as {
    status: number; type: string; body: any;
  };
}

async function newPlayer(name?: string) {
  const res = await call("POST", "/api/players", { body: name ? { name } : {} });
  expect(res.status).toBe(201);
  return res.body as { token: string; player: { id: string; name: string } };
}

const curbSave = (cleared: number[], tries: Record<string, number> = {}) =>
  JSON.stringify({ current_scene: 1, cleared, tries, cards: [] });

describe("players", () => {
  test("a new player gets a silly name and a token", async () => {
    const { token, player } = await newPlayer();
    expect(player.name).toMatch(/^\w+ \w+ \d{3}$/);
    const me = await call("GET", "/api/me", { token });
    expect(me.body.player.id).toBe(player.id);
    expect(me.body.player.google).toBe(false);
  });

  test("names are cleaned and rude ones refused", async () => {
    const { token } = await newPlayer();
    expect((await call("PATCH", "/api/me", { token, body: { name: "  Sir   Robin " } })).body.player.name).toBe("Sir Robin");
    expect((await call("PATCH", "/api/me", { token, body: { name: "sh1thead" } })).status).toBe(400);
    expect((await call("PATCH", "/api/me", { token, body: { name: "x" } })).status).toBe(400);
  });

  test("a bad token is not signed in", async () => {
    expect((await call("GET", "/api/me", { token: "nope.nope" })).status).toBe(401);
  });

  test("deleting a player removes everything", async () => {
    const { token, player } = await newPlayer();
    await call("PUT", "/api/saves/curb", { token, body: { data: curbSave([1]) } });
    expect((await call("DELETE", "/api/me", { token })).status).toBe(200);
    expect((await call("GET", "/api/me", { token })).status).toBe(401);
    expect((await call("GET", `/u/${player.id}`)).status).toBe(404);
  });
});

describe("saves", () => {
  test("saves merge: progress from two devices adds up", async () => {
    const { token } = await newPlayer();
    let res = await call("PUT", "/api/saves/curb", { token, body: { data: curbSave([1, 2], { 1: 4, 2: 6 }) } });
    expect(res.status).toBe(200);
    expect(res.body.summary.count).toBe(2);
    res = await call("PUT", "/api/saves/curb", { token, body: { data: curbSave([1, 3], { 1: 2, 3: 5 }) } });
    expect(res.body.summary.cleared).toEqual([1, 2, 3]);
    expect(JSON.parse(res.body.data).tries).toEqual({ 1: 2, 2: 6, 3: 5 });
    const saves = await call("GET", "/api/saves", { token });
    expect(saves.body.saves.curb.summary.tries).toBe(13);
    expect(res.body.player.xp).toBe(300);
  });

  test("a greedy save keeps the fewest draws and the most stars", async () => {
    const one = { current_job: 2, cleared: [1, 2], tries: { 1: 3, 2: 5 }, stars: { 1: 4, 2: 1 }, cards: ["literal", "dot"] };
    const two = { current_job: 4, cleared: [1, 3, 9], tries: { 1: 6, 3: 2, 9: 1 }, stars: { 1: 2, 2: 3, 3: 9 }, cards: ["dot", "plus"], junk: 1 };
    // Unknown jobs, out-of-range stars and stray fields are dropped.
    expect(normalize("greedy", two)).toEqual({ current_job: 4, cleared: [1, 3], tries: { 1: 6, 3: 2 }, stars: { 1: 2, 2: 3, 3: 4 }, cards: ["dot", "plus"] });
    expect(normalize("greedy", { current_job: 7 })).toEqual({ current_job: 1, cleared: [], tries: {}, stars: {}, cards: [] });
    const both = merge("greedy", JSON.stringify(one), two);
    // Both have two jobs cleared, so the first save says where to carry on.
    expect(both).toEqual({ current_job: 2, cleared: [1, 2, 3], tries: { 1: 3, 2: 5, 3: 2 }, stars: { 1: 4, 2: 3, 3: 4 }, cards: ["literal", "dot", "plus"] });
    const s = summarize("greedy", both);
    expect(s.count).toBe(3);
    expect(s.tries).toBe(10);
    expect(s.collected).toBe(11);
    expect(s.collectMax).toBe(19);
    expect(s.xp).toBe(3 * 100 + 11 * 10);
    expect(bestLine("greedy", s)).toBe("10 tries");

    // And through the API, from two devices.
    const { token } = await newPlayer();
    let res = await call("PUT", "/api/saves/greedy", { token, body: { data: JSON.stringify(one) } });
    expect(res.status).toBe(200);
    res = await call("PUT", "/api/saves/greedy", { token, body: { data: JSON.stringify(two) } });
    expect(JSON.parse(res.body.data)).toEqual(both);
    expect(res.body.summary.tries).toBe(10);
    // Clearing all five issues the certificate.
    const all = { current_job: 5, cleared: [1, 2, 3, 4, 5], tries: { 4: 2, 5: 4 }, stars: { 5: 3 }, cards: [] };
    res = await call("PUT", "/api/saves/greedy", { token, body: { data: JSON.stringify(all) } });
    expect(res.body.summary.complete).toBe(true);
    expect(res.body.certificate.fresh).toBe(true);
    const png = await call("GET", `/c/${res.body.certificate.id}.png`);
    expect(png.type).toBe("image/png");
  });

  test("a shell save keeps the fewest fires and the most stars", async () => {
    const one = { current_shift: 2, cleared: [1, 2], tries: { 1: 3, 2: 5 }, stars: { 1: 4, 2: 1 }, cards: ["command", "cat"] };
    const two = { current_shift: 4, cleared: [1, 3, 9], tries: { 1: 6, 3: 2, 9: 1 }, stars: { 1: 2, 2: 3, 3: 9 }, cards: ["cat", "pipe"], junk: 1 };
    // Unknown shifts, out-of-range stars and stray fields are dropped.
    expect(normalize("shell", two)).toEqual({ current_shift: 4, cleared: [1, 3], tries: { 1: 6, 3: 2 }, stars: { 1: 2, 2: 3, 3: 4 }, cards: ["cat", "pipe"] });
    expect(normalize("shell", { current_shift: 7 })).toEqual({ current_shift: 1, cleared: [], tries: {}, stars: {}, cards: [] });
    const both = merge("shell", JSON.stringify(one), two);
    // Both have two shifts cleared, so the first save says where to carry on.
    expect(both).toEqual({ current_shift: 2, cleared: [1, 2, 3], tries: { 1: 3, 2: 5, 3: 2 }, stars: { 1: 4, 2: 3, 3: 4 }, cards: ["command", "cat", "pipe"] });
    const s = summarize("shell", both);
    expect(s.count).toBe(3);
    expect(s.tries).toBe(10);
    expect(s.collected).toBe(11);
    expect(s.collectMax).toBe(20);
    expect(s.xp).toBe(3 * 100 + 11 * 10);
    expect(bestLine("shell", s)).toBe("10 tries");

    // And through the API, from two devices.
    const { token } = await newPlayer();
    let res = await call("PUT", "/api/saves/shell", { token, body: { data: JSON.stringify(one) } });
    expect(res.status).toBe(200);
    res = await call("PUT", "/api/saves/shell", { token, body: { data: JSON.stringify(two) } });
    expect(JSON.parse(res.body.data)).toEqual(both);
    expect(res.body.summary.tries).toBe(10);
    // Clearing all five issues the certificate.
    const all = { current_shift: 5, cleared: [1, 2, 3, 4, 5], tries: { 4: 2, 5: 4 }, stars: { 5: 4 }, cards: [] };
    res = await call("PUT", "/api/saves/shell", { token, body: { data: JSON.stringify(all) } });
    expect(res.body.summary.complete).toBe(true);
    expect(res.body.certificate.fresh).toBe(true);
    const png = await call("GET", `/c/${res.body.certificate.id}.png`);
    expect(png.type).toBe("image/png");
  });

  test("a who save keeps the fewest commands and the most stars", async () => {
    const one = { current_episode: 2, cleared: [1, 2], tries: { 1: 9, 2: 11 }, stars: { 1: 4, 2: 1 }, cards: ["run", "ps"] };
    const two = { current_episode: 3, cleared: [1, 3, 7], tries: { 1: 6, 3: 12, 7: 1 }, stars: { 1: 2, 2: 3, 3: 9 }, cards: ["ps", "volume"], junk: 1 };
    expect(normalize("who", two)).toEqual({ current_episode: 3, cleared: [1, 3], tries: { 1: 6, 3: 12 }, stars: { 1: 2, 2: 3, 3: 4 }, cards: ["ps", "volume"] });
    const both = merge("who", JSON.stringify(one), two);
    expect(both).toEqual({ current_episode: 2, cleared: [1, 2, 3], tries: { 1: 6, 2: 11, 3: 12 }, stars: { 1: 4, 2: 3, 3: 4 }, cards: ["run", "ps", "volume"] });
    const s = summarize("who", both);
    expect(s.count).toBe(3);
    expect(s.tries).toBe(29);
    expect(s.collected).toBe(11);
    expect(s.collectMax).toBe(20);
    expect(bestLine("who", s)).toBe("29 tries");
  });

  test("a nothing save keeps the fewest takes and the most stars", async () => {
    const one = { current_episode: 2, cleared: [1, 2], tries: { 1: 8, 2: 9 }, stars: { 1: 4, 2: 2 }, cards: ["request", "path"] };
    const two = { current_episode: 4, cleared: [1, 3, 8], tries: { 1: 5, 3: 4, 8: 1 }, stars: { 1: 3, 2: 4, 3: 7 }, cards: ["path", "post"], junk: 1 };
    // Unknown episodes, out-of-range stars and stray fields are dropped.
    expect(normalize("nothing", two)).toEqual({ current_episode: 4, cleared: [1, 3], tries: { 1: 5, 3: 4 }, stars: { 1: 3, 2: 4, 3: 4 }, cards: ["path", "post"] });
    expect(normalize("nothing", { current_episode: 9 })).toEqual({ current_episode: 1, cleared: [], tries: {}, stars: {}, cards: [] });
    const both = merge("nothing", JSON.stringify(one), two);
    expect(both).toEqual({ current_episode: 2, cleared: [1, 2, 3], tries: { 1: 5, 2: 9, 3: 4 }, stars: { 1: 4, 2: 4, 3: 4 }, cards: ["request", "path", "post"] });
    const s = summarize("nothing", both);
    expect(s.count).toBe(3);
    expect(s.tries).toBe(18);
    expect(s.collected).toBe(12);
    expect(s.collectMax).toBe(20);
    expect(bestLine("nothing", s)).toBe("18 tries");

    // Clearing all five issues the certificate.
    const { token } = await newPlayer();
    const all = { current_episode: 5, cleared: [1, 2, 3, 4, 5], tries: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, stars: { 5: 4 }, cards: [] };
    const res = await call("PUT", "/api/saves/nothing", { token, body: { data: JSON.stringify(all) } });
    expect(res.status).toBe(200);
    expect(res.body.summary.complete).toBe(true);
    expect(res.body.certificate.fresh).toBe(true);
    const png = await call("GET", `/c/${res.body.certificate.id}.png`);
    expect(png.type).toBe("image/png");
  });

  test("a grid save keeps the fewest inspections and the most stars", async () => {
    const one = { current_episode: 3, cleared: [1, 2], tries: { 1: 6, 2: 7 }, stars: { 1: 4, 2: 3 }, cards: ["flex", "direction"] };
    const two = { current_episode: 2, cleared: [1, 6], tries: { 1: 4, 6: 1 }, stars: { 1: 2, 2: 9 }, cards: ["direction", "justify"], junk: 1 };
    // Unknown builds, out-of-range stars and stray fields are dropped.
    expect(normalize("grid", two)).toEqual({ current_episode: 2, cleared: [1], tries: { 1: 4 }, stars: { 1: 2, 2: 4 }, cards: ["direction", "justify"] });
    const both = merge("grid", JSON.stringify(one), two);
    expect(both).toEqual({ current_episode: 3, cleared: [1, 2], tries: { 1: 4, 2: 7 }, stars: { 1: 4, 2: 4 }, cards: ["flex", "direction", "justify"] });
    const s = summarize("grid", both);
    expect(s.count).toBe(2);
    expect(s.tries).toBe(11);
    expect(s.collected).toBe(8);
    expect(s.collectMax).toBe(20);
    expect(bestLine("grid", s)).toBe("11 tries");

    // Clearing all five issues the certificate.
    const { token } = await newPlayer();
    const all = { current_episode: 5, cleared: [1, 2, 3, 4, 5], tries: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, stars: { 5: 4 }, cards: [] };
    const res = await call("PUT", "/api/saves/grid", { token, body: { data: JSON.stringify(all) } });
    expect(res.status).toBe(200);
    expect(res.body.summary.complete).toBe(true);
    expect(res.body.certificate.fresh).toBe(true);
    const png = await call("GET", `/c/${res.body.certificate.id}.png`);
    expect(png.type).toBe("image/png");
  });

  test("garbage isn't a save", async () => {
    const { token } = await newPlayer();
    expect((await call("PUT", "/api/saves/curb", { token, body: { data: "{nope" } })).status).toBe(400);
    expect((await call("PUT", "/api/saves/zork", { token, body: { data: "{}" } })).status).toBe(404);
    expect((await call("PUT", "/api/saves/curb", { body: { data: curbSave([1]) } })).status).toBe(401);
  });

  test("finishing a game issues one certificate, with a real PNG", async () => {
    const { token, player } = await newPlayer("Lieutenant Fan");
    const all = [1, 2, 3, 4, 5];
    const save = JSON.stringify({ current_case: 5, cleared: all, tries: { 1: 1, 2: 2, 3: 1, 4: 3, 5: 1 }, cards: [] });
    const first = await call("PUT", "/api/saves/lieutenant", { token, body: { data: save } });
    expect(first.body.certificate.fresh).toBe(true);
    expect(first.body.certificate.name).toBe("Lieutenant Fan");
    const again = await call("PUT", "/api/saves/lieutenant", { token, body: { data: save } });
    expect(again.body.certificate.fresh).toBe(false);
    expect(again.body.certificate.id).toBe(first.body.certificate.id);
    const id = first.body.certificate.id;
    const page = await call("GET", `/c/${id}`);
    expect(page.status).toBe(200);
    expect(page.body).toContain('property="og:image" content="https://dunderquest.test/c/');
    expect(page.body).toContain("linkedin.com/profile/add");
    expect(page.body).toContain(`data-owner="${player.id}"`);
    const png = await call("GET", `/c/${id}.png`);
    expect(png.type).toBe("image/png");
    expect([...png.body.slice(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
    // Renaming the player renames the certificate that carried the old name.
    await call("PATCH", "/api/me", { token, body: { name: "Columbo Junior" } });
    const me = await call("GET", "/api/me", { token });
    expect(me.body.certificates[0].name).toBe("Columbo Junior");
    // Each save says when it was last played, for "continue where you left off".
    expect(Object.values(me.body.saves).every((s) => typeof (s as { played: unknown }).played === "number")).toBe(true);
    expect((await call("PATCH", `/api/certificates/${id}`, { token, body: { name: "R. Lancer" } })).body.name).toBe("R. Lancer");
    const other = await newPlayer();
    expect((await call("PATCH", `/api/certificates/${id}`, { token: other.token, body: { name: "Thief" } })).status).toBe(404);
  });
});

describe("leaderboards", () => {
  test("ranked by levels, then fewest tries, and I see my own rank", async () => {
    const fresh = d1(":memory:");
    const saved = env.DB;
    env.DB = fresh;
    try {
      const a = await newPlayer("Alpha Player");
      const b = await newPlayer("Bravo Player");
      const c = await newPlayer("Charlie Player");
      await call("PUT", "/api/saves/curb", { token: a.token, body: { data: curbSave([1, 2], { 1: 5, 2: 5 }) } });
      await call("PUT", "/api/saves/curb", { token: b.token, body: { data: curbSave([1, 2], { 1: 2, 2: 2 }) } });
      await call("PUT", "/api/saves/curb", { token: c.token, body: { data: curbSave([1, 2, 3], { 1: 9, 2: 9, 3: 9 }) } });
      const board = await call("GET", "/api/leaderboard?game=curb", { token: a.token });
      expect(board.body.rows.map((r: { name: string }) => r.name)).toEqual(["Charlie Player", "Bravo Player", "Alpha Player"]);
      expect(board.body.rows[1].line).toBe("4 tries");
      expect(board.body.me.rank).toBe(3);
      expect(board.body.players).toBe(3);
      const all = await call("GET", "/api/leaderboard?game=all", { token: b.token });
      expect(all.body.rows[0].name).toBe("Charlie Player");
      expect(all.body.me.rank).toBe(2);
      expect((await call("GET", "/api/leaderboard?game=zork")).status).toBe(404);
    } finally {
      env.DB = saved;
    }
  });
});

describe("screenshots", () => {
  // A 1x1 PNG.
  const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

  test("upload, view with its own preview, and delete", async () => {
    const { token, player } = await newPlayer("Shutter Bug");
    const form = new FormData();
    form.set("game", "prince");
    form.set("caption", "Sealed my first commit!\u0000");
    form.set("image", new File([PNG], "shot.png", { type: "image/png" }));
    const res = await call("POST", "/api/shots", { token, body: form });
    expect(res.status).toBe(201);
    expect(res.body.caption).toBe("Sealed my first commit!");
    const page = await call("GET", res.body.url);
    expect(page.body).toContain(`<meta property="og:image" content="https://dunderquest.test/s/${res.body.id}.png">`);
    expect(page.body).toContain('<meta property="og:image:width" content="1">');
    expect(page.body).toContain("Shutter Bug");
    const img = await call("GET", res.body.image);
    expect(img.type).toBe("image/png");
    expect(img.body.length).toBe(PNG.length);
    const other = await newPlayer();
    expect((await call("DELETE", `/api/shots/${res.body.id}`, { token: other.token })).status).toBe(404);
    expect((await call("DELETE", `/api/shots/${res.body.id}`, { token })).status).toBe(200);
    expect((await call("GET", res.body.url)).status).toBe(404);
    expect(player.id).toBeTruthy();
  });

  test("only PNG and JPEG", async () => {
    const { token } = await newPlayer();
    const form = new FormData();
    form.set("game", "prince");
    form.set("image", new File([new TextEncoder().encode("<svg/>")], "x.svg", { type: "image/svg+xml" }));
    expect((await call("POST", "/api/shots", { token, body: form })).status).toBe(400);
  });
});

describe("profiles", () => {
  test("a public profile with a card image", async () => {
    const { token, player } = await newPlayer("Profile Person");
    await call("PUT", "/api/saves/prince", { token, body: { data: JSON.stringify({ cleared: { 1: 30.5, 2: 41 } }) } });
    const page = await call("GET", `/u/${player.id}`);
    expect(page.status).toBe(200);
    expect(page.body).toContain("Profile Person");
    expect(page.body).toContain("2 of 5 rooms");
    expect(page.body).toContain(`/u/${player.id}.png?v=`);
    const png = await call("GET", `/u/${player.id}.png`);
    expect(png.type).toBe("image/png");
  });
});

describe("google", () => {
  test("signing in on a second device brings that device's progress along", async () => {
    // Device one: plays, then links Google.
    const one = await newPlayer("Device One");
    await call("PUT", "/api/saves/curb", { token: one.token, body: { data: curbSave([1, 2]) } });
    const link = await call("POST", "/api/auth/google", { token: one.token, body: { credential: await idToken("sub-123") } });
    expect(link.status).toBe(200);
    expect(link.body.token).toBe("");
    expect(link.body.player.id).toBe(one.player.id);
    // Device two: plays anonymously, then signs in with the same Google account.
    const two = await newPlayer("Device Two");
    await call("PUT", "/api/saves/curb", { token: two.token, body: { data: curbSave([3]) } });
    await call("PUT", "/api/saves/prince", { token: two.token, body: { data: JSON.stringify({ cleared: { 1: 12 } }) } });
    const signIn = await call("POST", "/api/auth/google", { token: two.token, body: { credential: await idToken("sub-123") } });
    expect(signIn.body.player.id).toBe(one.player.id);
    expect(signIn.body.token).toBeTruthy();
    const me = await call("GET", "/api/me", { token: signIn.body.token });
    expect(me.body.saves.curb.cleared).toEqual([1, 2, 3]);
    expect(me.body.saves.prince.count).toBe(1);
    expect(me.body.player.google).toBe(true);
    // Device two's anonymous player is gone.
    expect((await call("GET", "/api/me", { token: two.token })).status).toBe(401);
    // A fresh browser signing in gets the account.
    const fresh = await call("POST", "/api/auth/google", { body: { credential: await idToken("sub-123") } });
    expect(fresh.body.player.id).toBe(one.player.id);
  });

  test("forged, expired or foreign tokens are refused", async () => {
    expect((await call("POST", "/api/auth/google", { body: { credential: await idToken("x", { aud: "someone-else" }) } })).status).toBe(401);
    expect((await call("POST", "/api/auth/google", { body: { credential: await idToken("x", { exp: 1000 }) } })).status).toBe(401);
    expect((await call("POST", "/api/auth/google", { body: { credential: await idToken("x", { iss: "evil.com" }) } })).status).toBe(401);
    const good = await idToken("x");
    const forged = good.slice(0, good.lastIndexOf(".") + 1) + b64(new Uint8Array(256));
    expect((await call("POST", "/api/auth/google", { body: { credential: forged } })).status).toBe(401);
  });
});

describe("feedback", () => {
  type Row = { id: string; player_id: string | null; game: string; kind: string; rating: number | null; message: string; contact: string; page: string; context: string; agent: string; status: string };
  const row = (id: string) => env.DB.prepare("SELECT * FROM feedback WHERE id = ?").bind(id).first<Row>();

  test("anyone can send it, guest or player, and it's kept cleaned", async () => {
    const guest = await call("POST", "/api/feedback", {
      body: { game: "curb", kind: "bug", rating: 4, message: "  Scene 3\r\n\r\n\r\n\r\nwon't load\u0007 ", contact: "me@example.com\nhi", page: "https://evil.example/curb/play/?x=1", context: "Last cleared: The Regift" },
    });
    expect(guest.status).toBe(201);
    const kept = await row(guest.body.id);
    expect(kept).toMatchObject({ player_id: null, game: "curb", kind: "bug", rating: 4, message: "Scene 3\n\nwon't load", contact: "me@example.com hi", page: "/curb/play/", context: "Last cleared: The Regift", status: "new" });
    const { token, player } = await newPlayer("Feedback Fan");
    const mine = await call("POST", "/api/feedback", { token, body: { kind: "idea", message: "More games please", rating: 9 } });
    expect(mine.status).toBe(201);
    expect(await row(mine.body.id)).toMatchObject({ player_id: player.id, game: "", kind: "idea", rating: null });
  });

  test("an empty message or an unknown game is refused, an unknown kind is 'other'", async () => {
    expect((await call("POST", "/api/feedback", { body: { message: " a " } })).status).toBe(400);
    expect((await call("POST", "/api/feedback", { body: { game: "nope", message: "hello there" } })).status).toBe(400);
    const odd = await call("POST", "/api/feedback", { body: { kind: "rant", message: "hello there" } });
    expect((await row(odd.body.id))?.kind).toBe("other");
  });

  test("a bot that fills in the hidden box is thanked and nothing is kept", async () => {
    const before = await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback").first<{ n: number }>();
    const bot = await call("POST", "/api/feedback", { body: { message: "buy cheap things", website: "http://spam.example" } });
    expect(bot.status).toBe(201);
    const after = await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback").first<{ n: number }>();
    expect(after?.n).toBe(before?.n);
  });

  test("with Turnstile set up, the token is checked with Cloudflare before anything is kept", async () => {
    const realFetch = globalThis.fetch;
    const asked: { secret: string; response: string }[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.startsWith("https://challenges.cloudflare.com/turnstile/v0/siteverify")) return realFetch(input, init);
      const form = init?.body as FormData;
      const sent = { secret: String(form.get("secret")), response: String(form.get("response")) };
      asked.push(sent);
      return Response.json({ success: sent.response === "good-token" });
    }) as typeof fetch;
    env.TURNSTILE_SITE_KEY = "site-key";
    env.TURNSTILE_SECRET = "secret-key";
    try {
      expect((await call("GET", "/api/config")).body.turnstile).toBe("site-key");
      const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM feedback").first<{ n: number }>())?.n;
      const before = await count();
      expect((await call("POST", "/api/feedback", { body: { message: "no token at all" } })).status).toBe(403);
      expect((await call("POST", "/api/feedback", { body: { message: "a bad token", turnstile: "bad-token" } })).status).toBe(403);
      expect(await count()).toBe(before);
      const ok = await call("POST", "/api/feedback", { body: { message: "a good token", turnstile: "good-token" } });
      expect(ok.status).toBe(201);
      expect(asked.at(-1)).toEqual({ secret: "secret-key", response: "good-token" });
      expect(asked.length).toBe(2);
    } finally {
      globalThis.fetch = realFetch;
      env.TURNSTILE_SITE_KEY = "";
      env.TURNSTILE_SECRET = "";
    }
    // Without a secret, the site key isn't handed out, and nothing is checked.
    env.TURNSTILE_SITE_KEY = "site-key";
    expect((await call("GET", "/api/config")).body.turnstile).toBe("");
    expect((await call("POST", "/api/feedback", { body: { message: "no Turnstile yet" } })).status).toBe(201);
    env.TURNSTILE_SITE_KEY = "";
  });

  test("deleting a player deletes their feedback", async () => {
    const { token } = await newPlayer();
    const sent = await call("POST", "/api/feedback", { token, body: { message: "Forget me later" } });
    expect(await row(sent.body.id)).not.toBeNull();
    expect((await call("DELETE", "/api/me", { token })).status).toBe(200);
    expect(await row(sent.body.id)).toBeNull();
  });
});

describe("the Dunder Club", () => {
  type Member = { id: string; email: string; token: string; status: string; source: string; confirmed_at: number | null };
  const member = (email: string) => env.DB.prepare("SELECT * FROM club_members WHERE email = ?").bind(email).first<Member>();
  const join = async (claims: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    call("POST", "/api/club", { body: { credential: await idToken("sub-club", claims), ...extra } });

  test("joining with Google keeps the address Google verified, and nothing from the player", async () => {
    const { token } = await newPlayer("Club Fan");
    const res = await call("POST", "/api/club", {
      token, body: { credential: await idToken("sub-ada", { email: "Ada@Example.com", email_verified: true }), source: "home" },
    });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true, email: "ada@example.com", already: false });
    const kept = await member("ada@example.com");
    expect(kept).toMatchObject({ status: "member", source: "home" });
    expect(kept!.token).toMatch(/^[a-z0-9]{24}$/);
    // Joining again is fine, and says so.
    const again = await join({ email: "ada@example.com", email_verified: true });
    expect(again.body).toEqual({ ok: true, email: "ada@example.com", already: true });
    // The player row knows nothing about it.
    const me = await call("GET", "/api/me", { token });
    expect(JSON.stringify(me.body)).not.toContain("ada@example.com");
  });

  test("no verified email or a bad sign-in are turned away, and nothing is kept", async () => {
    const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM club_members").first<{ n: number }>())?.n;
    const before = await count();
    expect((await join({ email: "unverified@example.com", email_verified: false })).status).toBe(400);
    expect((await join({})).status).toBe(400);
    expect((await join({ email: "x@example.com", email_verified: true, aud: "someone-else" })).status).toBe(401);
    expect((await call("POST", "/api/club", { body: { credential: "not.a.token" } })).status).toBe(401);
    expect(await count()).toBe(before);
  });

  test("with Google sign-in switched off, the club isn't open", async () => {
    env.GOOGLE_CLIENT_ID = "";
    try {
      expect((await join({ email: "early@example.com", email_verified: true })).status).toBe(503);
    } finally {
      env.GOOGLE_CLIENT_ID = CLIENT_ID;
    }
  });

  describe("by email", () => {
    type Sent = { from: string; to: string; subject: string; text: string; html: string };
    let sent: Sent[] = [];
    let resendDown = false;
    const realFetch = globalThis.fetch;
    const typed = (email: string, extra: Record<string, unknown> = {}) => call("POST", "/api/club", { body: { email, ...extra } });
    const linkOf = (mail: Sent) => /https:\/\/dunderquest\.com\/club\/confirm\/\?t=([a-z0-9]+)/.exec(mail.text)?.[1];

    beforeAll(() => {
      const before = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url !== "https://api.resend.com/emails") return before(input, init);
        expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
        if (resendDown) return Response.json({ name: "internal_server_error", message: "down" }, { status: 500 });
        sent.push(JSON.parse(String(init?.body)));
        return Response.json({ id: `mail-${sent.length}` });
      }) as typeof fetch;
      env.RESEND_API_KEY = "re_test";
    });
    afterAll(() => {
      globalThis.fetch = realFetch;
      env.RESEND_API_KEY = "";
    });

    test("an address typed in waits for its link, and is a member once it's clicked", async () => {
      expect((await call("GET", "/api/config")).body.clubEmail).toBe(true);
      sent = [];
      const res = await typed(" Cy@Example.com ", { source: "home" });
      expect(res.status).toBe(202);
      expect(res.body).toEqual({ ok: true, pending: true, email: "cy@example.com" });
      expect(await member("cy@example.com")).toMatchObject({ status: "pending", source: "home", confirmed_at: null });
      expect(sent.length).toBe(1);
      expect(sent[0]).toMatchObject({ from: CLUB_FROM, to: "cy@example.com", subject: "Confirm you'd like to join the Dunder Club" });
      const token = linkOf(sent[0]);
      expect(token).toBe((await member("cy@example.com"))!.token);
      expect(sent[0].html).toContain(`/club/confirm/?t=${token}`);

      // Asking again straight away sends nothing more.
      expect((await typed("cy@example.com")).status).toBe(202);
      expect(sent.length).toBe(1);

      expect((await call("POST", "/api/club/confirm", { body: { token: "nosuchtoken0000000000000" } })).status).toBe(404);
      const ok = await call("POST", "/api/club/confirm", { body: { token } });
      expect(ok.body).toEqual({ ok: true, email: "cy@example.com", already: false });
      expect(await member("cy@example.com")).toMatchObject({ status: "member" });
      expect((await call("POST", "/api/club/confirm", { body: { token } })).body.already).toBe(true);
    });

    test("the answer never says who's on the list, and a member is sent nothing", async () => {
      sent = [];
      const res = await typed("cy@example.com");
      expect(res.status).toBe(202);
      expect(res.body).toEqual({ ok: true, pending: true, email: "cy@example.com" });
      expect(sent.length).toBe(0);
    });

    test("a waiting address is sent its link again after a while, with the same code", async () => {
      sent = [];
      await typed("dee@example.com");
      await env.DB.prepare("UPDATE club_members SET asked_at = asked_at - 3600 WHERE email = ?").bind("dee@example.com").run();
      await typed("dee@example.com");
      expect(sent.length).toBe(2);
      expect(linkOf(sent[1])).toBe(linkOf(sent[0]));
    });

    test("a link not clicked within a week is forgotten", async () => {
      sent = [];
      await typed("old@example.com");
      const token = linkOf(sent[0]);
      await env.DB.prepare("UPDATE club_members SET asked_at = asked_at - ? WHERE email = ?").bind(CONFIRM_TTL + 1, "old@example.com").run();
      expect((await call("POST", "/api/club/confirm", { body: { token } })).status).toBe(404);
      expect(await member("old@example.com")).toBeNull();
    });

    test("Google vouching for a waiting address makes it a member", async () => {
      await typed("eve@example.com");
      expect((await member("eve@example.com"))!.status).toBe("pending");
      const res = await join({ email: "eve@example.com", email_verified: true });
      expect(res.body).toEqual({ ok: true, email: "eve@example.com", already: false });
      expect((await member("eve@example.com"))!.status).toBe("member");
    });

    test("a bad address, a bot, a failed bot check or a failed send keeps nothing", async () => {
      const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM club_members").first<{ n: number }>())?.n;
      sent = [];
      const before = await count();
      expect((await typed("not an address")).status).toBe(400);
      expect((await typed("bot@example.com", { website: "http://spam.example" })).status).toBe(202);
      resendDown = true;
      try {
        expect((await typed("unlucky@example.com")).status).toBe(502);
      } finally {
        resendDown = false;
      }
      env.TURNSTILE_SITE_KEY = "site-key";
      env.TURNSTILE_SECRET = "secret-key";
      try {
        expect((await typed("robot@example.com")).status).toBe(403);
      } finally {
        env.TURNSTILE_SITE_KEY = "";
        env.TURNSTILE_SECRET = "";
      }
      expect(await count()).toBe(before);
      expect(sent.length).toBe(0);
    });
  });

  test("without Resend's key, joining by email is closed and the form says Google only", async () => {
    expect((await call("GET", "/api/config")).body.clubEmail).toBe(false);
    expect((await call("POST", "/api/club", { body: { email: "typed@example.com" } })).status).toBe(503);
    expect(await member("typed@example.com")).toBeNull();
  });

  test("leaving deletes the address, from the page or with a mail app's one-click POST", async () => {
    await join({ email: "bob@example.com", email_verified: true });
    const ada = await member("ada@example.com");
    const left = await call("POST", "/api/club/leave", { body: { token: ada!.token } });
    expect(left.body).toEqual({ ok: true, left: true });
    expect(await member("ada@example.com")).toBeNull();

    const bob = await member("bob@example.com");
    const res = await worker.fetch(new Request(`https://dunderquest.test/api/club/leave?t=${bob!.token}`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click",
    }), env, ctx);
    expect(res.status).toBe(200);
    expect(await member("bob@example.com")).toBeNull();
    // Already gone is still fine.
    expect((await call("POST", "/api/club/leave", { body: { token: bob!.token } })).body).toEqual({ ok: true, left: false });
  });
});

describe("the newsletter", () => {
  test("a body's light Markdown becomes safe HTML and plain text", () => {
    const { html, text } = renderBody("## New game\n\nIt's **out**: [play it](https://dunderquest.com/grid/) <now>\nor https://x.example/a.\n\n\n\nBye");
    expect(html).toContain("<h2");
    expect(html).toContain("<strong>out</strong>");
    expect(html).toContain('<a href="https://dunderquest.com/grid/"');
    expect(html).toContain("&lt;now&gt;<br>");
    expect(html).toContain('<a href="https://x.example/a."');
    expect(html).not.toContain("<now>");
    expect(text).toBe("New game\n\nIt's out: play it (https://dunderquest.com/grid/) <now>\nor https://x.example/a.\n\nBye");
  });

  test("each copy carries its own unsubscribe link, the one-click headers and the postal address", () => {
    const mail = newsletterMail("https://dunderquest.com", "tok123tok123tok123", "Hi", "Hello", "PO Box 1, Town", "m1");
    expect(mail.headers).toEqual({
      "List-Unsubscribe": "<https://dunderquest.com/api/club/leave?t=tok123tok123tok123>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    expect(mail.text).toContain("https://dunderquest.com/club/leave/?t=tok123tok123tok123");
    expect(mail.html).toContain("/club/leave/?t=tok123tok123tok123");
    expect(mail.text).toContain("PO Box 1, Town");
    expect(mail.html).toContain("PO Box 1, Town");
  });

  test("the join-by-email mail carries its link, and says what happens if it's ignored", () => {
    const mail = confirmMail("https://dunderquest.com", "tok123tok123tok123");
    expect(mail.text).toContain("https://dunderquest.com/club/confirm/?t=tok123tok123tok123");
    expect(mail.html).toContain('href="https://dunderquest.com/club/confirm/?t=tok123tok123tok123"');
    expect(mail.text).toContain("Ignore this email");
    expect(mail.headers).toBeUndefined();
  });
});
