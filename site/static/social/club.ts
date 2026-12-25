// The Dunder Club: an email when there's something new to watch or try, and the blog's other
// posts in between (the newsletter is the blog, mailed).
//
// Around the site the club is one button (club_button.ts: on the home page
// and Your progress), which opens the join dialog. /club/ shows the same
// panel in the page. There are two ways in, and neither lets anyone sign up
// an address that isn't theirs:
// - Google, which hands over an address it has verified, so you're in at once;
// - an email address, which is mailed a link: it's on the list only once
//   that link is clicked (/club/confirm/).
// The email box shows only when the Worker can send that mail (/api/config's
// clubEmail). It isn't tied to the player: joining doesn't sign you in to
// play, and signing in to play doesn't join the club.
//
// Also here: /club/confirm/, where the emailed link goes, and /club/leave/,
// where every newsletter's unsubscribe link goes.

import { api, getConfig, googleCredentialButton, loadTurnstile } from "./client.ts";
import { clubJoinHtml } from "./club_button.ts";
import { dialog, h } from "./ui.ts";

const TICK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';

/** Set once this browser has joined, so the join buttons say you're in. Only ever on this device. */
const JOINED = "dq.club";

function remember(joined: boolean): void {
  try {
    if (joined) localStorage.setItem(JOINED, "1");
    else localStorage.removeItem(JOINED);
  } catch {}
}

function joinedHere(): boolean {
  try {
    return localStorage.getItem(JOINED) === "1";
  } catch {
    return false;
  }
}

function done(title: string, ...lines: (string | Node | null)[]): HTMLDivElement {
  return h("div.dq-club-done", { tabindex: "-1" },
    h("span.dq-fb-tick", { html: TICK, "aria-hidden": "true" }),
    h("div", {}, h("p", {}, h("b", {}, title)), ...lines.map((l) => (typeof l === "string" ? h("p", {}, l) : l))));
}

/**
 * The join panel, built into `root`: Google's button, and an email box when
 * the Worker can send the link. `source` says where it was (home, me,
 * cert-curb...), kept with the address so we know which places work.
 * `onDone` closes the dialog it's in.
 */
export function clubPanel(root: HTMLElement, { source = "club", onDone }: { source?: string; onDone?: () => void } = {}): void {
  const status = h("p.dq-status.dq-club-status", { role: "status" });
  const closeBtn = () => (onDone ? h("div.dq-actions", {}, h("button.dq-btn", { type: "button", onclick: onDone }, "Close")) : null);
  const finish = (node: HTMLElement) => {
    root.replaceChildren(node);
    node.focus();
  };

  // With Google: in at once.
  const google = h("div.dq-club-google");
  const joined = (email: string, already: boolean) => {
    remember(true);
    markJoined();
    finish(already
      ? done("You're already in the Dunder Club.", `We'll write to ${email} when there's something new to watch or try.`, closeBtn())
      : done("You're in the Dunder Club.", `We'll write to ${email} when there's something new to watch or try, and now and then with another post from the blog. Nothing else.`, closeBtn()));
  };

  // With an email address: a link to click first.
  const email = h("input", {
    type: "email", name: "email", autocomplete: "email", inputmode: "email", maxlength: 254, required: true,
    placeholder: "you@example.com", "aria-label": "Your email address",
  });
  // A box people never see; bots fill in every box they find.
  const trap = h("input", { name: "website", type: "text", tabindex: "-1", autocomplete: "off" });
  const send = h("button.dq-btn.dq-primary", { type: "submit" }, "Email me a link");
  const bot = h("div.dq-club-turnstile");
  let botToken = "";
  let botWidget: string | null = null;
  let botSiteKey = "";
  // Turnstile only once they start on the email box, and only shows itself if it needs to.
  const startBot = async () => {
    if (!botSiteKey || botWidget !== null) return;
    botWidget = "";
    try {
      const ts = await loadTurnstile();
      botWidget = ts.render(bot, {
        sitekey: botSiteKey, theme: "dark", size: "flexible", action: "club", appearance: "interaction-only",
        callback: (t: string) => (botToken = t),
        "expired-callback": () => (botToken = ""),
        "error-callback": () => {
          botToken = "";
        },
      });
    } catch (err) {
      botWidget = null;
      status.textContent = (err as Error).message;
    }
  };
  email.addEventListener("focus", startBot);
  const form = h("form.dq-club-email", {
    noValidate: true,
    hidden: true,
    onsubmit: async (e) => {
      e.preventDefault();
      if (!email.value.trim() || !email.checkValidity()) {
        status.textContent = "That email address doesn't look right.";
        email.focus();
        return;
      }
      if (botSiteKey && !botToken) {
        status.textContent = "One moment: we're checking you're not a bot. Try again in a second.";
        startBot();
        return;
      }
      send.disabled = true;
      status.textContent = "Sending…";
      try {
        const r = await api<{ email: string }>("POST", "/api/club", {
          email: email.value.trim(), source, website: trap.value, turnstile: botToken,
        });
        finish(done("Check your inbox.",
          `We've sent a link to ${r.email || email.value.trim()}. Click it to join: until you do, you're not on the list. It works for a week.`,
          h("p.dq-fine", {}, "Not there in a few minutes? Look in spam, or ",
            h("a", { href: "#", onclick: (ev) => {
              ev.preventDefault();
              clubPanel(root, { source, onDone });
            } }, "try again"), "."),
          closeBtn()));
      } catch (err) {
        status.textContent = (err as Error).message;
        send.disabled = false;
        botToken = "";
        if (botWidget) window.turnstile?.reset(botWidget);
      }
    },
  },
    h("div.dq-club-email-row", {}, email, send),
    h("div.dq-fb-trap", { "aria-hidden": "true" }, h("label", {}, "Leave this empty ", trap)),
    bot);
  const or = h("p.dq-club-or", { hidden: true, "aria-hidden": "true" }, h("span", {}, "or"));

  const panel = h("div.dq-club-panel", {},
    h("ul.dq-club-perks", {},
      h("li", {}, "An email when there's something new to watch or try."),
      h("li", {}, "In between, the blog's stories of how they were made. No sales."),
      h("li", {}, "One click to leave, and your address is deleted.")),
    google,
    or,
    form,
    status,
    h("p.dq-fine.dq-club-fine", {},
      "We keep your email address, and nothing else: it isn't linked to your player. ",
      h("a", { href: "/privacy/#club", target: onDone ? "_blank" : null }, "Privacy")));
  root.replaceChildren(panel);

  const withEmail = getConfig().then((config) => {
    if (!config.clubEmail) return false;
    botSiteKey = config.turnstile || "";
    form.hidden = false;
    return true;
  });
  const withGoogle = googleCredentialButton(google, async (credential) => {
    status.textContent = "Joining…";
    try {
      const r = await api<{ email: string; already: boolean }>("POST", "/api/club", { credential, source });
      joined(r.email, r.already);
    } catch (err) {
      status.textContent = (err as Error).message;
    }
  }, { text: "signup_with" }).catch((err: Error) => {
    status.textContent = err.message;
    return false;
  });
  Promise.all([withGoogle, withEmail]).then(([g, e]) => {
    if (!g) google.remove();
    or.hidden = !(g && e);
    if (!g && !e) root.replaceChildren(h("p", {}, "The Dunder Club opens soon. Check back in a few days."), closeBtn() ?? "");
  });
}

/** The join panel in a dialog, over whatever page it was opened from. */
export function openClub({ source = "club" }: { source?: string } = {}): void {
  const { body, close } = dialog("Join the Dunder Club", { className: "dq-club-dialog" });
  clubPanel(body, { source, onDone: close });
}

/** A join button that has joined: no longer a link, it says so. */
function showJoined(button: HTMLElement): void {
  const note = h("div.dq-club-join.dq-club-in", {},
    h("span.dq-club-join-text", {},
      h("b", {}, "You're in the Dunder Club"),
      h("span.dq-club-join-sub", {}, "We'll write when there's something new.")),
    h("span.dq-club-join-go", { html: TICK, "aria-hidden": "true" }));
  button.replaceWith(note);
}

function markJoined(): void {
  for (const b of document.querySelectorAll<HTMLElement>("a.dq-club-join")) showJoined(b);
}

/** Makes a join button (club_button.ts's link) open the dialog instead of going to /club/. */
function wire(link: HTMLAnchorElement): void {
  if (link.dataset.wired) return;
  link.dataset.wired = "1";
  if (joinedHere()) return showJoined(link);
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    openClub({ source: link.dataset.dqClub || "club" });
  });
}

/** The join button, for pages built in the browser (Your progress). */
export function clubButton(source: string): HTMLElement {
  const t = document.createElement("template");
  t.innerHTML = clubJoinHtml("/club/", source);
  const link = t.content.firstElementChild as HTMLAnchorElement;
  const box = h("div.dq-club-band", {}, link);
  wire(link);
  return box;
}

/** /club/confirm/?t=...: the link in the join-by-email mail. A button, so a mail scanner opening the link joins nobody. */
function confirmPage(root: HTMLElement, token: string): void {
  const status = h("p.dq-status", { role: "status" });
  const go = h("button.dq-btn.dq-primary", {
    type: "button",
    onclick: async () => {
      go.disabled = true;
      try {
        const r = await api<{ email: string; already: boolean }>("POST", "/api/club/confirm", { token });
        remember(true);
        root.replaceChildren(done(r.already ? "You're already in the Dunder Club." : "You're in the Dunder Club.",
          `We'll write to ${r.email} when there's something new to watch or try, and now and then with another post from the blog. Nothing else.`,
          h("div.dq-actions", {}, h("a.dq-btn", { href: "/" }, "Back to the site"))));
        (root.firstChild as HTMLElement).focus();
      } catch (err) {
        status.textContent = (err as Error).message;
        go.disabled = false;
      }
    },
  }, "Confirm and join");
  root.replaceChildren(h("p", {}, "One click and you're in: we'll write when there's something new to watch or try, and now and then with another post from the blog."),
    h("div.dq-actions", {}, go), status);
}

/** /club/leave/?t=...: the unsubscribe link in every newsletter. */
function leavePage(root: HTMLElement, token: string): void {
  const status = h("p.dq-status", { role: "status" });
  const go = h("button.dq-btn.dq-primary", {
    type: "button",
    onclick: async () => {
      go.disabled = true;
      try {
        await api("POST", "/api/club/leave", { token });
        remember(false);
        root.replaceChildren(done("You've left the Dunder Club.",
          "Your address is deleted, so you won't hear from us again. Everything here is still free, whenever you want it."));
      } catch (err) {
        status.textContent = (err as Error).message;
        go.disabled = false;
      }
    },
  }, "Leave the Dunder Club");
  root.replaceChildren(h("p", {}, "Leave, and your address is deleted. No more emails."), h("div.dq-actions", {}, go), status);
}

for (const el of document.querySelectorAll<HTMLElement>("[data-dq-club]")) {
  if (el instanceof HTMLAnchorElement) {
    wire(el);
    continue;
  }
  // /club/ itself: the panel in the page, with where the link to it was.
  const from = new URLSearchParams(location.search).get("from") || "";
  const source = el.dataset.dqClub === "club" && /^[a-z0-9:-]{1,40}$/.test(from) ? from : el.dataset.dqClub || "club";
  clubPanel(el, { source });
}
const withToken = (id: string, render: (root: HTMLElement, token: string) => void) => {
  const root = document.getElementById(id);
  if (!root) return;
  const token = new URLSearchParams(location.search).get("t") || "";
  if (token) render(root, token);
  else root.replaceChildren(h("p", {}, "This link is missing its code. Open it straight from the email."));
};
withToken("dq-club-confirm", confirmPage);
withToken("dq-club-leave", leavePage);
