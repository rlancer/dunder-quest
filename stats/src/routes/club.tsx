import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { newsletterMail, siteOrigin } from "../../../deploy/src/mail.ts";
import { KINDS, longDate, postAsMail, readPost, sortPosts } from "../../../deploy/src/post.ts";
import type { Mailing } from "../club";
import { Stat } from "../components/Stat";
import {
  ClubSearch, clubQuery, deleteClubMailing, removeClubMember, saveClubMailing, sendClubBatch, testClubMailing,
} from "../data";

// The Dunder Club: who's joined on the site, and the newsletter they get.
// The newsletter is the blog, mailed: start from a post (content/blog/*.md, built
// into this app, so it lists what was in the repo when this was deployed),
// send yourself a test, then send it to every member, a batch at a time. Members join at dunderquest.com/club/ (and the home page, Your
// progress and a game's certificate) with Google or a confirmed email
// address; leaving deletes them.
export const Route = createFileRoute("/club")({
  validateSearch: ClubSearch,
  loaderDeps: ({ search }) => ({ site: search.site }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(clubQuery(deps.site)),
  component: Club,
});

const date = (s: number | null) =>
  s ? new Date(s * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

// Every post on the blog, newest first. A newsletter is one of these, so the
// editor starts from one rather than from an empty page.
const POSTS = sortPosts(
  Object.entries(import.meta.glob<string>("../../../content/blog/*.md", { query: "?raw", import: "default", eager: true }))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, source]) => readPost(path.split("/").pop()!, source)),
);

function Club() {
  const { site } = Route.useSearch();
  const { data } = useSuspenseQuery(clubQuery(site));
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["club"] });
  const [editing, setEditing] = useState<Mailing | null>(null);

  const csv = () => {
    const rows = [["email", "joined", "source"], ...data.members.map((m) => [m.email, new Date(m.joined * 1000).toISOString(), m.source])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `dunder-club-${site}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="fb club">
      <div className="title-row">
        <h1>Dunder Club</h1>
        <div className="range" role="group" aria-label="Which site">
          <Link to="." search={{ site: "live" }} className={site === "live" ? "active" : ""} aria-pressed={site === "live"}>
            Live site
          </Link>
          <Link to="." search={{ site: "dev" }} className={site === "dev" ? "active" : ""} aria-pressed={site === "dev"}>
            dev.dunderquest.com
          </Link>
        </div>
      </div>

      {!data.setup.hasKey || !data.setup.postal ? (
        <div className="club-setup">
          <b>Not ready to send yet.</b>
          <ul>
            {!data.setup.hasKey ? <li>Set the Resend API key on this app: <code>bunx cf workers secrets update RESEND_API_KEY --worker ember-trail-stats --type secret_text --text "$KEY"</code> in <code>deploy/</code>.</li> : null}
            {!data.setup.postal ? <li>Set the postal address on this app, as the secret <code>CLUB_POSTAL_ADDRESS</code> (the same way as the key, in <code>deploy/</code>): every newsletter has to carry one.</li> : null}
          </ul>
          <p>See stats/README.md. Tests can go out before the address is set.</p>
        </div>
      ) : null}

      {!data.ready ? (
        <p className="empty">
          No club tables in this database yet. The site's Worker makes them the first time anyone uses its API, or this app isn't bound to
          that database (SOCIAL_DB, SOCIAL_DB_DEV in wrangler.jsonc).
        </p>
      ) : (
        <>
          <div className="stats fb-stats">
            <Stat label="Members" value={data.counts.members} />
            <Stat label="Joined this week" value={data.counts.week} />
          </div>

          {editing ? (
            <Composer key={editing.id || "new"} mailing={editing} site={site} members={data.counts.members} testTo={data.setup.testTo}
              postal={data.setup.postal} onDone={() => { setEditing(null); refresh(); }} />
          ) : (
            <p>
              <button type="button" className="club-primary" onClick={() => setEditing({
                id: "", ...postAsMail(POSTS[0]), status: "draft", created_at: 0, updated_at: 0, sent_at: null, delivered: 0,
              })}>
                Write a newsletter
              </button>
            </p>
          )}

          <h2>Newsletters</h2>
          {data.mailings.length === 0 ? <p className="empty">None yet.</p> : (
            <table className="club-table">
              <thead><tr><th>Subject</th><th>Status</th><th>Reached</th><th /></tr></thead>
              <tbody>
                {data.mailings.map((m) => (
                  <tr key={m.id}>
                    <td>{m.subject}</td>
                    <td>{m.status === "sent" ? `Sent ${date(m.sent_at)}` : m.status === "sending" ? "Part sent" : "Draft"}</td>
                    <td>{m.delivered}</td>
                    <td className="club-row-actions">
                      {m.status !== "sent" ? <button type="button" onClick={() => setEditing(m)}>{m.status === "draft" ? "Edit" : "Resume"}</button> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="title-row club-members-head">
            <h2>Members</h2>
            {data.members.length ? <button type="button" onClick={csv}>Download CSV</button> : null}
          </div>
          {data.members.length === 0 ? <p className="empty">Nobody yet.</p> : (
            <table className="club-table">
              <thead><tr><th>Email</th><th>Joined</th><th>From</th><th /></tr></thead>
              <tbody>
                {data.members.map((m) => (
                  <tr key={m.id}>
                    <td>{m.email}</td>
                    <td>{date(m.joined)}</td>
                    <td>{m.source || "—"}</td>
                    <td className="club-row-actions">
                      <button type="button" onClick={async () => {
                        if (!confirm(`Take ${m.email} off the list? Their address is deleted.`)) return;
                        await removeClubMember({ data: { site, id: m.id } });
                        refresh();
                      }}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      <p className="hint">
        Mail goes from {data.setup.from} through Resend. Members joined with Google or by clicking a link mailed to them, so every address was confirmed by its owner (addresses still waiting for that click aren't listed and get nothing);
        leaving (the link in every newsletter, or a mail app's unsubscribe button) deletes it. Resend's free plan sends 100 a day: a bigger send stops at the
        limit and resumes from here.
      </p>
    </div>
  );
}

function Composer({ mailing, site, members, testTo, postal, onDone }: {
  mailing: Mailing; site: "live" | "dev"; members: number; testTo: string; postal: string; onDone: () => void;
}) {
  const [id, setId] = useState(mailing.id);
  const [subject, setSubject] = useState(mailing.subject);
  const [body, setBody] = useState(mailing.body);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = mailing.status !== "draft";
  // The post this was started from, if its subject is still a post's title.
  const from = POSTS.find((p) => p.title === subject)?.slug ?? "";
  const startFrom = (slug: string) => {
    const post = POSTS.find((p) => p.slug === slug);
    if (!post) return;
    if (body.trim() && body !== postAsMail(POSTS.find((p) => p.slug === from) ?? post).body
      && !confirm("Replace what's written here with that post?")) return;
    const mail = postAsMail(post);
    setSubject(mail.subject);
    setBody(mail.body);
  };
  const preview = useMemo(
    () => newsletterMail(siteOrigin(site === "dev"), "preview", subject, body, postal || "(postal address)", id || "draft").html,
    [subject, body, postal, site, id],
  );

  const save = async () => {
    const saved = await saveClubMailing({ data: { site, id, subject, body } });
    setId(saved);
    return saved;
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const sendAll = () => run(async () => {
    const target = sending ? id : await save();
    if (!confirm(`${sending ? "Carry on sending" : "Send"} “${subject}” to ${members} ${members === 1 ? "member" : "members"} on ${site === "dev" ? "dev" : "the live site"}?`)) return;
    let total = 0;
    for (;;) {
      const r = await sendClubBatch({ data: { site, id: target } });
      total += r.sent;
      if (r.error) {
        setStatus(`Sent ${total}. Stopped: ${r.error} ${r.remaining} still to go.`);
        return;
      }
      setStatus(`Sent ${total}, ${r.remaining} to go…`);
      if (!r.remaining) break;
    }
    setStatus(`Sent to ${total} ${total === 1 ? "member" : "members"}.`);
    onDone();
  });

  return (
    <section className="club-compose">
      <div className="club-fields">
        {!sending ? (
          <label>
            The blog post it is
            <select value={from} onChange={(e) => startFrom(e.target.value)}>
              {from ? null : <option value="">Not a post as it stands on the blog</option>}
              {POSTS.map((p) => <option key={p.slug} value={p.slug}>{longDate(p.date)} · {KINDS[p.kind]} · {p.title}</option>)}
            </select>
          </label>
        ) : null}
        <label>
          Subject
          <input value={subject} maxLength={200} disabled={sending} onChange={(e) => setSubject(e.target.value)} placeholder="A new game is out" />
        </label>
        <label>
          Body
          <textarea value={body} rows={16} disabled={sending} onChange={(e) => setBody(e.target.value)} />
        </label>
        <p className="hint">
          The newsletter and the blog are the same writing: add the post to <code>content/blog/</code> first, then pick it here, and what members get is what the blog shows.
          It's written the way a post is: a blank line between paragraphs, <code>## </code> for a heading, <code>- </code> for a list, <code>**bold**</code>, <code>*italic*</code>,
          <code>[a link](/grid/)</code>. Links to the site are made whole for the email. The unsubscribe link and the postal address are added at the foot.
        </p>
        <div className="fb-actions">
          {!sending ? <button type="button" disabled={busy} onClick={() => run(async () => { await save(); setStatus("Saved."); })}>Save draft</button> : null}
          <button type="button" disabled={busy || !subject.trim() || !body.trim()} onClick={() => run(async () => {
            const target = sending ? id : await save();
            const r = await testClubMailing({ data: { site, id: target } });
            setStatus(r.error || `Test sent to ${testTo}.`);
          })}>Send me a test</button>
          <button type="button" className="club-primary" disabled={busy || !subject.trim() || !body.trim() || !members} onClick={sendAll}>
            {sending ? `Resume sending (${mailing.delivered} reached)` : `Send to ${members} ${members === 1 ? "member" : "members"}`}
          </button>
          {id && !sending ? <button type="button" disabled={busy} onClick={() => run(async () => {
            if (!confirm("Delete this draft?")) return;
            await deleteClubMailing({ data: { site, id } });
            onDone();
          })}>Delete draft</button> : null}
          <button type="button" disabled={busy} onClick={onDone}>Close</button>
        </div>
        <p className="club-status" role="status">{status}</p>
      </div>
      <iframe className="club-preview" title="Preview" srcDoc={preview} sandbox="" />
    </section>
  );
}
