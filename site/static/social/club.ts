// The Dunder Club: news of new games, a week before everyone else, by email.
// The join form (on /club/, the home page, Your progress and after a
// game's certificate), and the two pages its emails link to: /club/confirm/
// and /club/leave/. The address goes to /api/club, which mails a link to
// confirm it (deploy/src/club.ts); nobody is on the list until they click it.
// It isn't tied to the player: joining needs no player, and a player needs
// no club.
//
// Spam defence is the feedback form's: a hidden box, the Worker's rate
// limit, and Turnstile once the site has a widget.

import { api, getConfig } from "./client.ts";
import { loadTurnstile } from "./feedback.ts";
import { h } from "./ui.ts";

const TICK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';

/**
 * The join form, built into `root`. `source` says where it was (home, me,
 * cert-curb...), kept with the address so we know which places work.
 * `compact` puts the address and the button on one line.
 */
export function clubForm(root: HTMLElement, { source = "club", compact = false }: { source?: string; compact?: boolean } = {}): void {
  const email = h("input", {
    name: "email", type: "email", required: true, maxlength: 254, autocomplete: "email",
    placeholder: "you@example.com", "aria-label": "Your email",
  });
  const over13 = h("input", { name: "over13", type: "checkbox" });
  const trap = h("input", { name: "website", type: "text", tabindex: "-1", autocomplete: "off" });
  const status = h("p.dq-status.dq-club-status", { role: "status" });
  const join = h("button.dq-btn.dq-primary.dq-club-join", { type: "submit" }, "Join");

  const bot = h("div.dq-fb-turnstile");
  let botToken = "";
  let botWidget: string | null = null;
  getConfig().then(async ({ turnstile: siteKey }) => {
    if (!siteKey) return bot.remove();
    const ts = await loadTurnstile();
    botWidget = ts.render(bot, {
      sitekey: siteKey, theme: "dark", size: "flexible", action: "club",
      callback: (t: string) => (botToken = t),
      "expired-callback": () => (botToken = ""),
      "error-callback": () => {
        botToken = "";
      },
    });
  }).catch((err: Error) => {
    status.textContent = err.message;
  });

  const form = h(`form.dq-club-form${compact ? ".dq-club-compact" : ""}`, {
    noValidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      if (!email.value.trim() || !email.checkValidity()) {
        status.textContent = "That email doesn't look right.";
        email.focus();
        return;
      }
      if (!over13.checked) {
        status.textContent = "Tick the box to say you're 13 or over.";
        over13.focus();
        return;
      }
      join.disabled = true;
      status.textContent = "Joining…";
      try {
        await api("POST", "/api/club", { email: email.value.trim(), over13: true, source, website: trap.value, turnstile: botToken });
        root.replaceChildren(h("div.dq-club-done", { tabindex: "-1" },
          h("span.dq-fb-tick", { html: TICK, "aria-hidden": "true" }),
          h("div", {},
            h("p", {}, h("b", {}, "Nearly in. Check your inbox.")),
            h("p", {}, `We've sent a link to ${email.value.trim()}. Click it and you're on the list. Nothing there? Look in spam, or try again in ten minutes.`))));
        (root.firstChild as HTMLElement).focus();
      } catch (err) {
        status.textContent = (err as Error).message;
        join.disabled = false;
        if (botWidget !== null) {
          botToken = "";
          window.turnstile?.reset(botWidget);
        }
      }
    },
  },
    h("div.dq-club-row", {}, email, join),
    h("label.dq-club-age", {}, over13, " I'm 13 or over"),
    h("div.dq-fb-trap", { "aria-hidden": "true" }, h("label", {}, "Leave this empty ", trap)),
    bot,
    status,
    h("p.dq-fine.dq-club-fine", {},
      "One email when a new game or act is out, nothing else. Leave with one click, any time. ",
      h("a", { href: "/privacy/#club" }, "Privacy")));
  root.replaceChildren(form);
}

/** /club/confirm/?t=...: one button, so a mail scanner opening the link doesn't sign anyone up. */
function confirmPage(root: HTMLElement, token: string): void {
  const status = h("p.dq-status", { role: "status" });
  const yes = h("button.dq-btn.dq-primary", {
    type: "button",
    onclick: async () => {
      yes.disabled = true;
      status.textContent = "One moment…";
      try {
        const r = await api<{ email: string; already: boolean }>("POST", "/api/club/confirm", { token });
        root.replaceChildren(h("div.dq-club-done", {},
          h("span.dq-fb-tick", { html: TICK, "aria-hidden": "true" }),
          h("div", {},
            h("h2", {}, r.already ? "You were already on the list." : "You're on the list."),
            h("p", {}, `Welcome to the Dunder Club. We'll write to ${r.email} when the next game or act is out, a week before everyone else.`),
            h("div.dq-actions", {}, h("a.dq-btn.dq-primary", { href: "/" }, "Play something while you wait")))));
      } catch (err) {
        status.textContent = (err as Error).message;
        yes.disabled = false;
      }
    },
  }, "Yes, put me on the list");
  root.replaceChildren(h("p", {}, "One click and you're in."), h("div.dq-actions", {}, yes), status);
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
        root.replaceChildren(h("div.dq-club-done", {},
          h("span.dq-fb-tick", { html: TICK, "aria-hidden": "true" }),
          h("div", {},
            h("h2", {}, "You've left the Dunder Club."),
            h("p", {}, "Your address is deleted, so you won't hear from us again. The games are all still here, free, whenever you want them."))));
      } catch (err) {
        status.textContent = (err as Error).message;
        go.disabled = false;
      }
    },
  }, "Leave the Dunder Club");
  root.replaceChildren(h("p", {}, "Leave, and your address is deleted. No more emails."), h("div.dq-actions", {}, go), status);
}

const token = new URLSearchParams(location.search).get("t") || "";
const noToken = (root: HTMLElement) =>
  root.replaceChildren(h("p", {}, "This link is missing its code. Open it straight from the email, or ", h("a", { href: "/club/" }, "join again"), "."));

for (const root of document.querySelectorAll<HTMLElement>("[data-dq-club]")) {
  const from = new URLSearchParams(location.search).get("from") || "";
  const source = root.dataset.dqClub === "club" && /^[a-z0-9:-]{1,40}$/.test(from) ? from : root.dataset.dqClub || "club";
  clubForm(root, { source, compact: root.hasAttribute("data-compact") });
}
const confirmRoot = document.getElementById("dq-club-confirm");
if (confirmRoot) token ? confirmPage(confirmRoot, token) : noToken(confirmRoot);
const leaveRoot = document.getElementById("dq-club-leave");
if (leaveRoot) token ? leavePage(leaveRoot, token) : noToken(leaveRoot);
