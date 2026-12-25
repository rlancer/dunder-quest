// The Dunder Club's join button, as HTML, so the site build (site/build.ts)
// and the pages built in the browser (club.ts, for /me/) draw the same one.
// It's a link to /club/ until club.ts takes it over and opens the join
// dialog in its place.

/** What the button promises, under its name. */
export const CLUB_PROMISE = ["Free", "Hear when there’s something new", "Leave in one click"];

/** The button. `source` says where it was (home, home-end, me...), kept with the address. */
export function clubJoinHtml(href: string, source: string): string {
  return `<a class="dq-club-join" href="${href}?from=${source}" data-dq-club="${source}">`
    + `<span class="dq-club-join-text"><b>Join the Dunder Club</b>`
    + `<span class="dq-club-join-sub">${CLUB_PROMISE.map((p) => `<span>${p}</span>`).join(" · ")}</span></span>`
    + `<span class="dq-club-join-go" aria-hidden="true">→</span></a>`;
}
