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

/** The 5 playful site theme variations, shared by site/lib.ts, home.ts and deploy/src/pages.ts. */
export const THEMES = [
  { id: "cartridge", name: "Pocket Arcade", vibe: "Toybox cream & ink", colors: ["#fff9ec", "#ff4f38", "#2264f2"] },
  { id: "sunburst", name: "Saturday Morning", vibe: "Juicy rounded pop", colors: ["#f6f9ff", "#ff621f", "#1d63ff"] },
  { id: "blueprint", name: "Tinker Lab", vibe: "Maker notebook mint", colors: ["#f0f6f3", "#1d56e8", "#0c8a56"] },
  { id: "paper", name: "Dunder Press", vibe: "Warm studio print", colors: ["#f6f2e9", "#e54826", "#171512"] },
  { id: "cabinet", name: "Midnight Arcade", vibe: "Crisp dark cabinet", colors: ["#111216", "#ff5636", "#3de092"] },
] as const;

export const DEFAULT_THEME = THEMES[0].id;

/** Tiny inline boot script to restore the chosen theme before first paint (zero flash). */
export const themeBootScript = (): string =>
  `<script>(function(){try{var t=localStorage.getItem("dq-theme");if(t==="dark")t="cabinet";if(t==="light")t="paper";if(t&&/^(cartridge|sunburst|blueprint|paper|cabinet)$/.test(t))document.documentElement.dataset.theme=t;}catch(e){}})();</script>`;

/** Visual Theme Picker dropdown in the top bar. */
export function themePickerHtml(): string {
  const def = THEMES[0];
  const dots = (colors: readonly [string, string, string]) =>
    `<span class="theme-dots" aria-hidden="true">${colors.map((c) => `<i style="background:${c}"></i>`).join("")}</span>`;
  const items = THEMES.map((t) => {
    const active = t.id === DEFAULT_THEME;
    return `<li><button type="button" class="theme-opt" data-set-theme="${t.id}" data-theme-name="${esc(t.name)}" data-theme-colors="${t.colors.join(",")}" aria-pressed="${active}">`
      + `<span class="theme-swatch" style="background:${t.colors[0]}" aria-hidden="true"><span style="background:${t.colors[1]}"></span><span style="background:${t.colors[2]}"></span><span style="background:${t.colors[0]}"></span></span>`
      + `<span class="theme-opt-copy"><b>${esc(t.name)}</b><small>${esc(t.vibe)}</small></span>`
      + `<span class="theme-check" aria-hidden="true">✓</span></button></li>`;
  }).join("");
  return `<details class="theme-picker"><summary aria-label="Choose visual theme">${dots(def.colors)}<span class="theme-picker-name" data-theme-label>${esc(def.name)}</span></summary>`
    + `<div class="theme-picker-panel"><p class="theme-picker-head">Pick a look &amp; feel</p><ul class="theme-list">${items}</ul></div></details>`;
}

/** Compact inline one-click theme switcher strip for the home page. */
export function vibeBarHtml(): string {
  const pills = THEMES.map((t) => {
    const active = t.id === DEFAULT_THEME;
    return `<button type="button" class="vibe-pill" data-set-theme="${t.id}" data-theme-name="${esc(t.name)}" data-theme-colors="${t.colors.join(",")}" aria-pressed="${active}">`
      + `<span class="theme-dots" aria-hidden="true"><i style="background:${t.colors[0]}"></i><i style="background:${t.colors[1]}"></i></span>`
      + `${esc(t.name)}</button>`;
  }).join("");
  return `<div class="vibe-bar" role="region" aria-label="Theme variations"><p class="vibe-label">Try a vibe:</p><div class="vibe-pills">${pills}</div></div>`;
}

/** The script that closes the menus and runs the theme picker. Put it after the bar. */
export const menuScript = (prefix = "/"): string => `<script src="${prefix}static/menu.js" defer></script>`;
