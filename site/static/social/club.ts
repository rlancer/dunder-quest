// The Dunder Club: news of new games, a week before everyone else, by email.
// The join form (on /club/, the home page, Your progress and after a game's
// certificate), and /club/leave/, where every newsletter's unsubscribe link
// goes. You join by signing in with Google, so the address is one Google has
// verified: nobody can sign up an address that isn't theirs, or a made-up
// one. It isn't tied to the player: joining doesn't sign you in to play, and
// signing in to play doesn't join the club.

import { api, googleCredentialButton } from "./client.ts";
import { h } from "./ui.ts";

const TICK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';

function done(title: string, ...lines: (string | Node)[]): HTMLDivElement {
  return h("div.dq-club-done", { tabindex: "-1" },
    h("span.dq-fb-tick", { html: TICK, "aria-hidden": "true" }),
    h("div", {}, h("p", {}, h("b", {}, title)), ...lines.map((l) => h("p", {}, l))));
}

/**
 * The join form, built into `root`. `source` says where it was (home, me,
 * cert-curb...), kept with the address so we know which places work.
 */
export function clubForm(root: HTMLElement, { source = "club" }: { source?: string } = {}): void {
  const over13 = h("input", { name: "over13", type: "checkbox" });
  const status = h("p.dq-status.dq-club-status", { role: "status" });
  // Google's button only works once the box is ticked: it's greyed out till then.
  const google = h("div.dq-club-google", { "aria-disabled": "true" });
  const gate = h("div.dq-club-gate", { onclick: () => {
    if (!over13.checked) status.textContent = "Tick the box to say you're 13 or over first.";
  } }, google);
  over13.addEventListener("change", () => {
    google.setAttribute("aria-disabled", String(!over13.checked));
    if (over13.checked) status.textContent = "";
  });

  const form = h("div.dq-club-form", {},
    h("label.dq-club-age", {}, over13, " I'm 13 or over"),
    gate,
    status,
    h("p.dq-fine.dq-club-fine", {},
      "Google shares your email address with us for the club, and nothing else; it isn't linked to your player. "
      + "One email when a new game or act is out. Leave with one click, any time. ",
      h("a", { href: "/privacy/#club" }, "Privacy")));
  root.replaceChildren(form);

  googleCredentialButton(google, async (credential) => {
    if (!over13.checked) {
      status.textContent = "Tick the box to say you're 13 or over first.";
      return;
    }
    status.textContent = "Joining…";
    try {
      const r = await api<{ email: string; already: boolean }>("POST", "/api/club", { credential, over13: true, source });
      root.replaceChildren(r.already
        ? done("You're already in the Dunder Club.", `We'll write to ${r.email} when the next game or act is out.`)
        : done("You're in the Dunder Club.", `We'll write to ${r.email} when the next game or act is out, a week before everyone else. One email each time, nothing else.`));
      (root.firstChild as HTMLElement).focus();
    } catch (err) {
      status.textContent = (err as Error).message;
    }
  }, { text: "signup_with" }).then((ok) => {
    if (!ok) root.replaceChildren(h("p", {}, "The Dunder Club opens soon. Check back in a few days."));
  }).catch((err: Error) => {
    status.textContent = err.message;
  });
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
        root.replaceChildren(done("You've left the Dunder Club.",
          "Your address is deleted, so you won't hear from us again. The games are all still here, free, whenever you want them."));
      } catch (err) {
        status.textContent = (err as Error).message;
        go.disabled = false;
      }
    },
  }, "Leave the Dunder Club");
  root.replaceChildren(h("p", {}, "Leave, and your address is deleted. No more emails."), h("div.dq-actions", {}, go), status);
}

for (const root of document.querySelectorAll<HTMLElement>("[data-dq-club]")) {
  const from = new URLSearchParams(location.search).get("from") || "";
  const source = root.dataset.dqClub === "club" && /^[a-z0-9:-]{1,40}$/.test(from) ? from : root.dataset.dqClub || "club";
  clubForm(root, { source });
}
const leaveRoot = document.getElementById("dq-club-leave");
if (leaveRoot) {
  const token = new URLSearchParams(location.search).get("t") || "";
  if (token) leavePage(leaveRoot, token);
  else leaveRoot.replaceChildren(h("p", {}, "This link is missing its code. Open it straight from the email."));
}
