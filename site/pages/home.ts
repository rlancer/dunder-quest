// The site root, /: "What do you want to learn?" opens straight into the
// topic picker, with starter guidance, how-it-works overview, a compact
// Dunder Club strip, and the castle/gorge cameos in the gaps.

import { gameIcon } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { playground } from "../../content/try/try.ts";
import { type Post } from "../../deploy/src/post.ts";
import { CURB, FLATMATES, LIEUTENANT, PRINCE, QUEST, QUEST_PAGE, SITE_PAGE, SITE_URL, page, resumePanel, topic } from "../lib.ts";
import { learnTopics, topicGridHtml } from "./learn.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts } from "./shorts.ts";

/** "Rust in Curb Your Oxidation, Python in Dunder Quest ... and CSS in Grid Designs", for the descriptions search engines show. */
export function topicsInGames(order: GameKey[]): string {
  const all = order.map((key) => `${topic(key)} in ${GAMES[key].name}`);
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

/** What a game's game.json holds for the site's home/cameo setup. */
export type HomeGame = { hook: string; more: string; alt: string; trailer: string; thumbAlt: string; cameo: Cameo };

/** A game's characters on the home page, in the gaps between its sections
 * (the lanes; `.lane`, `.wall` and `.parade` in style.css). */
export type Cameo = { peek?: string[]; trundle?: string; act?: keyof typeof ACTS };
export const actor = (name: string, extra = "") => `<span class="cm cm-${name}"><i class="go"></i><i class="pose"></i>${extra}</span>`;
export const march = (...names: string[]) => names.map((name) => `<i class="pm pm-${name}"></i>`).join("");
export const ACTS = {
  // The Grail waits past the bunny. The squire gallops up, thinks again, and a very large foot lands where he stood.
  quest: { lane: "top", html: '<i class="cm-grail"></i>' + actor("bunny") + actor("squire") + '<i class="cm-foot"></i>', parade: march("walks", "tom", "mi", "squire") },
  rewind: { lane: "top", html: actor("prince", '<i class="back"></i>'), parade: "" }, // the Prince runs in, raises the dagger, and is run back out
  door: { lane: "band", html: actor("null") + actor("lt"), parade: march("null", "lt") }, // the Lieutenant reaches the door, and turns round
  flat: { lane: "band", html: actor("jazz") + actor("clive"), parade: march("jazz", "clive") }, // Jazz stops to play; Clive would like to get on
  stare: { lane: "wall", html: '<i class="cm-barry"></i>', parade: "" }, // Barry squints over the wall, then despairs
} as const;
/** The sprite sheets the turns (and Prince/Lieutenant page playthings) use, copied to static/img/cameo/. */
export const CAMEO_SHEETS: [string, string][] = [
  [PRINCE, "prince"], [LIEUTENANT, "lt"], [LIEUTENANT, "null"], [FLATMATES, "clive"], [FLATMATES, "jazz"], [CURB, "barry"],
  [QUEST, "foe_1"], [QUEST, "foe_3"], [QUEST, "foe_4"],
];
/** The side-scroller scenery behind the lanes: a Dunder Quest stage's three parallax layers each. */
export const CAMEO_SCENES = ["castle", "gorge"];
export const scene = (name: string, extra: string, lane: string) =>
  `<div class="scene scene-${name}${extra}" aria-hidden="true"><i class="sc sc-far"></i><i class="sc sc-mid"></i><i class="sc sc-near"></i>${lane}</div>`;

/** The home page's lanes of characters, from each game's cameo, in release order. Decoration: hidden from readers and the keyboard. */
export function cameoLanes(home: Record<GameKey, HomeGame>, img: (key: GameKey, file: string) => string): { top: string; band: string; wall: string; parade: string } {
  const lanes = { top: "", band: "" };
  const wall: string[] = [];
  let trundle = "", parade = "";
  for (const key of RELEASED) {
    const cameo = home[key].cameo;
    const face = (file: string) => `<img src="${img(key, file)}" alt="" width="72" height="72" loading="lazy">`;
    for (const file of cameo.peek ?? []) wall.push(face(file));
    if (cameo.trundle) trundle += `<span class="trundle">${face(cameo.trundle)}</span>`;
    const act = cameo.act && ACTS[cameo.act];
    if (!act) continue;
    if (act.lane === "wall") wall.push(act.html);
    else lanes[act.lane] += act.html;
    parade = act.parade + parade; // the oldest game leads, at the right
  }
  const peeks = wall.reverse().map((inner, i) => `<span class="peek" style="--i:${i};--t:${((i * 0.618) % 1).toFixed(3)}"><span>${inner}</span></span>`).join("");
  return {
    top: lanes.top && scene("castle", "", `<div class="lane lane-top">${lanes.top}</div>`),
    band: lanes.band && `<div class="lane lane-band" aria-hidden="true">${lanes.band}</div>`,
    wall: peeks && `<div class="wall" aria-hidden="true"><div class="wall-in" style="--count:${wall.length}">${trundle}${peeks}</div></div>`,
    parade: parade && scene("gorge", " scene-foot", `<div class="lane lane-foot"><span class="parade">${parade}</span></div>`),
  };
}

export function homeGames(): Record<GameKey, HomeGame> {
  return Object.fromEntries(RELEASED.map((key) => {
    const { cameo, more, hook } = GAMES[key].home;
    return [key, { cameo: cameo as HomeGame["cameo"], more, alt: GAMES[key].ogAlt, trailer: GAMES[key].trailer.youtube, thumbAlt: GAMES[key].trailer.thumbAlt, hook }];
  })) as Record<GameKey, HomeGame>;
}

/** The site root: "What do you want to learn?" straight into the 10 topics,
 * starter paths for newcomers, a 3-step explanation of how every topic works,
 * and a compact Dunder Club strip at the bottom. Nothing here is ordered by
 * hand: topics, level counts and playgrounds flow from topics.json, games.ts
 * and content/try/. */
export function buildSplash(_posts: Post[], prefix = ""): string {
  const home = homeGames();
  const img = (key: GameKey, file: string) => gameIcon(key, prefix).replace("icon.svg", file);
  const cast = cameoLanes(home, img);
  const topics = learnTopics();
  const playgrounds = topics.filter((key) => Boolean(playground(key)));
  const quizzes = allQuizzes();
  const shorts = allShorts();
  const levels = RELEASED.reduce((n, key) => n + GAMES[key].levels.length, 0);

  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Dunder Quest",
    url: SITE_URL,
    description: `Free pixel-art games, playgrounds, quizzes and one-minute lessons that teach real programming: ${topicsInGames(RELEASED)}.`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }).replace(/</g, "\\u003c")}</script>`;

  const body = `
<section class="home-open" id="games" aria-labelledby="home-h">
  <p class="home-eyebrow">Free · In your browser · No&nbsp;sign&#8209;up</p>
  <h1 id="home-h">What do you want to learn?</h1>
  <p class="home-sub">Pick a topic to start with a free game, a 3-minute quiz, one-minute lessons — or run real code right in your browser.</p>
  ${resumePanel("any", "btn btn-small")}
  <ul class="topic-grid">${topicGridHtml(prefix)}
  </ul>
  <div class="home-guide-bar">
    <div class="starter-paths">
      <p class="starter-label">Not sure where to start?</p>
      <ul>
        <li><b>New to coding?</b> <a href="${prefix}learn/python/">Start with Python →</a></li>
        <li><b>Building for the web?</b> <a href="${prefix}learn/javascript/">JavaScript</a> or <a href="${prefix}learn/css/">CSS</a></li>
        <li><b>Leveling up dev tools?</b> <a href="${prefix}learn/git/">Git</a>, <a href="${prefix}learn/sql/">SQL</a> or <a href="${prefix}learn/docker/">Docker</a></li>
      </ul>
    </div>
    <form class="home-search" action="${prefix}search/" method="get" role="search">
      <label class="sr" for="home-q">Search a programming concept</label>
      <input id="home-q" type="search" name="q" placeholder="Try LEFT JOIN, git revert, flex-wrap…">
      <button class="btn btn-small btn-ghost" type="submit">Search</button>
    </form>
  </div>
</section>

${cast.top}
<section class="section home-how" aria-labelledby="how-h">
  <p class="kicker">How every topic works</p>
  <h2 id="how-h">Learn by doing — verified against the real tools</h2>
  <ol class="how-steps">
    <li>
      <span class="how-num" aria-hidden="true">1</span>
      <h3>Play a short game</h3>
      <p>${RELEASED.length} free pixel-art browser games teach core subjects from start to finish, with a certificate when you finish.</p>
      <a href="${prefix}learn/">Browse all ${topics.length} topics →</a>
    </li>
    <li>
      <span class="how-num" aria-hidden="true">2</span>
      <h3>Run code &amp; test yourself</h3>
      <p>${playgrounds.length} topics include a live browser playground, and ${quizzes.length} have a 3-minute quiz with instant explanations.</p>
      <a href="${prefix}quiz/">Take a quiz →</a>
    </li>
    <li>
      <span class="how-num" aria-hidden="true">3</span>
      <h3>Watch 1-minute lessons</h3>
      <p>Quick character-acted videos: the common trap first, then the fix, shown working with copyable code.</p>
      <a href="${prefix}shorts/">Browse ${shorts.length} lessons →</a>
    </li>
  </ol>
  <p class="fine home-proof"><b>${topics.length}</b> topics · <b>${levels}</b> game levels · <b>${playgrounds.length}</b> live playgrounds · every snippet checked automatically against Python, Node, rustc, git, SQLite, RegExp, bash, HTTP fetch, Docker and Chrome.</p>
</section>

<section class="section" aria-labelledby="club-end-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="club-end-h">Know when a new topic or game drops</h2>
      <p class="lede">Occasional updates from the <a href="${prefix}blog/">blog</a> when something new is ready to play. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "home-end")}</div>
  </div>
</section>
${cast.parade}
`;
  // Links to the old home's sections (in trailer descriptions, for one) now
  // belong to Dunder Quest's page.
  const old = `<script>if (/^#(download|trailer)$/.test(location.hash)) location.replace("${prefix}${QUEST_PAGE}" + location.hash);</script>`;
  return page("", body, prefix, {
    description: `What do you want to learn? Free pixel-art games, live playgrounds, quizzes and one-minute lessons teaching ${topicsInGames(RELEASED)}.`,
    path: "", ...SITE_PAGE, fullTitle: "Dunder Quest · Learn Python, JavaScript, SQL, Git, Rust, CSS & more",
    head: ld,
    scripts: `${old}\n<script src="${prefix}static/cameo.js" defer></script>`, social: true,
  });
}
