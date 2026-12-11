// The site bar's navigation, the same on the site's own pages (site/build.ts)
// and on the pages the Worker draws (deploy/src/pages.ts): a Learn menu
// (topics, playgrounds, quizzes, Shorts and search), a Games menu,
// Leaderboards, the blog and the Dunder Club. Keeping the topics and games in
// two dropdowns keeps the bar short however many games or topics there are.
//
// Each menu is a <details>, so it opens with no script; /static/menu.js closes
// it on Escape, a click outside, or when another menu opens. This file only
// builds HTML: nothing here touches the page or Node, so the Worker can import it.

import { TOPICS, type TopicKey, topicTitle } from "../../../content/topics.ts";
import { GAMES, RELEASED, isNew, type GameKey } from "./games.ts";

/** Topics with a live browser playground on /learn/<topic>/ (content/try/). */
export const PLAYGROUND_TOPICS: ReadonlySet<TopicKey> = new Set([
  "python", "javascript", "rust", "sql", "regex", "css",
]);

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
 * ("learn/", "quiz/", "shorts/", "search/", "leaderboards/", "blog/" or "club/").
 */
export function siteNav(prefix = "/", active = ""): string {
  const learnActive = ["learn/", "quiz/", "shorts/", "search/"].includes(active);
  const topics = (Object.keys(TOPICS) as TopicKey[])
    .filter((key) => RELEASED.some((g) => GAMES[g].topic === key))
    .map((key) => {
      const game = RELEASED.find((g) => GAMES[g].topic === key)!;
      const tryTag = PLAYGROUND_TOPICS.has(key) ? ' <i class="menu-try">Try it</i>' : "";
      return `<li><a href="${prefix}learn/${key}/"><img src="${gameIcon(game, prefix)}" alt="" width="28" height="28" loading="lazy">`
        + `<span><b>${esc(TOPICS[key].word)}${tryTag}</b>${esc(topicTitle(key))}</span></a></li>`;
    }).join("");
  const games = [...RELEASED].reverse().map((key) => {
    const def = GAMES[key];
    return `<li><a href="${gamePage(key, prefix)}"><img src="${gameIcon(key, prefix)}" alt="" width="32" height="32" loading="lazy">`
      + `<span><b>${esc(def.lang)}${isNew(key) ? ' <i class="menu-new">New</i>' : ""}</b>${esc(def.name)}</span></a></li>`;
  }).join("");
  const link = (href: string, label: string, cls = "") =>
    `<a${cls ? ` class="${cls}"` : ""} href="${prefix}${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<details class="menu"><summary${learnActive ? ' class="menu-active"' : ""}>Learn</summary><div class="menu-panel">`
    + `<div class="menu-quick">${link("learn/", "All topics")}${link("quiz/", "Quizzes")}${link("shorts/", "1-min lessons")}${link("search/", "Search")}</div>`
    + `<ul class="menu-games menu-topics">${topics}</ul>`
    + `<a class="menu-all" href="${prefix}learn/">Every topic: games, playgrounds, quizzes &amp; Shorts →</a></div></details>`
    + `<details class="menu"><summary>Games</summary><div class="menu-panel">`
    + `<ul class="menu-games">${games}</ul>`
    + `<a class="menu-all" href="${prefix}#games">All ${RELEASED.length} games, side by side →</a></div></details>`
    + link("leaderboards/", "Leaderboards") + link("blog/", "Blog") + link("club/", "Dunder Club", "nav-club");
}

/** The script that closes the menus. Put it after the bar. */
export const menuScript = (prefix = "/"): string => `<script src="${prefix}static/menu.js" defer></script>`;
