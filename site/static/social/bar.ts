// The site bar's navigation, shared by the site's own pages (site/build.ts)
// and the Worker's pages (deploy/src/pages.ts): a single Topics menu linking
// to every /learn/<topic>/ hub, plus Quizzes, Shorts, Blog and Search.
//
// The menu is a <details>, so it opens with no script; /static/menu.js closes
// it on Escape or a click outside. This file only builds HTML: nothing here
// touches the DOM or Node, so the Worker can import it.

import { TOPICS, type TopicKey } from "../../../content/topics.ts";
import { GAMES, RELEASED, type GameKey } from "./games.ts";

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

/** Where a topic's logo is served, under the site root at `prefix` (site/static/img/topics/<topic>.svg). */
export function topicIcon(key: TopicKey, prefix = "/"): string {
  return `${prefix}static/img/topics/${key}.svg`;
}

/** A game's own page, under the site root at `prefix`. */
export const gamePage = (key: GameKey, prefix = "/"): string => prefix + GAMES[key].page.slice(1);

/** Every topic in display order: topics with a released game first (in release order), then topics without a game yet. */
export function orderedTopics(): TopicKey[] {
  const keys = Object.keys(TOPICS) as TopicKey[];
  const rank = (key: TopicKey) => {
    const i = RELEASED.findIndex((g) => GAMES[g].topic === key);
    return i === -1 ? RELEASED.length + keys.indexOf(key) : i;
  };
  return [...keys].sort((a, b) => rank(a) - rank(b));
}

/**
 * The inside of the bar's <nav>. `prefix` is the way to the site root ("/",
 * or "../" from a page one folder down); `active` is the page that's open
 * ("learn/", "quiz/", "shorts/", "blog/", "search/", etc.).
 */
export function siteNav(prefix = "/", active = ""): string {
  const topicKeys = orderedTopics();
  const topics = topicKeys
    .map((key) => {
      const tryTag = PLAYGROUND_TOPICS.has(key) ? ' <i class="menu-try">Live</i>' : "";
      return `<li><a href="${prefix}learn/${key}/"><span class="menu-mark"><img src="${topicIcon(key, prefix)}" alt="" width="24" height="24" loading="lazy"></span>`
        + `<span><b>${esc(TOPICS[key].word)}${tryTag}</b>${esc(TOPICS[key].tagline)}</span></a></li>`;
    }).join("");
  const link = (href: string, label: string, cls = "") =>
    `<a${cls ? ` class="${cls}"` : ""} href="${prefix}${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<details class="menu"><summary${active === "learn/" ? ' class="menu-active"' : ""}>Topics</summary><div class="menu-panel">`
    + `<ul class="menu-games menu-topics">${topics}</ul>`
    + `<a class="menu-all" href="${prefix}learn/">All ${topicKeys.length} topics →</a></div></details>`
    + link("quiz/", "Quizzes") + link("shorts/", "Shorts") + link("blog/", "Blog") + link("search/", "Search");
}

/** The script that closes the menus and drives the home arcade rail. Put it after the bar. */
export const menuScript = (prefix = "/"): string => `<script src="${prefix}static/menu.js" defer></script>`;
