// The Dunder Club's public side: joining and leaving. You join by signing in
// with Google, which hands over an email address Google has already checked,
// so nobody can put someone else's (or a made-up) address on the list, and no
// confirmation mail is needed. The newsletter itself is written and sent from
// the admin area (stats/src/server/club.server.ts), through Resend (mail.ts).
//
// Members aren't tied to players, even when the same Google account signs a
// player in: the club keeps the address, where it was given (`source`) and
// when, and nothing else. Of the Google account it keeps only the email.

import { verifyGoogleToken } from "./auth";
import { type Env, now, randomId } from "./db";
import { cleanEmail } from "./mail";

type Helpers = {
  json: (body: unknown, status?: number) => Response;
  body: <T>(request: Request) => Promise<Partial<T>>;
  limited: (request: Request, env: Env, key: string) => Promise<boolean>;
};

const tokenOf = (raw: unknown) => (typeof raw === "string" && /^[a-z0-9]{16,40}$/.test(raw) ? raw : "");

async function join(request: Request, env: Env, h: Helpers): Promise<Response> {
  const b = await h.body<{ credential: string; over13: boolean; source: string }>(request);
  if (await h.limited(request, env, "club")) return h.json({ error: "That's a lot of sign-ups at once. Try again in a minute." }, 429);
  const clientId = env.GOOGLE_CLIENT_ID ?? "";
  if (!clientId) return h.json({ error: "The Dunder Club isn't open quite yet. Try again in a few days." }, 503);
  if (b.over13 !== true) return h.json({ error: "The Dunder Club is for people who are 13 or over." }, 400);
  const claims = typeof b.credential === "string" ? await verifyGoogleToken(b.credential, clientId) : null;
  if (!claims) return h.json({ error: "Google didn't vouch for that sign-in. Try again." }, 401);
  const email = cleanEmail(claims.email);
  if (!email || !claims.emailVerified) {
    return h.json({ error: "Google hasn't confirmed that account's email address, so we can't use it. Try another account." }, 400);
  }
  const source = typeof b.source === "string" && /^[a-z0-9:-]{1,40}$/.test(b.source) ? b.source : "";

  const existing = await env.DB.prepare("SELECT id, status FROM club_members WHERE email = ?").bind(email).first<{ id: string; status: string }>();
  const t = now();
  if (existing) {
    if (existing.status !== "member") {
      await env.DB.prepare("UPDATE club_members SET status = 'member', confirmed_at = ? WHERE id = ?").bind(t, existing.id).run();
    }
    return h.json({ ok: true, email, already: existing.status === "member" });
  }
  // `token` goes in every newsletter's unsubscribe link.
  await env.DB.prepare(
    `INSERT INTO club_members (id, email, token, status, source, created_at, confirmed_at, asked_at)
     VALUES (?, ?, ?, 'member', ?, ?, ?, ?)`,
  ).bind(randomId(10), email, randomId(24), source, t, t, t).run();
  return h.json({ ok: true, email, already: false }, 201);
}

/** Leaving deletes the address. Also the target of the one-click List-Unsubscribe POST (RFC 8058), with the token in the URL. */
async function leave(request: Request, env: Env, url: URL, h: Helpers): Promise<Response> {
  let token = tokenOf(url.searchParams.get("t"));
  if (!token && (request.headers.get("Content-Type") ?? "").includes("json")) token = tokenOf((await h.body<{ token: string }>(request)).token);
  const member = token ? await env.DB.prepare("SELECT id FROM club_members WHERE token = ?").bind(token).first<{ id: string }>() : null;
  if (member) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM club_deliveries WHERE member_id = ?").bind(member.id),
      env.DB.prepare("DELETE FROM club_members WHERE id = ?").bind(member.id),
    ]);
  }
  // Gone either way: an unknown token means they've already left.
  return h.json({ ok: true, left: Boolean(member) });
}

/** /api/club and /api/club/leave; null for any other path. */
export async function handleClub(request: Request, env: Env, url: URL, path: string, h: Helpers): Promise<Response | null> {
  if (request.method !== "POST") return null;
  if (path === "/api/club") return join(request, env, h);
  if (path === "/api/club/leave") return leave(request, env, url, h);
  return null;
}
