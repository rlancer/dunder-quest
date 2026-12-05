// The admin area's newsletter sender (stats/src/server/club.server.ts), on an
// in-memory SQLite with the site Worker's tables and a stand-in for Resend:
// bun test deploy/test

import { expect, mock, test } from "bun:test";
import { d1 } from "../dev";
import { ensureSchema } from "../src/db";

const DB = d1(":memory:");
const env: Record<string, unknown> = { SOCIAL_DB: DB, ALLOWED_EMAILS: "owner@example.test", RESEND_API_KEY: "re_x", CLUB_POSTAL_ADDRESS: "PO Box 9" };
mock.module("cloudflare:workers", () => ({ env }));
const { club, saveMailing, sendNext } = await import("../../stats/src/server/club.server");

test("a newsletter goes in batches of 100, stops at Resend's daily limit, and resumes without repeats", async () => {
  await ensureSchema(DB);
  for (let i = 0; i < 250; i++) {
    await DB.prepare("INSERT INTO club_members (id, email, token, status, created_at, confirmed_at, asked_at) VALUES (?, ?, ?, 'member', 1, ?, 1)")
      .bind(`m${i}`, `p${i}@example.test`, `tok${String(i).padStart(20, "0")}`, i).run();
  }
  // Someone who never confirmed gets nothing.
  await DB.prepare("INSERT INTO club_members (id, email, token, status, created_at, asked_at) VALUES ('px', 'pending@example.test', 'tokpendingpendingpending', 'pending', ?, ?)")
    .bind(Math.floor(Date.now() / 1000), Math.floor(Date.now() / 1000)).run();
  const realFetch = globalThis.fetch;
  const sent: string[] = [];
  let calls = 0;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    expect(String(url)).toBe("https://api.resend.com/emails/batch");
    calls++;
    if (calls === 2) return Response.json({ statusCode: 429, name: "daily_quota_exceeded", message: "Quota" }, { status: 429 });
    const batch = JSON.parse(String(init.body)) as { to: string; headers: Record<string, string>; text: string }[];
    for (const m of batch) {
      const token = `tok${m.to.match(/\d+/)![0].padStart(20, "0")}`;
      expect(m.headers["List-Unsubscribe"]).toBe(`<https://dunderquest.com/api/club/leave?t=${token}>`);
      expect(m.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
      expect(m.text).toContain("PO Box 9");
    }
    sent.push(...batch.map((m) => m.to));
    return Response.json({ data: batch.map((_, i) => ({ id: `e${calls}-${i}` })) });
  }) as typeof fetch;
  try {
    const id = await saveMailing("live", "", "Hi", "Body");
    expect(await sendNext("live", id)).toEqual({ sent: 100, remaining: 150, error: "" });
    const stopped = await sendNext("live", id);
    expect(stopped).toMatchObject({ sent: 0, remaining: 150 });
    expect(stopped.error).toContain("daily limit");
    expect((await club("live")).mailings[0]).toMatchObject({ status: "sending", delivered: 100 });
    // A mailing that has started can't be edited.
    await expect(saveMailing("live", id, "Changed", "Body")).rejects.toThrow();
    expect(await sendNext("live", id)).toEqual({ sent: 100, remaining: 50, error: "" });
    expect(await sendNext("live", id)).toEqual({ sent: 50, remaining: 0, error: "" });
    expect(sent.length).toBe(250);
    expect(new Set(sent).size).toBe(250);
    expect(sent).not.toContain("pending@example.test");
    expect((await club("live")).mailings[0]).toMatchObject({ status: "sent", delivered: 250 });
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("nothing goes out without a postal address", async () => {
  env.CLUB_POSTAL_ADDRESS = "";
  const id = await saveMailing("live", "", "Hi again", "Body");
  const r = await sendNext("live", id);
  expect(r.sent).toBe(0);
  expect(r.error).toContain("CLUB_POSTAL_ADDRESS");
  env.CLUB_POSTAL_ADDRESS = "PO Box 9";
});
