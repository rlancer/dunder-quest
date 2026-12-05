import { env } from "cloudflare:workers";
import {
  CLUB_FROM, MailError, type Mail, newsletterMail, sendBatch, sendMail, siteOrigin,
} from "../../../deploy/src/mail.ts";
import type { ClubData, Mailing, SendResult } from "../club";
import type { Site } from "../feedback";

/**
 * The Dunder Club's newsletter. People join on the site (deploy/src/club.ts),
 * which keeps them in the social D1 databases, as feedback is: SOCIAL_DB for
 * the live site, SOCIAL_DB_DEV for dev.dunderquest.com. This writes the
 * newsletter there and sends it through Resend, a batch at a time, keeping
 * who it reached in club_deliveries so a send can stop (Resend's free plan
 * sends 100 a day) and pick up where it left off.
 */

/** Resend takes at most 100 emails a batch. */
const BATCH = 100;
/** Someone who never confirms is forgotten after this long (the site Worker does the same). */
const PENDING_DAYS = 30;

function db(site: Site): D1Database | undefined {
  return site === "dev" ? env.SOCIAL_DB_DEV : env.SOCIAL_DB;
}

const now = () => Math.floor(Date.now() / 1000);

function randomId(length = 10): string {
  const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";
  return [...crypto.getRandomValues(new Uint8Array(length))].map((b) => alphabet[b % alphabet.length]).join("");
}

/** The site's database, if it has the club's tables yet (the site Worker makes them). */
async function ready(site: Site): Promise<D1Database | null> {
  const d = db(site);
  if (!d) return null;
  const row = await d.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'club_mailings'").first<{ ok: number }>();
  return row ? d : null;
}

const from = () => (env.CLUB_FROM as string | undefined) || CLUB_FROM;
const postal = () => ((env.CLUB_POSTAL_ADDRESS as string | undefined) ?? "").trim();
const apiKey = () => (env.RESEND_API_KEY as string | undefined) ?? "";
/** Tests go to the first address allowed into the admin area: the owner's. */
const testAddress = () => (env.ALLOWED_EMAILS as string).split(",")[0].trim();

export async function club(site: Site): Promise<ClubData> {
  const setup = { from: from(), postal: postal(), hasKey: Boolean(apiKey()), testTo: testAddress() };
  const d = await ready(site);
  if (!d) return { ready: false, counts: { members: 0, pending: 0, week: 0 }, members: [], mailings: [], setup };
  const t = now();
  await d.prepare("DELETE FROM club_members WHERE status = 'pending' AND created_at < ?").bind(t - PENDING_DAYS * 86_400).run();
  const counts = await d.prepare(
    `SELECT SUM(status = 'member') AS members, SUM(status = 'pending') AS pending,
       SUM(status = 'member' AND confirmed_at >= ?) AS week FROM club_members`,
  ).bind(t - 7 * 86_400).first<Record<string, number | null>>();
  const { results: members } = await d.prepare(
    "SELECT id, email, source, confirmed_at FROM club_members WHERE status = 'member' ORDER BY confirmed_at DESC LIMIT 5000",
  ).all<{ id: string; email: string; source: string; confirmed_at: number }>();
  const { results: mailings } = await d.prepare(
    `SELECT m.*, (SELECT COUNT(*) FROM club_deliveries d WHERE d.mailing_id = m.id) AS delivered
     FROM club_mailings m ORDER BY m.created_at DESC LIMIT 50`,
  ).all<Mailing>();
  const n = (v: number | null | undefined) => Number(v ?? 0);
  return {
    ready: true,
    counts: { members: n(counts?.members), pending: n(counts?.pending), week: n(counts?.week) },
    members: members.map((m) => ({ id: m.id, email: m.email, source: m.source, joined: m.confirmed_at })),
    mailings,
    setup,
  };
}

/** Saves a draft (a new one when `id` is empty); a mailing that has started sending can't change. */
export async function saveMailing(site: Site, id: string, subject: string, body: string): Promise<string> {
  const d = await ready(site);
  if (!d) throw new Error("No club tables in this database yet.");
  const t = now();
  if (!id) {
    id = randomId(10);
    await d.prepare("INSERT INTO club_mailings (id, subject, body, status, created_at, updated_at) VALUES (?, ?, ?, 'draft', ?, ?)")
      .bind(id, subject, body, t, t).run();
    return id;
  }
  const res = await d.prepare("UPDATE club_mailings SET subject = ?, body = ?, updated_at = ? WHERE id = ? AND status = 'draft'")
    .bind(subject, body, t, id).run();
  if (!res.meta.changes) throw new Error("That one has already been sent, so it can't change. Start a new one.");
  return id;
}

export async function deleteMailing(site: Site, id: string): Promise<void> {
  const d = await ready(site);
  if (!d) return;
  await d.prepare("DELETE FROM club_mailings WHERE id = ? AND status = 'draft'").bind(id).run();
}

export async function removeMember(site: Site, id: string): Promise<void> {
  const d = await ready(site);
  if (!d) return;
  await d.batch([
    d.prepare("DELETE FROM club_deliveries WHERE member_id = ?").bind(id),
    d.prepare("DELETE FROM club_members WHERE id = ?").bind(id),
  ]);
}

function explain(err: unknown): string {
  if (err instanceof MailError) {
    if (err.name === "daily_quota_exceeded") return "Resend's daily limit is used up (100 a day on the free plan). It resets at midnight UTC: resume then.";
    if (err.name === "monthly_quota_exceeded") return "Resend's monthly limit is used up. Resume next month, or move to a paid plan.";
    if (err.name === "rate_limit_exceeded") return "Resend asked us to slow down. Resume in a minute.";
    return `Resend said: ${err.message} (${err.name})`;
  }
  return err instanceof Error ? err.message : String(err);
}

async function mailing(d: D1Database, id: string) {
  const m = await d.prepare("SELECT * FROM club_mailings WHERE id = ?").bind(id).first<Mailing>();
  if (!m) throw new Error("No such mailing.");
  return m;
}

/** One copy to the owner, marked as a test, with a dummy unsubscribe link. */
export async function sendTest(site: Site, id: string): Promise<SendResult> {
  const d = await ready(site);
  if (!d) return { sent: 0, remaining: 0, error: "No club tables in this database yet." };
  if (!apiKey()) return { sent: 0, remaining: 0, error: "Set RESEND_API_KEY first (see stats/README.md)." };
  const m = await mailing(d, id);
  const copy = newsletterMail(siteOrigin(site === "dev"), "test", `[Test] ${m.subject}`, m.body, postal() || "(postal address not set yet)", m.id);
  try {
    await sendMail(apiKey(), { from: from(), to: testAddress(), ...copy });
    return { sent: 1, remaining: 0, error: "" };
  } catch (err) {
    return { sent: 0, remaining: 0, error: explain(err) };
  }
}

/**
 * Sends the next batch of a mailing to members it hasn't reached yet. The page
 * calls this until nothing remains or it answers with an error (Resend's
 * daily limit, most often), and it can be resumed later.
 */
export async function sendNext(site: Site, id: string): Promise<SendResult> {
  const d = await ready(site);
  if (!d) return { sent: 0, remaining: 0, error: "No club tables in this database yet." };
  if (!apiKey()) return { sent: 0, remaining: 0, error: "Set RESEND_API_KEY first (see stats/README.md)." };
  if (!postal()) return { sent: 0, remaining: 0, error: "Set CLUB_POSTAL_ADDRESS first: bulk mail has to carry a postal address." };
  const m = await mailing(d, id);
  if (m.status === "draft") await d.prepare("UPDATE club_mailings SET status = 'sending' WHERE id = ?").bind(id).run();
  const pendingSql = `FROM club_members c WHERE c.status = 'member'
    AND NOT EXISTS (SELECT 1 FROM club_deliveries d WHERE d.mailing_id = ? AND d.member_id = c.id)`;
  const { results: batch } = await d.prepare(`SELECT c.id, c.email, c.token ${pendingSql} ORDER BY c.confirmed_at LIMIT ${BATCH}`)
    .bind(id).all<{ id: string; email: string; token: string }>();
  const origin = siteOrigin(site === "dev");
  let sent = 0;
  let error = "";
  if (batch.length) {
    const mails: Mail[] = batch.map((r) => ({ from: from(), to: r.email, ...newsletterMail(origin, r.token, m.subject, m.body, postal(), m.id) }));
    try {
      // The same batch asked twice (a retry, a second tab) is sent once: Resend keeps the key for a day.
      const ids = await sendBatch(apiKey(), mails, `${id}-${batch[0].id}-${batch.length}`);
      const t = now();
      await d.batch(batch.map((r, i) => d.prepare(
        "INSERT OR IGNORE INTO club_deliveries (mailing_id, member_id, sent_at, message_id) VALUES (?, ?, ?, ?)",
      ).bind(id, r.id, t, ids[i] ?? "")));
      sent = batch.length;
    } catch (err) {
      error = explain(err);
    }
  }
  const left = await d.prepare(`SELECT COUNT(*) AS n ${pendingSql}`).bind(id).first<{ n: number }>();
  const remaining = left?.n ?? 0;
  if (!remaining && !error) {
    await d.prepare("UPDATE club_mailings SET status = 'sent', sent_at = COALESCE(sent_at, ?) WHERE id = ?").bind(now(), id).run();
  }
  return { sent, remaining, error };
}
