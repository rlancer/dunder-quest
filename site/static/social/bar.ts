// The site bar's navigation, shared by the site's own pages (site/build.ts)
// and the Worker's pages (deploy/src/pages.ts): a single Topics menu linking
// to every /learn/<topic>/ hub, plus Videos, Quizzes and Search.
//
// The menu is a <details>, so it opens with no script; /static/menu.js closes
// it on Escape or a click outside. This file only builds HTML: nothing here
// touches the DOM or Node, so the Worker can import it.

import { TOPICS, type TopicKey } from "../../../content/topics.ts";
import { GAMES, type GameKey } from "./games.ts";

/** Topics with a live browser playground on /learn/<topic>/ (content/try/). */
export const PLAYGROUND_TOPICS: ReadonlySet<TopicKey> = new Set([
  "python", "javascript", "rust", "sql", "regex", "css",
]);

/** Topics with a video course on /learn/<topic>/ (content/videos/): marked in the menu, and listed first everywhere. */
export const COURSE_TOPICS: ReadonlySet<TopicKey> = new Set([
  "python", "javascript", "rust", "git", "databases", "hosting", "auth", "ai", "mcp", "blood",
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

/** Every topic in display order: topics with a video course first, then the rest, each in content/topics.json's order. */
export function orderedTopics(): TopicKey[] {
  const keys = Object.keys(TOPICS) as TopicKey[];
  return [...keys.filter((key) => COURSE_TOPICS.has(key)), ...keys.filter((key) => !COURSE_TOPICS.has(key))];
}

/**
 * The inside of the bar's <nav>. `prefix` is the way to the site root ("/",
 * or "../" from a page one folder down); `active` is the page that's open
 * ("learn/", "videos/", "quiz/", "search/", etc.).
 */
export function siteNav(prefix = "/", active = ""): string {
  const topicKeys = orderedTopics();
  const topics = topicKeys
    .map((key) => {
      const tag = COURSE_TOPICS.has(key) ? ' <i class="menu-vid">Video course</i>' : "";
      return `<li><a href="${prefix}learn/${key}/"><span class="menu-mark"><img src="${topicIcon(key, prefix)}" alt="" width="24" height="24" loading="lazy"></span>`
        + `<span><b>${esc(TOPICS[key].word)}${tag}</b>${esc(TOPICS[key].tagline)}</span></a></li>`;
    }).join("");
  const link = (href: string, label: string, cls = "") =>
    `<a${cls ? ` class="${cls}"` : ""} href="${prefix}${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<details class="menu"><summary${active === "learn/" ? ' class="menu-active"' : ""}>Topics</summary><div class="menu-panel">`
    + `<ul class="menu-games menu-topics">${topics}</ul>`
    + `<a class="menu-all" href="${prefix}learn/">All ${topicKeys.length} topics →</a></div></details>`
    + link("videos/", "Videos") + link("quiz/", "Quizzes") + link("search/", "Search");
}

/** The script that closes the menus. Put it after the bar. */
export const menuScript = (prefix = "/"): string => `<script src="${prefix}static/menu.js" defer></script>`;
