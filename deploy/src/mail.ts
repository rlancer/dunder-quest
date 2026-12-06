// The Dunder Club's email: the newsletter the admin area (stats/) sends to
// members, through Resend's API (https://resend.com/docs), which
// allows newsletters to an opted-in list as long as each one carries a
// visible unsubscribe link, the List-Unsubscribe headers and a postal
// address. Cloudflare's own Email Service is for transactional mail only,
// which is why this isn't on it.
//
// Used by stats/src/server/club.server.ts for the newsletter, and by
// deploy/src/club.ts for the address check and the one mail the Worker
// sends itself: the link that confirms an address typed into the join form.
// Keep it free of anything but fetch.

const RESEND = "https://api.resend.com";

/** Who the club's mail is from when nothing else is set (CLUB_FROM). Its domain must be verified in Resend. */
export const CLUB_FROM = "Dunder Club <club@updates.dunderquest.com>";

/** One email as Resend's /emails takes it. */
export interface Mail {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
  tags?: { name: string; value: string }[];
}

/** Resend turned an email down; `name` is its error name, e.g. daily_quota_exceeded. */
export class MailError extends Error {
  constructor(readonly status: number, readonly name: string, message: string) {
    super(message);
  }
}

async function post(apiKey: string, path: string, body: unknown, idempotencyKey?: string): Promise<unknown> {
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey.slice(0, 256);
  const res = await fetch(`${RESEND}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  const out = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
  if (!res.ok) throw new MailError(res.status, out.name ?? "error", out.message ?? `Resend answered ${res.status}.`);
  return out;
}

/** Sends one email; returns Resend's id for it. */
export async function sendMail(apiKey: string, mail: Mail, idempotencyKey?: string): Promise<string> {
  const out = (await post(apiKey, "/emails", mail, idempotencyKey)) as { id?: string };
  return out.id ?? "";
}

/** Sends up to 100 emails in one request; returns their ids in the same order. */
export async function sendBatch(apiKey: string, mails: Mail[], idempotencyKey?: string): Promise<string[]> {
  if (mails.length > 100) throw new Error("Resend takes at most 100 emails a batch.");
  const out = (await post(apiKey, "/emails/batch", mails, idempotencyKey)) as { data?: { id: string }[] };
  return (out.data ?? []).map((d) => d.id);
}

// ---- Addresses ----

/** A cleaned, lower-case email address, or "" if it doesn't look like one. */
export function cleanEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || /[\s<>()[\]\\,;:"]/.test(email)) return "";
  const at = email.lastIndexOf("@");
  if (at < 1) return "";
  const domain = email.slice(at + 1);
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) || domain.split(".").some((p) => !p || p.startsWith("-") || p.endsWith("-"))) return "";
  return email;
}

/** The site a database belongs to: links in its mail go there. */
export function siteOrigin(dev: boolean): string {
  return dev ? "https://dev.dunderquest.com" : "https://dunderquest.com";
}

export const leaveUrl = (origin: string, token: string) => `${origin}/club/leave/?t=${token}`;
/** Where the join-by-email mail's link goes: a page with a button, so a mail scanner opening the link can't join anyone. */
export const confirmUrl = (origin: string, token: string) => `${origin}/club/confirm/?t=${token}`;
/** RFC 8058's one-click unsubscribe: mail apps POST here, with no page in between. */
export const oneClickUrl = (origin: string, token: string) => `${origin}/api/club/leave?t=${token}`;

// ---- Writing ----

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * A newsletter's body, written as plain text with a little Markdown:
 * paragraphs split by a blank line, "## " headings, **bold**, [links](https://...)
 * and bare https:// links. Returns the HTML and the plain text.
 */
export function renderBody(body: string): { html: string; text: string } {
  const blocks = body.replace(/\r\n?/g, "\n").trim().split(/\n{2,}/).filter((b) => b.trim());
  const inline = (raw: string) => {
    const links: string[] = [];
    // Links first, out of the way of escaping.
    let s = raw.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label: string, url: string) => {
      links.push(`<a href="${escapeHtml(url)}" style="color:#b8501d">${escapeHtml(label)}</a>`);
      return `\u0000${links.length - 1}\u0000`;
    });
    s = escapeHtml(s)
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, pre: string, url: string) => `${pre}<a href="${url}" style="color:#b8501d">${url}</a>`)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => links[Number(i)]);
  };
  const html = blocks.map((b) => {
    const t = b.trim();
    if (t.startsWith("## ")) return `<h2 style="margin:28px 0 8px;font-size:20px;line-height:1.3;color:#15122a">${inline(t.slice(3))}</h2>`;
    return `<p style="margin:0 0 16px">${inline(t)}</p>`;
  }).join("\n");
  const text = blocks.map((b) => b.trim()
    .replace(/^## /, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1 ($2)")).join("\n\n");
  return { html, text };
}

function layout(inner: string, foot: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4efe6">
<div style="max-width:560px;margin:0 auto;padding:28px 20px;font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#2a2420">
<p style="margin:0 0 22px;font-weight:700;letter-spacing:0.04em;color:#15122a">DUNDER CLUB</p>
${inner}
<hr style="margin:32px 0 16px;border:0;border-top:1px solid #ddd3c4">
<div style="font-size:13px;line-height:1.5;color:#7a6e66">${foot}</div>
</div>
</body></html>`;
}

/**
 * One member's copy of a newsletter, with their own unsubscribe link in the
 * footer and in the List-Unsubscribe headers. `postal` is the sender's postal
 * address, which bulk mail must carry (CAN-SPAM, and Resend's rules).
 */
export function newsletterMail(
  origin: string, token: string, subject: string, body: string, postal: string, mailingId: string,
): Omit<Mail, "from" | "to"> {
  const { html, text } = renderBody(body);
  const leave = leaveUrl(origin, token);
  const why = "You're getting this because you joined the Dunder Club at dunderquest.com.";
  return {
    subject,
    text: `${text}\n\n--\n${why}\nUnsubscribe: ${leave}\nDunder Quest · ${postal}`,
    html: layout(html,
      `${why}<br><a href="${escapeHtml(leave)}" style="color:#7a6e66">Unsubscribe</a> with one click.<br>
Dunder Quest · ${escapeHtml(postal)}`),
    headers: {
      "List-Unsubscribe": `<${oneClickUrl(origin, token)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    tags: [{ name: "kind", value: "club_news" }, { name: "mailing", value: mailingId.replace(/[^\w-]/g, "") }],
  };
}

/** How long a join-by-email link works, in seconds. After that the address is forgotten. */
export const CONFIRM_TTL = 7 * 24 * 3600;

/**
 * The mail that confirms an address typed into the join form. It's the only
 * mail the address gets until its owner clicks the link: someone who typed
 * another person's address hears nothing more, and the address is deleted
 * after CONFIRM_TTL.
 */
export function confirmMail(origin: string, token: string): Omit<Mail, "from" | "to"> {
  const link = confirmUrl(origin, token);
  const lines = [
    "Someone, hopefully you, asked to join the Dunder Club at dunderquest.com with this address.",
    "Members hear about every new game, or new act of one, a week before it's on the home page. One email each time, nothing else.",
  ];
  const ignore = "Didn't ask? Ignore this email. You won't hear from us again, and we'll forget the address in a week.";
  return {
    subject: "Confirm you'd like to join the Dunder Club",
    text: `${lines.join("\n\n")}\n\nConfirm and join: ${link}\n\nThe link works for a week.\n\n--\n${ignore}`,
    html: layout(
      `${lines.map((l) => `<p style="margin:0 0 16px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 22px;background:#f2b544;color:#15122a;font-weight:700;text-decoration:none;border-radius:8px">Confirm and join</a></p>
<p style="margin:0 0 16px;font-size:14px;color:#7a6e66">Or open this link: <a href="${escapeHtml(link)}" style="color:#b8501d">${escapeHtml(link)}</a><br>It works for a week.</p>`,
      escapeHtml(ignore)),
    tags: [{ name: "kind", value: "club_confirm" }],
  };
}
