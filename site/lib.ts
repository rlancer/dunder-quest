// What every page of the site shares: where things are, the page frame
// (page(), headTags()), escaping, the trailer player and the social layer's
// tags. Imported by site/build.ts and every module in site/pages/.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { menuScript, siteNav } from "./static/social/bar.ts";
import { skyHtml } from "./sky.ts";
import { GAMES, ORDER, RELEASED, type GameKey } from "./static/social/games.ts";

export const SITE = import.meta.dir;
export const ROOT = resolve(SITE, "..");
export const QUEST = join(ROOT, "games", "dunder-quest");
export const FLATMATES = join(ROOT, "games", "flatmates");
export const CURB = join(ROOT, "games", "curb");
export const PRINCE = join(ROOT, "games", "prince");
export const LIEUTENANT = join(ROOT, "games", "lieutenant");
export const GREEDY = join(ROOT, "games", "greedy");
export const SHELL = join(ROOT, "games", "shell");
export const NOTHING = join(ROOT, "games", "nothing");
export const WHO = join(ROOT, "games", "who");
export const GRID = join(ROOT, "games", "grid");
export const REPO = "https://github.com/rlancer/dunder-quest";
// Social previews need absolute URLs, so every page points at production,
// even when built for the dev deploy.
export const SITE_URL = "https://dunderquest.com/";
// Cloudflare Web Analytics site token (dashboard: Analytics & Logs, Web
// Analytics). It's public, since it ships in every page. Empty leaves the
// beacon out.
export const CF_ANALYTICS_TOKEN = "6befdb51293b4efc966f8490afb169c8";
// Each game's trailer on YouTube: the video ID in its game.json
// (`trailer.youtube`), pasted in once it's up. Empty leaves the trailer off
// the game's page and the splash's card, and shows the thumbnail alone on the
// brand kit. A page shows the thumbnail and only loads the player once
// someone clicks it.
export const TRAILER_ID = GAMES["dunder-quest"].trailer.youtube;
export const FM_TRAILER_ID = GAMES.flatmates.trailer.youtube;
export const CURB_TRAILER_ID = GAMES.curb.trailer.youtube;
export const PRINCE_TRAILER_ID = GAMES.prince.trailer.youtube;
export const JOIN_TRAILER_ID = GAMES.lieutenant.trailer.youtube;
export const GREEDY_TRAILER_ID = GAMES.greedy.trailer.youtube;
export const SHELL_TRAILER_ID = GAMES.shell.trailer.youtube;
export const NOTHING_TRAILER_ID = GAMES.nothing.trailer.youtube;
export const WHO_TRAILER_ID = GAMES.who.trailer.youtube;
export const GRID_TRAILER_ID = GAMES.grid.trailer.youtube;
// The channel every trailer goes up on.
export const CHANNEL = "https://www.youtube.com/@dunderquest";
// A rolling release CI refreshes on every push to main.
export const DOWNLOADS = `${REPO}/releases/download/builds`;
export const RELEASE_PAGE = `${REPO}/releases/tag/builds`;

// deno-lint-ignore no-explicit-any
export type Json = any;

export function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

// Every literal replace, in full: String.replace would read `$` in the
// replacement as a pattern.
export function rep(text: string, from: string, to: string): string {
  return text.split(from).join(to);
}

// A string's length in characters, not UTF-16 units, so an emoji counts once,
// as it does in YouTube's and the platforms' limits.
export function len(text: string): number {
  return [...text].length;
}

// The logo, `__dunder_quest__`: the name written as a real Python dunder.
// Screen readers get the plain name. On a narrow screen it breaks after
// `dunder_`.
export const WORDMARK = '<span class="wordmark"><span class="sr">Dunder Quest</span>'
  + '<span aria-hidden="true"><i>__</i>dunder_<wbr>quest<i>__</i></span></span>';

// The site root is a splash of every game; Dunder Quest's own page is
// `dunder-quest/`, and its pages' logo goes there.
export const QUEST_PAGE = "dunder-quest/";
export const NAV: [string, string][] = [["lessons/", "Lessons"], ["guide/", "How to play"], [`${QUEST_PAGE}#download`, "Download"], ["", "All topics"]];
/** The site-wide bar: a Topics menu, Quizzes, Shorts, Blog and Search (static/social/bar.ts), which the Worker's pages share. */
export const HOME_NAV = "site";
/** A page that belongs to the whole site, not to one game: the site-wide bar with no competing Play button. */
export const SITE_PAGE = { nav: HOME_NAV, brand: "", play: "" } as const;

/** What each game teaches, where the name in games.ts (`lang`) isn't how a sentence would put it. */
export const TOPICS: Partial<Record<GameKey, string>> = { greedy: "regex", shell: "the shell" };
export const topic = (key: GameKey): string => TOPICS[key] ?? GAMES[key].lang;
/** "Python, JavaScript and Rust": every game's subject, oldest game first. */
export function topicList(): string {
  const all = RELEASED.map(topic);
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

/** Social preview and analytics tags. `path` is the page's address under
 * the site root, or null for pages with no address of their own (the 404). */
export function headTags(title: string, description: string, path: string | null, image: string, alt: string): string {
  const url = path !== null ? `${SITE_URL}${path}` : "";
  const tags = [
    url ? `<link rel="canonical" href="${url}">` : "",
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Dunder Quest">',
    '<meta property="og:locale" content="en_US">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    url ? `<meta property="og:url" content="${url}">` : "",
    `<meta property="og:image" content="${SITE_URL}static/img/og/${image}">`,
    `<meta property="og:image:secure_url" content="${SITE_URL}static/img/og/${image}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    `<meta property="og:logo" content="${SITE_URL}static/img/og/logo.png">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${SITE_URL}static/img/og/${image}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
    '<meta name="theme-color" content="#f6f2e9">',
  ];
  if (CF_ANALYTICS_TOKEN) {
    tags.push(`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${CF_ANALYTICS_TOKEN}"}'></script>`);
  }
  return tags.filter((t) => t).join("\n");
}

/** A guardian's name at the start of a line: "the Bridgekeeper" -> "The Bridgekeeper". */
export function cap(text: string): string {
  return text.slice(0, 1).toUpperCase() + text.slice(1);
}

export const HOME_ALT = GAMES["dunder-quest"].ogAlt;

export type PageOptions = {
  active?: string; description?: string; scripts?: string; path?: string | null; image?: string; imageAlt?: string;
  nav?: [string, string][] | typeof HOME_NAV; brand?: string; play?: string; fonts?: string; fullTitle?: string; foot?: string;
  social?: boolean;
  /** Keep the page out of search engines (the club's leave page). */
  noindex?: boolean;
  /** More for the <head> (the blog's feed). */
  head?: string;
};

/** Kept exported for compatibility with any caller; the reimagined theme uses clean Studio Paper instead of a fixed sky overlay. */
export const SKY = skyHtml();

/** Inline boot script that restores the user's chosen light/dark studio theme before first paint. */
export const THEME_BOOT = '<script>(function(){try{var t=localStorage.getItem("dq-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;}catch(e){}})();</script>';

/** Accessible sun/moon button in the top bar for toggling Studio Paper / Carbon Studio. */
export const THEME_TOGGLE = '<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Switch to dark Carbon Studio theme" title="Switch theme">'
  + '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
  + '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
  + "</button>";

export function page(title: string, body: string, prefix: string, {
  active = "", description = "", scripts = "", path = null, image = "home.png", imageAlt = HOME_ALT,
  nav = NAV, brand = QUEST_PAGE, play = "play/", fonts = "", fullTitle = "", foot = "", social = false, noindex = false, head = "",
}: PageOptions = {}): string {
  const site = nav === HOME_NAV;
  const links = nav === HOME_NAV ? siteNav(prefix, active) : nav.map(([href, label]) => {
    const current = active && active === href ? ' aria-current="page"' : "";
    return `<a href="${prefix}${href}"${current}>${label}</a>`;
  }).join("");
  const playBtn = play ? `\n  <a class="btn btn-small" href="${prefix}${play}">Play</a>` : "";
  const current = (href: string) => (path === href ? ' aria-current="page"' : "");
  const footHtml = site
    ? `<div class="foot-inner">
    <div class="foot-brand-col">
      <a class="brand" href="${prefix}"><span class="brand-badge"><img src="${prefix}static/img/squire.png" alt="" width="16" height="24"></span>${WORDMARK}</a>
      <p>${foot || "Free browser games, live playgrounds, verified quizzes and one-minute lessons for learning real code — with zero sign-up."}</p>
    </div>
    <div class="foot-col">
      <h3>Learn</h3>
      <ul>
        <li><a href="${prefix}learn/"${current("learn/")}>All topics</a></li>
        <li><a href="${prefix}quiz/"${current("quiz/")}>Quizzes</a></li>
        <li><a href="${prefix}shorts/"${current("shorts/")}>One-minute Shorts</a></li>
        <li><a href="${prefix}search/"${current("search/")}>Search</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Community</h3>
      <ul>
        <li><a href="${prefix}club/"${current("club/")}>Dunder Club</a></li>
        <li><a href="${prefix}leaderboards/"${current("leaderboards/")}>Leaderboards</a></li>
        <li><a href="${prefix}me/"${current("me/")}>Your progress</a></li>
        <li><a href="${prefix}blog/"${current("blog/")}>Blog</a></li>
        <li><a href="${CHANNEL}">YouTube</a></li>
      </ul>
    </div>
    <div class="foot-col">
      <h3>Studio</h3>
      <ul>
        <li><a href="${prefix}about/"${current("about/")}>About</a></li>
        <li><a href="${prefix}teachers/"${current("teachers/")}>For teachers</a></li>
        <li><a href="${prefix}feedback/"${current("feedback/")}>Feedback</a></li>
        <li><a href="${REPO}">GitHub</a></li>
        <li><a href="${prefix}privacy/"${current("privacy/")}>Privacy</a> · <a href="${prefix}terms/"${current("terms/")}>Terms</a></li>
        <li><a class="help" href="${prefix}brand/" title="The brand kit">Brand kit</a></li>
      </ul>
    </div>
  </div>
  <div class="foot-bottom">
    <p><img src="${prefix}static/img/tin.png" alt="" width="12" height="12"> Every snippet checked automatically against the real tools.</p>
    <a class="continue" href="#main"><span aria-hidden="true">CONTINUE? <b>9</b></span><span class="sr">Back to the top</span></a>
  </div>`
    : `<div class="foot-simple">
    <p><img src="${prefix}static/img/tin.png" alt="" width="12" height="12"> ${foot || "Dunder Quest. A squire's quest for the Grail, and six lessons of Python on the way."}</p>
    <p class="foot-row"><a href="${prefix}play/">Play Dunder Quest</a> · <a href="${prefix}lessons/">Lessons</a> · <a href="${prefix}guide/">How to play</a> · <a href="${prefix}learn/python/">Learn Python</a> · <a href="${prefix}">All topics</a> · <a href="${prefix}about/">About</a> · <a href="${prefix}privacy/">Privacy</a> · <a href="${prefix}terms/">Terms</a></p>
    <p><a class="continue" href="#main"><span aria-hidden="true">CONTINUE? <b>9</b></span><span class="sr">Back to the top</span></a></p>
  </div>`;
  fullTitle = fullTitle || (!title ? "Dunder Quest" : `${title} · Dunder Quest`);
  const desc = description || "Dunder Quest is a pixel-art platformer that teaches Python. Play it in your browser or download it.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ""}
${headTags(fullTitle, desc, path, image, imageAlt)}
<link rel="icon" href="${prefix}static/img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800${fonts}&display=swap" rel="stylesheet">
${THEME_BOOT}
<link rel="stylesheet" href="${prefix}static/style.css">${social ? "\n" + SOCIAL_CSS : ""}${head ? "\n" + head : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="${prefix}${brand}"><span class="brand-badge"><img src="${prefix}static/img/squire.png" alt="" width="16" height="24"></span>${WORDMARK}</a>
  <nav aria-label="Site">${links}</nav>${playBtn}
  ${THEME_TOGGLE}
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  ${footHtml}
</footer>
${menuScript(prefix)}
<script src="${prefix}static/arcade.js" defer></script>
${scripts}${social ? "\n" + SOCIAL_JS : ""}
</body>
</html>
`;
}

/** Links to every game but this one, for the foot of a game's page: "Docker Who, the Docker game". */
export function otherGames(key: GameKey, prefix: string): string {
  return ORDER.filter((other) => other !== key)
    .map((other) => `<a href="${prefix}${GAMES[other].page.slice(1)}">${esc(GAMES[other].name)}, ${GAMES[other].kind}</a>`).join(" · ");
}

/** A trailer's thumbnail that turns into the player when clicked
 * (static/trailer.js), or just the thumbnail before it's uploaded. */
export function trailerPlayer(video: string, thumb: string, alt: string, name: string): string {
  const image = `<img src="${thumb}" alt="${esc(alt)}" width="1920" height="1080" loading="lazy">`;
  if (!video) return `<div class="trailer">${image}</div>`;
  return `<a class="trailer" href="https://www.youtube.com/watch?v=${video}" data-yt="${video}">${image}`
    + `<span class="trailer-play" aria-hidden="true"></span><span class="sr">Play the ${esc(name)} trailer</span></a>`;
}

// A text file with \n line ends, however git checked it out.
export function read(path: string): string {
  return readFileSync(path, "utf-8").replace(/\r\n?/g, "\n");
}

export function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf-8");
}

/** Give a game's exported page the same preview and analytics tags as the
 * site. Godot (or Vite) writes the page after this script builds the site,
 * so `scripts/export_web.sh` runs this as a second step. */
export function tagGamePage(index: string, title: string, desc: string, path: string, image: string, alt: string, game = ""): void {
  const text = read(index);
  if (text.includes('property="og:title"')) return;
  const tags = `<meta name="description" content="${esc(desc)}">\n${headTags(title, desc, path, image, alt)}\n${game ? socialPlayTags(game) : ""}`;
  write(index, text.replace("</head>", () => tags + "</head>"));
  console.log(`tagged ${index}`);
}

// The social layer (site/static/social/, served by deploy/src): the
// leaderboards, cloud saves, certificates and screenshot sharing. Its paths
// are absolute, since the API only exists on the real host anyway.
export const SOCIAL_CSS = '<link rel="stylesheet" href="/static/social/social.css">';
export const SOCIAL_JS = '<script type="module" src="/static/social/site.js"></script>';
/** "Welcome back": a returning player's place in a game (or, with "any", their last game) and a button to carry on.
 * Hidden until site/static/social/resume.ts fills it; `btn` is the page's own button class. */
export function resumePanel(game: string, btn = "btn"): string {
  return `<div data-dq-resume="${game}" data-dq-btn="${btn}" hidden></div>`;
}
export const RESUME_JS = '<script type="module" src="/static/social/resume.js"></script>';

/** What a play page needs for the social layer. The first script asks WebGL to
 * keep each frame, so the screenshot button can read the canvas; it has to run
 * before Godot makes its context. play.js is the toolbar and the bridge the
 * game's Social autoload calls. */
export function socialPlayTags(game: string): string {
  const keep = "(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){"
    + "if(t==='webgl2'||t==='webgl'){o=Object.assign({},o,{preserveDrawingBuffer:true});}return g.call(this,t,o);};})();";
  return `<script>${keep}</script>\n${SOCIAL_CSS}\n<script type="module" src="/static/social/play.js?game=${game}"></script>\n`;
}
