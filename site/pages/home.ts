// The site root, /: "What do you want to learn?", as a speed-dating night. Every
// topic has a profile card (dates.ts); swipe it away, or match and watch its first
// video. Below that: every video course; the newest Shorts; the lonely hearts
// column, which is every topic with a link to its page; what else there is to do;
// what the site is checked against; the Dunder Club; and the cameos.
// The games aren't linked from here (docs/decisions/site-design.md).

import { gameIcon } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { allTopicLessons } from "../../content/lessons/lessons.ts";
import { playground } from "../../content/try/try.ts";
import { TOPICS } from "../../content/topics.ts";
import { type Post } from "../../deploy/src/post.ts";
import { CURB, FLATMATES, LIEUTENANT, PRINCE, QUEST, QUEST_PAGE, SITE_PAGE, SITE_URL, esc, page } from "../lib.ts";
import { dateCardsHtml, heartsHtml, learnTopics } from "./learn.ts";
import { FIRST_DATE } from "./dates.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts, newestPerTopic } from "./shorts.ts";
import { courseShelf, courseTopics, shortsStrip } from "./watch.ts";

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

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
/** A count to open a sentence with: "Fifteen", or the figure past twenty. */
const words = (n: number): string => WORDS[n] ?? String(n);

/** The site root. */
export function buildSplash(_posts: Post[], prefix = ""): string {
  const home = homeGames();
  const img = (key: GameKey, file: string) => gameIcon(key, prefix).replace("icon.svg", file);
  const cast = cameoLanes(home, img);
  const topics = learnTopics();
  const playgrounds = topics.filter((key) => Boolean(playground(key)));
  const quizzes = allQuizzes();
  const shorts = allShorts();
  const courses = courseTopics();
  const banks = [...allTopicLessons().values()];
  const writtenLessons = banks.reduce((n, bank) => n + bank.lessons.length, 0);
  const allFilmed = banks.every((bank) => bank.lessons.every((lesson) => lesson.video));
  const names = topics.map((key) => TOPICS[key].word);
  const nameList = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Dunder Quest",
    url: SITE_URL,
    description: `Free videos, lessons, quizzes and live playgrounds that teach real programming: ${nameList}.`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }).replace(/</g, "\\u003c")}</script>`;

  const body = `
<div class="band band-pink">
<section class="date" aria-labelledby="home-h" data-dates>
  <div class="date-copy">
    <h1 id="home-h">What do you want to learn?</h1>
    <p class="date-intro">${words(topics.length)} technologies are single and in your area. You have three minutes with each. Try not to mention the ex you learned at school.</p>
    <p class="date-says" role="status" data-date-says>First up is ${esc(TOPICS[FIRST_DATE].word)}. Be nice. They’ve had their hair done.</p>
    <p class="date-how">Swipe left if they’re not your type. Swipe right and they’ll show you a video.</p>
  </div>
  <div class="date-table">${dateCardsHtml(prefix)}
  </div>
</section>
</div>

<section class="section" aria-labelledby="courses-h">
  <div class="shelf-head"><h2 id="courses-h">${words(courses.length)} of them have made a film about it</h2><a href="${prefix}videos/">All the videos →</a></div>
  <p class="lede">Free video courses, a few minutes an episode. Press one and it plays right here.</p>
  <ul class="courses">${courseShelf(prefix)}
  </ul>
</section>

<div class="band band-yellow">
<section class="section" aria-labelledby="coffee-h">
  <div class="shelf-head"><h2 id="coffee-h">Just a coffee?</h2><a href="${prefix}shorts/">All ${shorts.length} Shorts →</a></div>
  <p class="lede">These are a minute each. You can fake a phone call if it goes badly.</p>
  ${shortsStrip(newestPerTopic(shorts, 6), prefix)}
</section>
</div>

<section class="section" aria-labelledby="hearts-h">
  <div class="hearts-head">
    <div>
      <h2 id="hearts-h">The lonely hearts column</h2>
      <p class="lede">For people who already know what they like. If this is your first time, ask for <a href="${prefix}learn/python/">Python</a>. Everybody’s mum likes Python.</p>
    </div>
    <form class="home-search" action="${prefix}search/" method="get" role="search">
      <label for="home-q">Looking for somebody in particular?</label>
      <span><input id="home-q" type="search" name="q" placeholder="LEFT JOIN, git revert…">
      <button class="btn" type="submit">Search</button></span>
    </form>
  </div>
  <ul class="hearts">${heartsHtml(prefix)}
  </ul>
</section>

<div class="band band-pink">
<section class="section" aria-labelledby="slots-h">
  <h2 id="slots-h">Ready for the next step?</h2>
  <ul class="slots">
    <li><h3><a href="${prefix}quiz/">An awkward first date</a></h3><p>Take a quiz. It asks you ten questions about itself, then explains why you’re wrong. ${words(quizzes.length)} topics do this.</p></li>
    <li><h3><a href="${prefix}daily/">Seeing each other every day</a></h3><p>Review some AI code. Three questions on whether it really works. It says it does. It always says it does.</p></li>
    <li><h3><a href="${prefix}learn/">Moving in together</a></h3><p>Read the lot. ${writtenLessons} written lessons, ${allFilmed ? "each with a video beside it" : "most with a video beside them"}, and an editor to try the code in for ${playgrounds.length} topics. You’ll need a bigger shelf.</p></li>
  </ul>
</section>
</div>

${cast.top ? `<div class="stage">${cast.top}</div>` : ""}

<div class="band band-cherry">
<section class="section checked" aria-labelledby="checked-h">
  <h2 id="checked-h">We’ve checked everyone’s story</h2>
  <p class="lede">The code we teach is run before you see it: Python in CPython, Rust in rustc, SQL in SQLite, and the rest in Node, git, bash, Docker and Chrome. If a lesson says a line prints 4, it printed 4. <a href="${prefix}about/">How we check it</a></p>
</section>
</div>

<div class="band band-pink">
<section class="section club-number" aria-labelledby="club-end-h">
  <div>
    <h2 id="club-end-h">Give us your number</h2>
    <p class="lede">Your email, really. The Dunder Club writes when there’s something new to watch or try, with the same news as <a href="${prefix}blog/">the blog</a>. One click to leave, and we promise not to text at 2 a.m.</p>
    <p class="fine">Not an actual dating site. Please don’t bring flowers.</p>
  </div>
  <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "home-end")}</div>
</section>
</div>
${cast.parade ? `<div class="stage stage-foot">${cast.parade}</div>` : ""}
`;
  // Links to the old home's sections (in trailer descriptions, for one) now
  // belong to Dunder Quest's page.
  const old = `<script>if (/^#(download|trailer)$/.test(location.hash)) location.replace("${prefix}${QUEST_PAGE}" + location.hash);</script>`;
  return page("", body, prefix, {
    description: `What do you want to learn? Free video courses, one-minute lessons, quizzes and live playgrounds on ${nameList}.`,
    path: "", ...SITE_PAGE, fullTitle: "Dunder Quest · Learn Python, JavaScript, SQL, Git, Rust, CSS & more",
    head: ld,
    scripts: `${old}\n<script src="${prefix}static/dates.js" defer></script>\n<script src="${prefix}static/trailer.js" defer></script>\n<script src="${prefix}static/cameo.js" defer></script>\n<script src="${prefix}static/lesson-check.js" defer></script>`, social: true,
  });
}
