// The site root, /: the Dunder Club's invitation, the newest game and every
// other game, newest first (RELEASED), with the cameos in the gaps.

import { gameIcon, gamePage } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, isNew, type GameKey } from "../static/social/games.ts";
import { quizWord } from "../../content/quiz/quiz.ts";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
import { playground } from "../../content/try/try.ts";
import { type Post } from "../../deploy/src/post.ts";
import { CHANNEL, CURB, FLATMATES, LIEUTENANT, PRINCE, QUEST, QUEST_PAGE, SITE_PAGE, SITE_URL, WORDMARK, esc, page, resumePanel, topic, trailerPlayer } from "../lib.ts";
import { postCard } from "./blog.ts";
import { learnTopics } from "./learn.ts";
import { allShorts, shortUrl } from "./shorts.ts";
import { allQuizzes, quizSlug } from "./quiz.ts";

/** Track and play-style tags for the home page's game catalog filter. */
type Track = "web" | "backend" | "systems";
const GAME_META: Record<GameKey, { track: Track; style: string }> = {
  "dunder-quest": { track: "backend", style: "Platformer" },
  flatmates: { track: "web", style: "Platformer" },
  curb: { track: "systems", style: "Puzzle" },
  prince: { track: "systems", style: "Platformer" },
  lieutenant: { track: "backend", style: "Puzzle · No typing" },
  greedy: { track: "systems", style: "Puzzle · No typing" },
  shell: { track: "backend", style: "Puzzle · No typing" },
  nothing: { track: "web", style: "Puzzle · No typing" },
  who: { track: "backend", style: "Puzzle · No typing" },
  grid: { track: "web", style: "Puzzle · No typing" },
};

/** "Rust in Curb Your Oxidation, Python in Dunder Quest ... and CSS in Grid Designs", for the descriptions search engines show. */
export function topicsInGames(order: GameKey[]): string {
  const all = order.map((key) => `${topic(key)} in ${GAMES[key].name}`);
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

/** What the home page says about a game, beyond what games.ts knows: a line or
 * two on what it is, the words on its link, and its art and trailer. A new
 * game needs an entry here and its key on the end of RELEASED in games.ts;
 * the page, the bar's menu and the footer follow from those. */
export type HomeGame = { hook: string; more: string; alt: string; trailer: string; thumbAlt: string; cameo: Cameo };

/** A game's characters on the home page, in the gaps between its sections
 * (the lanes; `.lane`, `.wall` and `.parade` in style.css). `peek` is all a
 * new game needs: head-and-shoulders portraits from its `static/img/<game>/`,
 * who look over the wall above the leaderboard now and then. `trundle` is a
 * portrait that goes along behind the wall instead. `act` is one of the
 * hand-made turns in ACTS, for a game whose sprites have frames. */
export type Cameo = { peek?: string[]; trundle?: string; act?: keyof typeof ACTS };
/** The hand-made turns: which lane each plays in ("top" is the ledge under
 * the hero, "band" the foot of the newest game's band, "wall" the wall the
 * portraits peek over), its actors, and who it sends to the parade along
 * the footer. An actor is a `.cm` with a looping `.go` and a `.pose`; a
 * marcher is a `.pm`; style.css moves them, by class. */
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
/** The sprite sheets the turns use, copied from the games' own art to static/img/cameo/. */
export const CAMEO_SHEETS: [string, string][] = [
  [PRINCE, "prince"], [LIEUTENANT, "lt"], [LIEUTENANT, "null"], [FLATMATES, "clive"], [FLATMATES, "jazz"], [CURB, "barry"],
  [QUEST, "foe_1"], [QUEST, "foe_3"], [QUEST, "foe_4"],
];
/** The side-scroller scenery behind two of the lanes: a Dunder Quest stage's three parallax layers each, copied the same way. */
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
  // Each head comes up at its own moment: the golden ratio spreads them round the loop however many there are.
  const peeks = wall.reverse().map((inner, i) => `<span class="peek" style="--i:${i};--t:${((i * 0.618) % 1).toFixed(3)}"><span>${inner}</span></span>`).join("");
  return {
    top: lanes.top && scene("castle", "", `<div class="lane lane-top">${lanes.top}</div>`),
    band: lanes.band && `<div class="lane lane-band" aria-hidden="true">${lanes.band}</div>`,
    wall: peeks && `<div class="wall" aria-hidden="true"><div class="wall-in" style="--count:${wall.length}">${trundle}${peeks}</div></div>`,
    parade: parade && scene("gorge", " scene-foot", `<div class="lane lane-foot"><span class="parade">${parade}</span></div>`),
  };
}

export function homeGames(): Record<GameKey, HomeGame> {
  // The card's words, cameo and pictures' alt text are the game's game.json (`home`, `ogAlt`, `trailer`).
  return Object.fromEntries(RELEASED.map((key) => {
    const { cameo, more, hook } = GAMES[key].home;
    return [key, { cameo: cameo as HomeGame["cameo"], more, alt: GAMES[key].ogAlt, trailer: GAMES[key].trailer.youtube, thumbAlt: GAMES[key].trailer.thumbAlt, hook }];
  })) as Record<GameKey, HomeGame>;
}

/** The site root. The Dunder Club's invitation shares the top with the name;
 * then the newest game, with its trailer; then every other game, newest
 * first, as cards of one size; then the leaderboard, the blog's latest posts
 * and the club again. Nothing here names a game by hand: the order
 * is RELEASED's, so the page stays right as games and acts come out. */
export function buildSplash(posts: Post[], prefix = ""): string {
  const home = homeGames();
  const newestFirst = [...RELEASED].reverse();
  const [latest, ...rest] = newestFirst;
  const img = (key: GameKey, file: string) => gameIcon(key, prefix).replace("icon.svg", file);
  const count = (key: GameKey) => `${GAMES[key].levels.length} ${GAMES[key].unit[GAMES[key].levels.length === 1 ? 0 : 1]}`;
  const levels = RELEASED.reduce((n, key) => n + GAMES[key].levels.length, 0);

  // The subjects lead to their quizzes, oldest game first, like /quiz/.
  const quizzes = allQuizzes();
  const chips = quizzes.map((quiz) =>
    `<li><a href="${prefix}quiz/${quizSlug(quiz)}/" style="--accent:${GAMES[quiz.game].accent}">${esc(quizWord(quiz))}</a></li>`).join("");
  const topics = learnTopics();
  const playgrounds = topics.filter((key) => Boolean(playground(key)));
  const tryChips = playgrounds.map((key) => {
    const game = RELEASED.find((g) => GAMES[g].topic === key)!;
    return `<li><a href="${prefix}learn/${key}/#try" style="--accent:${GAMES[game].accent}">${esc(TOPICS[key].word)}</a></li>`;
  }).join("");
  const shorts = allShorts();
  // The newest four, one a game, so the band shows four subjects.
  const picked = shorts.filter((s, i) => shorts.findIndex((t) => t.game === s.game) === i).slice(0, 4);
  const shortCards = picked.map((s) => `
    <li style="--accent:${GAMES[s.game].accent}"><a href="${shortUrl(s, prefix)}">
      <img src="${prefix}static/img/shorts/${s.name}.png" alt="" width="480" height="270" loading="lazy">
      <span class="kicker">${esc(topic(s.game))}</span><b>${esc(s.title)}</b></a></li>`).join("");
  // The club's card shows the last few games out, and an empty place for the next.
  const slots = RELEASED.slice(-4).map((key) => `<img src="${gameIcon(key, prefix)}" alt="" width="44" height="44">`).join("");

  const cast = cameoLanes(home, img);
  const def = GAMES[latest];
  const lessons = def.levels.map((level) => `<li>${esc(level.lesson)}</li>`).join("");
  const filter = [
    ["all", "All games"],
    ["web", "Web (JS, CSS, HTTP)"],
    ["backend", "Backend & data (Python, SQL, Bash, Docker)"],
    ["systems", "Tools & systems (Git, Regex, Rust)"],
  ].map(([value, label], i) =>
    `<label><input type="radio" name="track" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`).join("");
  const cards = rest.map((key) => {
    const game = GAMES[key];
    const meta = GAME_META[key];
    const about = gamePage(key, prefix);
    return `
    <li class="game" id="game-${key}" data-track="${meta.track}" style="--accent:${game.accent}">
      <a class="game-art" href="${about}"><img src="${prefix}static/img/og/${game.og}" alt="${esc(home[key].alt)}" width="1200" height="630" loading="lazy"></a>
      <div class="game-copy">
        <p class="game-kick"><span class="kicker">Learn ${esc(topic(key))}</span>${isNew(key) ? '<span class="new">New</span>' : ""}<span class="game-count">${count(key)}</span></p>
        <h3><a href="${about}">${esc(game.name)}</a></h3>
        <p class="game-meta"><span>${esc(meta.style)}</span><span class="dq-card-prog" data-dq-card="${key}" hidden></span></p>
        <p>${home[key].hook}</p>
        <div class="cta"><a class="btn btn-small" href="${prefix}${game.play.slice(1)}">Play<span class="sr"> ${esc(game.name)}</span></a><a class="game-more" href="${about}">${home[key].more} →</a><a class="game-more" href="${prefix}learn/${game.topic}/">Topic hub →</a>${
  home[key].trailer ? `<a class="game-more" href="https://www.youtube.com/watch?v=${home[key].trailer}">Trailer<span class="sr"> for ${esc(game.name)}</span> →</a>` : ""}</div>
      </div>
    </li>`;
  }).join("");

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
<section class="home-hero">
  <div class="home-pitch">
    <p class="prompt" aria-hidden="true">&gt;&gt;&gt; help(games)</p>
    <h1>${WORDMARK}</h1>
    <p class="tag">Learn real programming, a few minutes at a time. Free, in your browser.</p>
    <ul class="doors">
      <li><a href="${prefix}learn/"><span class="door-kick">${topics.length} topics · ${playgrounds.length} playgrounds</span><b>Learn by topic</b><span>The game, a live playground, quiz and Shorts together.</span></a></li>
      <li><a href="${prefix}quiz/"><span class="door-kick">${quizzes.length} quizzes</span><b>Test yourself</b><span>Ten questions, three minutes, then share your score.</span></a></li>
      <li><a href="${prefix}shorts/"><span class="door-kick">${shorts.length} lessons</span><b>Learn in a minute</b><span>The trap first, then the fix, shown working.</span></a></li>
      <li><a href="#games"><span class="door-kick">${RELEASED.length} games</span><b>Play to learn</b><span>One skill each, start to finish, with a story.</span></a></li>
    </ul>
    ${resumePanel("any", "btn btn-small")}
    <p class="chips-label" id="try-h">Try code live in your browser</p>
    <ul class="chips chips-try" aria-labelledby="try-h">${tryChips}</ul>
    <p class="chips-label" id="chips-h">Take a quiz on</p>
    <ul class="chips" aria-labelledby="chips-h">${chips}</ul>
  </div>
  <aside class="club-card" id="club" aria-labelledby="club-h">
    <span class="club-stamp" aria-hidden="true">Free</span>
    <p class="kicker">Dunder Club</p>
    <h2 id="club-h">Know when the next game is ready</h2>
    <p>A new game, or a new act of one, comes out every few weeks. Club members get an email when it's ready to play, and the <a href="${prefix}blog/">blog</a>'s other posts in between.</p>
    <div class="club-slots" aria-hidden="true">${slots}<span class="club-next">?</span><span class="club-next-label">The next one:<br>we'll write</span></div>
    ${clubJoinHtml(`${prefix}club/`, "home")}
  </aside>
</section>

${cast.top}
<section class="section home-shorts" aria-labelledby="shorts-h">
  <p class="kicker">One-minute lessons</p>
  <h2 id="shorts-h">Learn something in a minute</h2>
  <p class="lede">Short videos, each about one thing people search for, acted by the characters of our games: the trap first, then the fix, shown working. Every one has its code and every word that's said on <a href="${prefix}shorts/">our page of lessons</a>.</p>
  <ul class="shorts-home">${shortCards}
  </ul>
  <div class="cta"><a class="btn btn-small" href="${prefix}shorts/">Every lesson</a><a class="btn btn-small btn-ghost" href="${prefix}learn/">Learn by topic</a><a class="btn btn-small btn-ghost" href="${prefix}quiz/">Every quiz</a></div>
</section>

<section class="latest" id="games" style="--accent:${def.accent}" aria-labelledby="latest-h">
  <div class="latest-in">
    <div class="latest-copy">
      <p class="game-kick"><span class="new">Just out</span><span class="kicker">Learn ${esc(topic(latest))}</span><span class="dq-card-prog" data-dq-card="${latest}" hidden></span></p>
      <h2 id="latest-h">${esc(def.name)}</h2>
      <p class="lede">${home[latest].hook}</p>
      <p class="latest-count">${count(latest)} · ${esc(GAME_META[latest].style)}, in this order:</p>
      <ol class="latest-lessons">${lessons}</ol>
      <div class="cta">
        <a class="btn" href="${prefix}${def.play.slice(1)}">Play ${esc(def.name)}</a>
        <a class="btn btn-ghost" href="${gamePage(latest, prefix)}">${home[latest].more}</a>
        <a class="btn btn-ghost" href="${prefix}learn/${def.topic}/">Try ${esc(TOPICS[def.topic as TopicKey].word)} live</a>
      </div>
    </div>
    <div class="latest-media">
      ${trailerPlayer(home[latest].trailer, img(latest, "trailer.png"), home[latest].thumbAlt, def.name)}
    </div>
  </div>
  ${cast.band}
</section>

<section class="section games-catalog" id="catalog" aria-labelledby="games-h">
  <p class="kicker">Every game</p>
  <h2 id="games-h">One game, one skill, start to finish</h2>
  <p class="lede">Each one teaches a single thing from the first step, with a cast and a story of its own. They're free, they run in your browser, and you never have to sign up to play.</p>
  <form class="post-filter games-filter" aria-label="Filter games by track">${filter}</form>
  <ul class="games">${cards}
  </ul>
  <p class="count"><b>${RELEASED.length}</b> games · <b>${levels}</b> levels · every snippet checked against the real thing, from Python and rustc to git, SQLite, bash, Docker and Chrome. Trailers are on <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
${cast.wall}

<section class="section" aria-labelledby="board-h">
  <p class="kicker">Leaderboard</p>
  <h2 id="board-h">Top of the class</h2>
  <p class="lede">Every level you clear in any game earns XP and puts you on the boards, with no sign-up. Finish a game and you get a certificate with your name on it, ready for LinkedIn.</p>
  <div class="dq-mini" id="dq-mini-board"></div>
  <div class="cta"><a class="btn btn-small" href="${prefix}leaderboards/">Every leaderboard</a><a class="btn btn-small btn-ghost" href="${prefix}me/">Your progress</a></div>
</section>

<section class="section" aria-labelledby="blog-h">
  <p class="kicker">From the blog</p>
  <h2 id="blog-h">Things we tried</h2>
  <p class="lede">What happened on the way to each game, the ideas that didn't make it included.</p>
  <ul class="posts posts-home">${posts.slice(0, 3).map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>
  <div class="cta"><a class="btn btn-small btn-ghost" href="${prefix}blog/">Every post</a></div>
</section>

<section class="section" aria-labelledby="club-end-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="club-end-h">Don't miss the next one</h2>
      <p class="lede">A new game, or a new act of one, comes out every few weeks. Join the club and we'll write when each one is ready to play. The newsletter is the <a href="${prefix}blog/">blog</a>, by email: that, now and then how a game got made, and nothing else.</p>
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
    description: `Free pixel-art games, live playgrounds, quizzes and one-minute lessons that teach real programming: ${topicsInGames(RELEASED)}. Play them in your browser.`,
    path: "", ...SITE_PAGE, fullTitle: "Dunder Quest · Games, playgrounds and quizzes that teach programming",
    head: ld,
    scripts: `${old}\n<script src="${prefix}static/trailer.js"></script>\n<script src="${prefix}static/cameo.js" defer></script>`, social: true,
  });
}
