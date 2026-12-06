// The Dunder Club's public side: joining and leaving. There are two ways in,
// and neither lets anyone put someone else's (or a made-up) address on the
// list:
//
// - With Google, which hands over an email address Google has already
//   checked, so the member is in at once.
// - With an email address typed into the form, which waits as 'pending'
//   until its owner clicks the link mailed to it (confirmMail in mail.ts,
//   sent through Resend). Nobody else ever sees whether an address is on the
//   list: every typed address gets the same answer. Pending addresses are
//   deleted after a week. Without RESEND_API_KEY this way in is closed.
//
// The newsletter itself is written and sent from the admin area
// (stats/src/server/club.server.ts), to members only.
//
// Members aren't tied to players, even when the same Google account signs a
// player in: the club keeps the address, where it was given (`source`) and
// when, and nothing else. Of the Google account it keeps only the email.

import { verifyGoogleToken } from "./auth";
import { type Env, now, randomId } from "./db";
import { CLUB_FROM, CONFIRM_TTL, cleanEmail, confirmMail, sendMail, siteOrigin } from "./mail";

type Helpers = {
  json: (body: unknown, status?: number) => Response;
  body: <T>(request: Request) => Promise<Partial<T>>;
  limited: (request: Request, env: Env, key: string) => Promise<boolean>;
  /** Cloudflare Turnstile's verdict; true where the site has no widget. */
  humanEnough: (request: Request, env: Env, token: unknown) => Promise<boolean>;
};

type JoinBody = {
  credential: string;
  email: string;
  source: string;
  /** Cloudflare Turnstile's token, for the email form, when the site has a widget. */
  turnstile: string;
  /** A field people never see: anything in it is a bot. */
  website: string;
};

/** The shortest wait before a pending address is sent its link again. */
export const RESEND_GAP = 10 * 60;

const tokenOf = (raw: unknown) => (typeof raw === "string" && /^[a-z0-9]{16,40}$/.test(raw) ? raw : "");
const sourceOf = (raw: unknown) => (typeof raw === "string" && /^[a-z0-9:-]{1,40}$/.test(raw) ? raw : "");

/** Whether this Worker can send the join-by-email link. /api/config says so, and the form shows the email box only then. */
export const clubEmailOpen = (env: Env) => Boolean(env.RESEND_API_KEY);

/** Forgets typed addresses whose link was never clicked. */
function purge(env: Env, t: number) {
  return env.DB.prepare("DELETE FROM club_members WHERE status = 'pending' AND asked_at < ?").bind(t - CONFIRM_TTL).run();
}

async function join(request: Request, env: Env, url: URL, h: Helpers): Promise<Response> {
  const b = await h.body<JoinBody>(request);
  if (typeof b.credential !== "string" && typeof b.email === "string") return joinByEmail(request, env, url, b, h);
  if (await h.limited(request, env, "club")) return h.json({ error: "That's a lot of sign-ups at once. Try again in a minute." }, 429);
  const clientId = env.GOOGLE_CLIENT_ID ?? "";
  if (!clientId) return h.json({ error: "The Dunder Club isn't open quite yet. Try again in a few days." }, 503);
  const claims = typeof b.credential === "string" ? await verifyGoogleToken(b.credential, clientId) : null;
  if (!claims) return h.json({ error: "Google didn't vouch for that sign-in. Try again." }, 401);
  const email = cleanEmail(claims.email);
  if (!email || !claims.emailVerified) {
    return h.json({ error: "Google hasn't confirmed that account's email address, so we can't use it. Try another account." }, 400);
  }
  const source = sourceOf(b.source);

  const existing = await env.DB.prepare("SELECT id, status FROM club_members WHERE email = ?").bind(email).first<{ id: string; status: string }>();
  const t = now();
  if (existing) {
    // A typed address still waiting for its link: Google has just vouched for it.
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

/**
 * An address typed into the form: kept as pending and sent the link that
 * confirms it. The answer is the same whether the address is new, waiting
 * or already a member, so the form can't be used to find out who's on the
 * list; a member is sent nothing, and a waiting address is sent its link
 * again at most every RESEND_GAP.
 */
async function joinByEmail(request: Request, env: Env, url: URL, b: Partial<JoinBody>, h: Helpers): Promise<Response> {
  const pending = (email: string) => h.json({ ok: true, pending: true, email }, 202);
  // A bot that filled in the hidden box is answered like anyone and forgotten.
  if (typeof b.website === "string" && b.website.trim()) return pending(cleanEmail(b.email));
  if (await h.limited(request, env, "club")) return h.json({ error: "That's a lot of sign-ups at once. Try again in a minute." }, 429);
  const apiKey = env.RESEND_API_KEY ?? "";
  if (!apiKey) return h.json({ error: "Joining by email isn't open yet. Join with Google instead." }, 503);
  const email = cleanEmail(b.email);
  if (!email) return h.json({ error: "That email address doesn't look right." }, 400);
  if (!(await h.humanEnough(request, env, b.turnstile))) return h.json({ error: "We couldn't tell you're not a bot. Reload the page and try again." }, 403);

  const t = now();
  await purge(env, t);
  const existing = await env.DB.prepare("SELECT id, token, status, asked_at FROM club_members WHERE email = ?")
    .bind(email).first<{ id: string; token: string; status: string; asked_at: number }>();
  if (existing && (existing.status === "member" || t - existing.asked_at < RESEND_GAP)) return pending(email);

  let id: string;
  let token: string;
  if (existing) {
    ({ id, token } = existing);
    await env.DB.prepare("UPDATE club_members SET asked_at = ? WHERE id = ?").bind(t, id).run();
  } else {
    id = randomId(10);
    token = randomId(24);
    await env.DB.prepare(
      `INSERT INTO club_members (id, email, token, status, source, created_at, confirmed_at, asked_at)
       VALUES (?, ?, ?, 'pending', ?, ?, NULL, ?)`,
    ).bind(id, email, token, sourceOf(b.source), t, t).run();
  }
  const origin = /^(localhost|127\.0\.0\.1)$/.test(url.hostname) ? url.origin : siteOrigin(/(^|[.-])dev\./.test(url.hostname));
  try {
    await sendMail(apiKey, { from: env.CLUB_FROM || CLUB_FROM, to: email, ...confirmMail(origin, token) }, `club-confirm-${id}-${t}`);
  } catch (err) {
    console.error("club confirm mail:", (err as Error).message);
    // Not sent, so not asked: a new address is forgotten, a waiting one may ask again at once.
    await (existing
      ? env.DB.prepare("UPDATE club_members SET asked_at = ? WHERE id = ?").bind(existing.asked_at, id)
      : env.DB.prepare("DELETE FROM club_members WHERE id = ? AND status = 'pending'").bind(id)).run();
    return h.json({ error: "We couldn't send the email just now. Try again in a few minutes, or join with Google." }, 502);
  }
  return pending(email);
}

/** The link in the join-by-email mail, through /club/confirm/'s button: the address becomes a member. */
async function confirm(env: Env, h: Helpers, raw: unknown): Promise<Response> {
  const token = tokenOf(raw);
  const t = now();
  await purge(env, t);
  const row = token
    ? await env.DB.prepare("SELECT id, email, status FROM club_members WHERE token = ?").bind(token).first<{ id: string; email: string; status: string }>()
    : null;
  if (!row) return h.json({ error: "This link has run out, or the address has left the club. Join again and we'll send a new one." }, 404);
  if (row.status !== "member") {
    await env.DB.prepare("UPDATE club_members SET status = 'member', confirmed_at = ? WHERE id = ?").bind(t, row.id).run();
  }
  return h.json({ ok: true, email: row.email, already: row.status === "member" });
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

/** /api/club, /api/club/confirm and /api/club/leave; null for any other path. */
export async function handleClub(request: Request, env: Env, url: URL, path: string, h: Helpers): Promise<Response | null> {
  if (request.method !== "POST") return null;
  if (path === "/api/club") return join(request, env, url, h);
  if (path === "/api/club/confirm") return confirm(env, h, (await h.body<{ token: string }>(request)).token);
  if (path === "/api/club/leave") return leave(request, env, url, h);
  return null;
}
