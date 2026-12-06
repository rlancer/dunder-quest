// The site bar's navigation, the same on the site's own pages (site/build.ts)
// and on the pages the Worker draws (deploy/src/pages.ts): a Games menu,
// Leaderboards, the blog and the Dunder Club. The bar used to name every game, which
// filled it by the tenth; the menu takes as many as there are, straight from
// games.ts, so a new game appears in it without anyone editing a bar.
//
// The menu is a <details>, so it opens with no script; /static/menu.js closes
// it on Escape or a click outside. This file only builds the HTML: nothing
// here touches the page, so the Worker can import it.

import { GAMES, RELEASED, isNew, type GameKey } from "./games.ts";

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** Where a game's icon is served, under the site root at `prefix`. */
export function gameIcon(key: GameKey, prefix = "/"): string {
  const folder = key === "dunder-quest" ? "" : `${GAMES[key].page.replace(/\//g, "")}/`;
  return `${prefix}static/img/${folder}icon.svg`;
}

/** A game's own page, under the site root at `prefix`. */
export const gamePage = (key: GameKey, prefix = "/"): string => prefix + GAMES[key].page.slice(1);

/**
 * The inside of the bar's <nav>. `prefix` is the way to the site root ("/",
 * or "../" from a page one folder down); `active` is the page that's open
 * ("leaderboards/", "blog/" or "club/"), if it's one of the bar's.
 */
export function siteNav(prefix = "/", active = ""): string {
  const games = [...RELEASED].reverse().map((key) => {
    const def = GAMES[key];
    return `<li><a href="${gamePage(key, prefix)}"><img src="${gameIcon(key, prefix)}" alt="" width="32" height="32" loading="lazy">`
      + `<span><b>${esc(def.lang)}${isNew(key) ? ' <i class="menu-new">New</i>' : ""}</b>${esc(def.name)}</span></a></li>`;
  }).join("");
  const link = (href: string, label: string, cls = "") =>
    `<a${cls ? ` class="${cls}"` : ""} href="${prefix}${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<details class="menu"><summary>Games</summary><div class="menu-panel">`
    + `<ul class="menu-games">${games}</ul>`
    + `<a class="menu-all" href="${prefix}#games">All ${RELEASED.length} games, side by side →</a></div></details>`
    + link("leaderboards/", "Leaderboards") + link("blog/", "Blog") + link("club/", "Dunder Club", "nav-club");
}

/** The script that closes the menu. Put it after the bar. */
export const menuScript = (prefix = "/"): string => `<script src="${prefix}static/menu.js" defer></script>`;
