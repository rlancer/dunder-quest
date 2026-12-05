// The Dunder Club's public side: joining (with a confirmation mail, so only
// the owner of an address can put it on the list), confirming, and leaving.
// The newsletter itself is written and sent from the admin area
// (stats/src/server/club.server.ts). The mail goes through Resend (mail.ts).
//
// Members aren't tied to players: the club keeps an address, where it was
// given (`source`) and when, and nothing else.

import { type Env, now, randomId } from "./db";
import { CLUB_FROM, MailError, cleanEmail, confirmMail, sendMail, siteOrigin } from "./mail";

type Helpers = {
  json: (body: unknown, status?: number) => Response;
  body: <T>(request: Request) => Promise<Partial<T>>;
  limited: (request: Request, env: Env, key: string) => Promise<boolean>;
  humanEnough: (request: Request, env: Env, token: unknown) => Promise<boolean>;
};

/** Someone who never clicks the link is forgotten after this long. */
const PENDING_DAYS = 30;
/** A confirmation mail isn't sent to the same address more often than this, so the form can't be used to pester anyone. */
const ASK_AGAIN_SECONDS = 10 * 60;

type MemberRow = { id: string; email: string; token: string; status: string; asked_at: number; confirmed_at: number | null };

const tokenOf = (raw: unknown) => (typeof raw === "string" && /^[a-z0-9]{16,40}$/.test(raw) ? raw : "");

/** Where a link should point: the site the request came to, so dev.dunderquest.com's mail links there. */
function originOf(url: URL): string {
  if (url.hostname === "dev.dunderquest.com") return siteOrigin(true);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return url.origin;
  return siteOrigin(false);
}

async function join(request: Request, env: Env, url: URL, h: Helpers): Promise<Response> {
  const b = await h.body<{ email: string; over13: boolean; source: string; website: string; turnstile: string }>(request);
  // A bot that filled in the hidden box is thanked and forgotten.
  if (typeof b.website === "string" && b.website.trim()) return h.json({ ok: true }, 201);
  if (await h.limited(request, env, "club")) return h.json({ error: "That's a lot of sign-ups at once. Try again in a minute." }, 429);
  if (!(await h.humanEnough(request, env, b.turnstile))) {
    return h.json({ error: "We couldn't tell you're not a bot. Reload the page and try again." }, 403);
  }
  // On the real site, no key means no mail could go out: say so rather than
  // promise an email. Local runs and tests log the link instead (below).
  if (!env.RESEND_API_KEY && /(^|\.)dunderquest\.com$/.test(url.hostname)) {
    return h.json({ error: "The Dunder Club isn't open quite yet. Try again in a few days." }, 503);
  }
  const email = cleanEmail(b.email);
  if (!email) return h.json({ error: "That email doesn't look right." }, 400);
  if (b.over13 !== true) return h.json({ error: "The Dunder Club is for people who are 13 or over." }, 400);
  const source = typeof b.source === "string" && /^[a-z0-9:-]{1,40}$/.test(b.source) ? b.source : "";

  const t = now();
  await env.DB.prepare("DELETE FROM club_members WHERE status = 'pending' AND created_at < ?").bind(t - PENDING_DAYS * 86_400).run();
  let member = await env.DB.prepare("SELECT * FROM club_members WHERE email = ?").bind(email).first<MemberRow>();
  // Whatever happens, the answer is the same, so the form can't be used to
  // find out who's a member. A member already in gets no mail; an address
  // asked for a moment ago isn't asked again yet.
  if (member?.status === "member" || (member && t - member.asked_at < ASK_AGAIN_SECONDS)) return h.json({ ok: true }, 201);
  if (!member) {
    member = { id: randomId(10), email, token: randomId(24), status: "pending", asked_at: t, confirmed_at: null };
    await env.DB.prepare(
      "INSERT INTO club_members (id, email, token, status, source, created_at, asked_at) VALUES (?, ?, ?, 'pending', ?, ?, ?)",
    ).bind(member.id, email, member.token, source, t, t).run();
  } else {
    await env.DB.prepare("UPDATE club_members SET asked_at = ? WHERE id = ?").bind(t, member.id).run();
  }

  const mail = { from: env.CLUB_FROM || CLUB_FROM, to: email, ...confirmMail(originOf(url), member.token) };
  if (!env.RESEND_API_KEY) {
    // Local runs and tests: no key, so the link is logged instead of mailed.
    console.log(`[club] confirmation for ${email}: ${mail.text.split("\n\n")[2]}`);
    return h.json({ ok: true }, 201);
  }
  try {
    await sendMail(env.RESEND_API_KEY, mail, `confirm-${member.id}-${t}`);
  } catch (err) {
    console.error("[club] confirmation mail failed", err instanceof MailError ? `${err.name}: ${err.message}` : err);
    // Let them try again soon rather than in ten minutes.
    await env.DB.prepare("UPDATE club_members SET asked_at = 0 WHERE id = ?").bind(member.id).run();
    return h.json({ error: "We couldn't send the confirmation email just now. Try again in a little while." }, 503);
  }
  return h.json({ ok: true }, 201);
}

async function confirm(request: Request, env: Env, h: Helpers): Promise<Response> {
  const token = tokenOf((await h.body<{ token: string }>(request)).token);
  const member = token ? await env.DB.prepare("SELECT * FROM club_members WHERE token = ?").bind(token).first<MemberRow>() : null;
  if (!member) return h.json({ error: "That link doesn't work any more. It may have expired: join again and we'll send a new one." }, 404);
  if (member.status !== "member") {
    await env.DB.prepare("UPDATE club_members SET status = 'member', confirmed_at = ? WHERE id = ?").bind(now(), member.id).run();
  }
  return h.json({ ok: true, email: member.email, already: member.status === "member" });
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
  if (path === "/api/club/confirm") return confirm(request, env, h);
  if (path === "/api/club/leave") return leave(request, env, url, h);
  return null;
}
