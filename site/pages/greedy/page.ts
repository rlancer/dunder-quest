// The Good, the Bad and the Greedy's page at /greedy/, its play page's tags,
// and its trailer's facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, GREEDY, GREEDY_TRAILER_ID, Json, REPO, RESUME_JS, SITE_URL, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const GR_THUMB_ALT = GAMES.greedy.trailer.thumbAlt;
export const GR_TRAILER_FACTS = [
  ["Length", "68 seconds"],
  ["Music", "An original cue for twangy guitar, a whistle, trumpet and jaw harp, 120 BPM; every cut lands on a beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses eleven of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the posters and the line-ups are sharp; 4K is ×2"],
];
export const GR_CHAPTERS = "0:00 The band, and a town called Hobson\n0:15 Dot Starr rides in\n0:26 A wanted poster is a pattern\n0:40 Big Backtrack\n0:50 The greedy and the lazy";
export const GR_YOUTUBE_TITLE = "The Good, the Bad and the Greedy – Learn Regex in a Comic Western | Official Trailer";
export const GR_YOUTUBE_DESCRIPTION = `In Backslash Ridge everybody is named Hobson, and nobody shoots anybody. The law is a wanted poster, and a wanted poster is a pattern.

The Good, the Bad and the Greedy is a free pixel-art comic western that teaches regular expressions. Dot Starr rode in and took the bank: Dot, as in anything at all, and Star, as in as much of it as she pleases. You're the new sheriff, Reg Exley. Read the line-up, write the poster from chips, watch the lines light up, then draw. A poster catches exactly what's written on it. Not who you meant. What you wrote.

▶ Play free in your browser: ${SITE_URL}greedy/play/
▶ The five jobs and what each one teaches: ${SITE_URL}greedy/
▶ More games that teach code (Rust, Git, SQL, Python, JavaScript): ${SITE_URL}

What's inside
• 5 jobs and 19 posters, from a plain word to a pattern that catches the same word twice: literals, the dot, [sets] and \\d, the anchors ^ and $, \\b, the quantifiers + * ? and {3}, greedy and lazy, groups, | and \\1
• Real regex: a real engine (PCRE2) reads every poster, and every pattern in the game is checked against JavaScript's RegExp too
• It ends on Big Backtrack and catastrophic backtracking, the mistake that has taken real websites down
• Never seen a regex? A narrated prologue says what a pattern is
• Every line is voiced
• No typing: you build each poster from chips, and the pattern you can read is all that runs
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the checks that hold it to real regex, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/greedy

${GR_CHAPTERS}

A comic spoof of the spaghetti western and of the comedies that send it up. The names, town, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the films it winks at.

#regex #regularexpressions #learntocode #indiegame #pixelart #godot #codinggame`;
export const GR_YOUTUBE_TAGS = "learn regex, regex tutorial, regular expressions, regex for beginners, regex explained, greedy vs lazy regex, "
  + "catastrophic backtracking, capture groups, coding game, educational game, pixel art, indie game, godot, western game, "
  + "the good the bad and the greedy, dunder quest";
// The Good, the Bad and the Greedy's page at /greedy/, the regex game:
// Backslash Ridge at sundown, in star gold, weathered wood, wanted-poster
// parchment and a deep purple dusk, with the game's own western face (Rye)
// for headings. The jobs, the lesson cards, the example poster and the cast
// all come from `greedy/data/jobs.json`, the data the game plays and
// `greedy/tests/verify_regex.ts` holds to JavaScript's RegExp. Every match
// this page shows is worked out here, by JavaScript's RegExp, at build time.
export const GR_NAME = "The Good, the Bad and the Greedy";
export const GR_ALT = GAMES.greedy.ogAlt;
export const GR_DESC = "The Good, the Bad and the Greedy, a Dunder Quest game that teaches regular expressions: in a town where "
  + "everybody is named Hobson, the law is the wanted poster, and a poster catches exactly what's written on it. Play it free in your browser.";
// Each job's screenshot, by job id.
export const GR_SHOTS: Record<number, [string, string]> = {
  1: ["street.png", "The first job's desk: the Kid's brief, a line-up of seven Hobsons marked catch or free, and the poster H.nk lighting up Hank, Honk, Hunk and Hink"],
  2: ["toll.png", "The second job: the Sheriff and the Kid at a toll gate standing on its own in open desert"],
  3: ["beans.png", "The third job's title card, Beans, over the gang's campfire at night"],
  4: ["saloon.png", "Inside the saloon, where Dot Starr is waiting, the fourth job"],
  5: ["showdown.png", "The last poster of the fifth job: ^D.*Starr$ catching Dot Starr under every name she owns"],
};
// The cast, in the order the page shows them, with their portraits.
export const GR_CAST: [string, string, string][] = [
  ["sheriff", "Sheriff Reg Exley", "You. New in town, calm, tan hat, gold star. Never fires a shot: writes a poster instead."],
  ["kid", "The Lazy Kid", "Your deputy. Used to be the fastest match in the West. These days he matches as little as he can get away with, and stops the first chance he gets."],
  ["dot", "Dot Starr", "The villain. “Dot, as in any one thing at all. Star, as in as many as I please.” She takes everything on the line."],
  ["mayor", "Mayor Hobson", "Runs the town. Keeps the stationery simple."],
  ["gibber", "Gibber Hobson", "An old prospector nobody has understood in thirty years, because he speaks fluent regex. By the end of the week, you will."],
  ["backtrack", "Big Backtrack", "Dot's enormous henchman. Tries every way, then goes back and tries every other way."],
];

/** The same tags for The Good, the Bad and the Greedy, the regex game in
 * greedy/, which Godot exports to greedy/play/index.html. */
export function tagGreedyPage(index: string): void {
  const desc = "Play The Good, the Bad and the Greedy, the Dunder Quest game that teaches regular expressions, right in your browser.";
  tagGamePage(index, `Play ${GR_NAME} · Dunder Quest`, desc, "greedy/play/", "greedy.png", GR_ALT, "greedy");
}

/** A pattern with its parts picked out: escapes, counters, anchors, and the brackets that group. */
export function grPattern(pattern: string): string {
  const parts = pattern.match(/\\.|\{\d+(?:,\d*)?\}|\[[^\]]*\]|[+*?]|[\^$]|[()|]|./g) ?? [];
  return parts.map((t) => {
    const e = esc(t);
    if (/^\\[dwsb1]$/.test(t)) return `<span class="e">${e}</span>`;
    if (/^\\/.test(t)) return `<span class="x">${e}</span>`;
    if (/^[+*?]$|^\{/.test(t)) return `<span class="q">${e}</span>`;
    if (/^[\^$]$/.test(t)) return `<span class="a">${e}</span>`;
    if (/^[()|]$|^\[/.test(t)) return `<span class="g">${e}</span>`;
    return e;
  }).join("");
}

/** A line with what the pattern catches marked: the whole match, or one group's part of it.
 * Returns the line's HTML and whether anything matched. */
export function grMark(pattern: string, line: string, group = 0): [string, boolean] {
  const re = new RegExp(pattern, "gd");
  let out = "";
  let at = 0;
  let hit = false;
  for (const m of line.matchAll(re)) {
    const span = m.indices?.[group];
    if (!span) continue;
    hit = true;
    const [from, to] = span;
    if (to === from) continue;
    out += esc(line.slice(at, from)) + `<mark>${esc(line.slice(from, to))}</mark>`;
    at = to;
  }
  return [out + esc(line.slice(at)), hit];
}

export function buildGreedy(prefix: string): string {
  const data = JSON.parse(read(join(GREEDY, "data", "jobs.json")));
  const img = `${prefix}static/img/greedy/`;
  const posters: Json[] = data.jobs.flatMap((j: Json) => j.posters);
  // The example poster: the stage robber who signs the hotel book a new way every night.
  const ex: Json = posters.find((p) => p.id === "1b") ?? posters[0];
  const exPattern = ex.solution.join("");
  const lineup = ex.lines.map((l: Json) => {
    const [html, hit] = grMark(exPattern, l.text);
    const right = hit === l.want;
    return `<li class="${hit ? "gr-hit" : ""}"><span class="gr-line">${html}</span><span class="gr-tag ${l.want ? "gr-catch" : "gr-free"}">${l.want ? "CATCH" : "FREE"}</span><span class="gr-ok" aria-label="${right ? "right" : "wrong"}">${right ? "✓" : "✗"}</span></li>`;
  }).join("");
  const chips = ex.chips.map((c: string) =>
    `<span class="gr-chip${ex.solution.includes(c) ? " gr-chip-on" : ""}">${grPattern(c)}</span>`).join("");
  const exTitle = data.jobs[0].title;

  const steps = [
    ["Read the lineup", "Every line on the board is somebody in town, tagged CATCH or FREE. Nearly all of them are named Hobson."],
    ["Build the poster", "Pick chips to write the poster's pattern. No typing: letters, a dot, a set, a backslash, one chip at a time."],
    ["Watch it light up", "Every line lights up live with what your pattern matches, as you build it. A real regex engine is doing the reading."],
    ["Draw!", "Put the poster up. Catch every CATCH and not one FREE, and the job moves on. Fewer draws is better, and a poster written in par, the fewest chips it can be done in, earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="gr-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const jobs = data.jobs.map((j: Json) => {
    const ids: string[] = [];
    for (const p of j.posters) {
      if (p.card && !ids.includes(p.card)) ids.push(p.card);
      for (const beat of p.then ?? []) if (beat.card && !ids.includes(beat.card)) ids.push(beat.card);
    }
    const cards = ids.map((id) => {
      const card = data.cards[id];
      const toks = (card.chips ?? []).map(([t, what]: [string, string]) =>
        `<li><code>${grPattern(t)}</code> <span>${esc(what)}</span></li>`).join("");
      let demo = "";
      if (card.demo) {
        const rows = card.demo.lines.map((l: string) => {
          const [html, hit] = grMark(card.demo.pattern, l, card.demo.group ?? 0);
          return `<li class="${hit ? "gr-hit" : ""}">${html}</li>`;
        }).join("");
        demo = `<div class="gr-demo"><p><code>${grPattern(card.demo.pattern)}</code>${card.demo.group ? " <span>group 1 marked</span>" : ""}</p><ul>${rows}</ul></div>`;
      } else if (card.count) {
        demo = `<div class="gr-demo"><p><code>${grPattern(card.chips[0][0])}</code> <span>against</span></p><ul><li>${esc(card.count)}</li></ul></div>`;
      }
      return `<figure class="gr-card"><figcaption>${esc(card.title)}</figcaption><ul class="gr-toks">${toks}</ul>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = GR_SHOTS[j.id] ?? ["title.png", GR_ALT];
    return `
    <li class="gr-job">
      <img class="gr-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="gr-job-copy">
        <p class="gr-num">Job ${j.id} · ${j.posters.length} posters</p>
        <h3>${esc(j.title)}</h3>
        <p class="gr-lesson">${esc(j.lesson)}</p>
        <div class="gr-cards">${cards}</div>
      </div>
    </li>`;
  }).join("");

  const cast = GR_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");
  const testedCount = posters.length;

  // No trailer yet: the section appears once GREEDY_TRAILER_ID is set.
  const trailer = !GREEDY_TRAILER_ID ? "" : `
<section class="gr-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(GREEDY_TRAILER_ID, `${img}trailer.png`, GR_THUMB_ALT, "The Good, the Bad and the Greedy")}
  <p class="gr-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="gr-hero">
  <div class="gr-hero-copy">
    <p class="gr-kicker">a dunder_quest game · learn regex</p>
    <h1><span>The Good, the Bad and the</span> Greedy</h1>
    <p class="gr-lede">In Backslash Ridge everybody is named Hobson, which makes wanted posters hell. Nobody shoots anybody here. The law is the wanted poster, and a poster catches exactly what's written on it. Not who you meant. What you wrote.</p>
    <p class="gr-actions"><a class="gr-btn" href="play/">Play in your browser</a><a class="gr-more" href="#jobs">The five jobs →</a>${quizLink("greedy", prefix, "gr-more")}</p>
    ${resumePanel("greedy", "gr-btn gr-btn-small")}
    <p class="gr-fine">Free. No typing: you build every poster from chips, and a real regex engine reads it.</p>
  </div>
  <img class="gr-shot" src="${img}title.png" alt="${esc(GR_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("greedy", prefix, "gr-section", "Sheriff Exley and the Lazy Kid teach")}
<section class="gr-section" id="how">
  <h2>How it plays</h2>
  <p>You're the new sheriff, Reg Exley. Each job is a handful of wanted posters, and each poster is a pattern: a <b>regular expression</b>, the little language programmers use to find, check and pull apart text.</p>
  <figure class="gr-poster">
    <div class="gr-poster-head"><p class="gr-wanted">Wanted</p><p class="gr-brief">${esc(ex.brief.text)}</p></div>
    <p class="gr-pattern" aria-label="The poster's pattern"><code>${grPattern(exPattern)}</code></p>
    <p class="gr-chips" aria-label="The chips to build it from">${chips}</p>
    <ol class="gr-lineup">${lineup}</ol>
    <figcaption>A poster from job 1, ${esc(exTitle)}. The chips that make it are lit; the marked letters are what <code>${esc(exPattern)}</code> matches on each line.</figcaption>
  </figure>
  <ol class="gr-steps">${stepHtml}</ol>
</section>

<section class="gr-section" id="story">
  <h2>Never seen a regex? It starts there</h2>
  <p>A first game opens on a narrated prologue that sets up the town and says what a pattern is: a description of text, which a regex engine checks against every line and marks wherever it fits. Every line of dialogue in the jobs is voiced, and the music is twangy guitar, whistling and harmonica.</p>
  <div class="gr-pair">
    <img class="gr-shot" src="${img}intro.png" alt="The prologue: the Lazy Kid writes Slim on a poster, and it lights up every Slim in the line-up, Slimy Pete the preacher included" width="960" height="540" loading="lazy">
    <img class="gr-shot" src="${img}card.png" alt="A lesson card from the game: a new piece of regex, what it means, and a pattern lighting up what it matches" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="gr-section" id="jobs">
  <h2>The jobs</h2>
  <p class="gr-intro">Five jobs, from a plain word to a pattern that catches the same word twice. Each new piece of regex arrives on a lesson card, with what it means and a pattern lighting up a few lines. These are the cards, and the marks on them are what JavaScript's RegExp matches.</p>
  <ol class="gr-jobs">${jobs}
  </ol>
</section>

<section class="gr-section gr-real" id="real">
  <h2>It's real regex</h2>
  <p>The chips only write text. What reads your poster is a real regex engine: Godot's <code>RegEx</code>, which is PCRE2, the library behind regular expressions in PHP, R and plenty more. And so that nothing you learn is true of one engine only, on every change to the game a script runs every pattern of up to three chips that any poster's chips can make, hundreds of longer ones, the solutions to all ${testedCount} posters and every lesson card's example through JavaScript's <code>RegExp</code> as well, and fails if the two engines disagree on a single match, a single group, or on which patterns aren't patterns at all.</p>
  <p>The last job ends on a warning, from Big Backtrack: a pattern with one quantifier inside another, like <code>${grPattern("(a+)+$")}</code>, can try a huge number of ways to fit a line before it gives up, about twice as many for every letter you add. It's called catastrophic backtracking, and it has taken real websites down.</p>
</section>

<section class="gr-section" id="cast">
  <h2>Folks in Backslash Ridge</h2>
  <ul class="gr-cast">${cast}</ul>
</section>

<section class="gr-section" id="small">
  <p class="gr-fine">The Good, the Bad and the Greedy is a comic spaghetti-western spoof, with a wink or two at a certain western comedy. The names, town, art and music are its own, and it isn't affiliated with or endorsed by anyone who made the films it winks at.</p>
</section>
`;
  return grPage(body, prefix);
}

export function grPage(body: string, prefix: string): string {
  const title = `${GR_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(GR_DESC)}">
${headTags(title, GR_DESC, "greedy/", "greedy.png", GR_ALT)}
<link rel="icon" href="${prefix}static/img/greedy/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/greedy.css">
</head>
<body class="gr">
<a class="skip" href="#main">Skip to content</a>
<header class="gr-bar">
  <a class="gr-brand" href="./">The Good, the Bad and the Greedy</a>
  <nav aria-label="${GR_NAME}"><a href="#how">How it plays</a><a href="#jobs">The jobs</a><a href="#real">Real regex</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="gr-btn gr-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="gr-foot">
  <p>The Good, the Bad and the Greedy. One sheriff, one lazy deputy, and a town full of Hobsons who all fit the description.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("greedy", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/greedy">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-greedy">Dunder Club</a> · <a href="${prefix}feedback/?game=greedy">Feedback</a></p>
</footer>
${GREEDY_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/greedy.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
