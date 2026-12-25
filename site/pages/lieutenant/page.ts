// Just One More JOIN's page at /lieutenant/, its play page's tags, and its
// trailer's facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, JOIN_TRAILER_ID, Json, LIEUTENANT, REPO, RESUME_JS, SITE_URL, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

// Just One More JOIN's trailer (games/lieutenant/trailer/). Its chapters are
// the ones `python tools/make_trailer.py` prints (CHAPTER m:ss ...).
export const JJ_THUMB_ALT = GAMES.lieutenant.trailer.thumbAlt;
export const JJ_TRAILER_FACTS = [
  ["Length", "60 seconds"],
  ["Music", "An original cue for walking bass, brushes, vibraphone and a wry bassoon, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the notebook and the printouts are sharp; 4K is ×2"],
];
export const JJ_CHAPTERS = "0:00 Every case opens on the murder\n0:14 Ask Records, in SQL\n0:27 One more question\n0:39 Real SQL, real errors";
export const JJ_YOUTUBE_TITLE = "Just One More JOIN – Learn SQL as a Rumpled Homicide Detective | Official Trailer";
export const JJ_YOUTUBE_DESCRIPTION = `Every case shows you the murder first. So the puzzle is never who did it. It's the query that proves it.

Just One More JOIN is a free pixel-art detective game that teaches SQL. Lieutenant Colonna, Homicide, looks like he slept in his raincoat and usually knows who did it inside five minutes. Knowing isn't proof. The city writes everything down, Doris in Records has typed it all into the department's new machine, and the machine only takes questions in SQL. Walk him round the room, find the records, and spell the one question that gives the alibi away.

▶ Play free in your browser: ${SITE_URL}lieutenant/play/
▶ The five cases and what each one teaches: ${SITE_URL}lieutenant/
▶ More games that teach code (Rust, Git, Python, JavaScript): ${SITE_URL}

What's inside
• 5 cases, from your first SELECT to the one row that isn't there: SELECT, WHERE, LIKE, AND and OR, ORDER BY, LIMIT, JOIN, COUNT, GROUP BY, HAVING, LEFT JOIN and IS NULL
• Real SQL: the game answers the way SQLite does, with the same rows and the same errors, word for word
• About fifteen thousand queries, every one the notebook can spell, checked against the real SQLite on every change
• Never seen SQL? A short prologue says what a database, a table and a query are
• No typing: you build each query from chips, and the SQL you can read is all that runs
• Keyboard, gamepad or touch. No signup.

How it was made
Claude built the game: every line of Godot code, a SQL engine written in GDScript, the cast and the rooms painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. A music model made the trailer's cue. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/lieutenant

${JJ_CHAPTERS}

An homage to a certain rumpled television detective and the mysteries that showed you the murder first. The names, cases, art and music are original; it isn't affiliated with or endorsed by anyone who made them.

#sql #learnsql #database #indiegame #pixelart #godot #codinggame`;
export const JJ_YOUTUBE_TAGS = "learn sql, sql for beginners, sql tutorial, sql join, left join, group by, sqlite, database, coding game, "
  + "educational game, pixel art, indie game, godot, detective game, just one more join, dunder quest";
// Just One More JOIN's page at /lieutenant/, the SQL game: Los Angeles after
// dark, in the title's cream and ember. The cases, their lesson cards and
// the cast all come from `lieutenant/data/cases.json`, the data the game
// plays and `lieutenant/tests/verify_sql.ts` holds to the real SQLite. The
// screenshots and the social card are made by `lieutenant/tools/site_art.py`.
export const JJ_ALT = GAMES.lieutenant.ogAlt;
export const JJ_DESC = "Just One More JOIN, a Dunder Quest game that teaches SQL: a rumpled homicide lieutenant knows who did it, "
  + "and you write the query that proves it. Play it free in your browser.";
// Act II, from lieutenant/README.md: designed, not built yet.
export const JJ_NEXT: [string, string][] = [["subqueries", "a question inside a question: everyone who paid more than the average"],
  ["WITH", "give a query a name, then ask it something"],
  ["window functions", "the row before this one: who used the key card just ahead of the victim"],
  ["UPDATE and DELETE", "what happens to a ledger when somebody forgets the WHERE"],
  ["transactions", "the transfer that was started and never committed"]];

/** The same tags for Just One More JOIN, the SQL game in lieutenant/, which
 * Godot exports to lieutenant/play/index.html. */
export function tagLieutenantPage(index: string): void {
  const desc = "Play Just One More JOIN, the Dunder Quest game that teaches SQL, right in your browser.";
  tagGamePage(index, "Play Just One More JOIN · Dunder Quest", desc, "lieutenant/play/", "lieutenant.png", JJ_ALT, "lieutenant");
}

/** A lesson card's SQL: keywords and strings picked out. */
export function jjSql(sql: string): string {
  return esc(sql)
    .replace(/&#39;[^&]*&#39;|&#x27;[^&]*&#x27;|'[^']*'/g, (m) => `<span class="s">${m}</span>`)
    .replace(/\b(SELECT|FROM|LEFT JOIN|JOIN|ON|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|AND|OR|IS NULL|LIKE|DESC)\b/g, '<span class="k">$1</span>');
}

export function buildLieutenant(prefix: string): string {
  const data = JSON.parse(read(join(LIEUTENANT, "data", "cases.json")));
  const img = `${prefix}static/img/lieutenant/`;
  const steps = [
    ["cold.png", "Watch them do it", "A letterboxed street at night: Sterling Voss under a lamp, and the caption that he strolls into the gala at 9:50 and hands over his overcoat",
      "Every case opens on the crime. You see who did it and how they covered it, before the Lieutenant has even "
      + "arrived. So the question is never who. It's what record gives them away."],
    ["notebook.png", "Write the query", "The Lieutenant's notebook: a question for Records, the tables found so far, chips for each clause, and the SQL they spell underneath",
      "Walk him round the room. Every record he finds goes into the notebook as a table. Then build the question a "
      + "clause at a time: what to SELECT, FROM which table, JOINed to what, WHERE."],
    ["null.png", "Read what comes back", "A green-bar printout of ten guests and their dishes; beside Augusta Harrow, the dish is NULL",
      "Doris in Records reads back exactly what the database returns: the rows, or its own error. A case moves on "
      + "when your query returns what the question asked for, however you got there."],
  ];
  const stepHtml = steps.map(([shot, h, alt, p]) =>
    `<li><img src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy"><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const cases = data.cases.map((c: Json) => {
    const ids: string[] = [];
    for (const beat of c.beats) if (beat.card && !ids.includes(beat.card)) ids.push(beat.card);
    const cards = ids.map((id) => {
      const card = data.cards[id];
      return `<figure class="jj-card"><figcaption>${esc(card.title)}</figcaption><pre><code>${jjSql(card.sql)}</code></pre><p>${esc(card.text)}</p></figure>`;
    }).join("");
    const who = data.cast[c.killer];
    return `
    <li class="jj-case">
      <p class="jj-num">Case ${c.id} · ${esc(c.place)}</p>
      <h3>${esc(c.title)}</h3>
      <p class="jj-sql"><code>${esc(c.lesson)}</code></p>
      <p class="jj-who">Tonight's suspect: <b>${esc(who.full)}</b>, ${esc(who.role)}. ${c.beats.length} questions for Records.</p>
      <div class="jj-cards">${cards}</div>
    </li>`;
  }).join("");
  const regulars = ["lt", "null", "doris"];
  const cast = Object.entries(data.cast).map(([id, p]: [string, Json]) =>
    `<li><b>${esc(p.full)}</b> <span>${esc(p.role)}${regulars.includes(id) ? "" : " (a suspect)"}</span></li>`).join("");
  // No trailer yet: the section appears once JOIN_TRAILER_ID is set.
  const trailer = !JOIN_TRAILER_ID ? "" : `
<section class="jj-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(JOIN_TRAILER_ID, `${img}trailer.png`, JJ_THUMB_ALT, "Just One More JOIN")}
  <p class="jj-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const next = JJ_NEXT.map(([what, about]) => `<li><code>${esc(what)}</code> <span>${esc(about)}</span></li>`).join("");
  const body = `
<section class="jj-hero">
  <div class="jj-hero-copy">
    <p class="jj-kicker">a dunder_quest game · learn SQL</p>
    <h1><span>Just One More</span> JOIN</h1>
    <p class="jj-lede">He knows who did it inside five minutes. Knowing isn't proof. Proof is one question, asked exactly right, and the department's new machine only takes questions in <code>SQL</code>.</p>
    <p class="jj-actions"><a class="jj-btn" href="play/">Play in your browser</a><a class="jj-more" href="#cases">The five cases →</a>${quizLink("lieutenant", prefix, "jj-more")}</p>
    ${resumePanel("lieutenant", "jj-btn jj-btn-small")}
    <p class="jj-fine">Free. Works on a phone held sideways, or with a keyboard or gamepad. No typing: you build each query from chips.</p>
  </div>
  <img class="jj-shot" src="${img}title.png" alt="${esc(JJ_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("lieutenant", prefix, "jj-section", "Lieutenant Colonna and Doris teach")}
<section class="jj-section" id="how">
  <h2>How it plays</h2>
  <ol class="jj-steps">${stepHtml}</ol>
</section>

<section class="jj-section" id="story">
  <h2>Never seen SQL? It starts there</h2>
  <p>A first game opens on a short prologue that tells the story and says what a database is: a table is a file of records, a row is one record, a column is one fact about it, and a query is a question you ask it. Then it types one, and the rows it matches light up.</p>
  <div class="jj-pair">
    <img class="jj-shot" src="${img}query.png" alt="The prologue: a query typed on a notebook page, SELECT name, arrived FROM guests WHERE arrived > '21:00', beside the guest book as a table with the three matching rows lit" width="960" height="540" loading="lazy">
    <img class="jj-shot" src="${img}door.png" alt="The Lieutenant by the hotel's service elevator, a finger raised, telling Mrs. Harrow he has one more join" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="jj-section" id="cases">
  <h2>The cases</h2>
  <p class="jj-intro">Five cases, from your first <code>SELECT</code> to finding the one row that isn't there. Each new clause arrives on a card from the Lieutenant's notebook, with a query and what it returns. These are the cards.</p>
  <ol class="jj-cases">${cases}
  </ol>
</section>

<section class="jj-section jj-real" id="real">
  <h2>It's real SQL</h2>
  <p>The chips only spell text. What runs is the SQL you can read on the page, through a SQL engine written for the game, and it answers the way SQLite does: the same rows, the same column names, and the same errors, word for word. On every change to the game, a script takes every query that every page of the notebook can spell, about fifteen thousand of them, runs each one through the real SQLite, and fails if the game disagrees on a single row or message.</p>
  <p>There is one place the game is stricter than SQLite, on purpose. Ask for a column beside a <code>COUNT(*)</code> without grouping by it, and SQLite will answer with a value from whichever row it likes. PostgreSQL and most other databases refuse, and so does Doris, in PostgreSQL's words. The same script checks that SQLite really would have let it through.</p>
  <figure><img class="jj-shot" src="${img}error.png" alt="A printout: WHERE COUNT(*) > 2 refused with SQLite's error, misuse of aggregate: COUNT(), and the Lieutenant's note that a test on a count goes in HAVING" width="960" height="540" loading="lazy"></figure>
  <p class="jj-fine">SQL was first described in 1974, as SEQUEL, by two researchers at IBM. The game is set that year. The department got its copy early.</p>
</section>

<section class="jj-section" id="cast">
  <h2>Homicide, and the people it calls on</h2>
  <ul class="jj-cast">${cast}</ul>
  <img class="jj-shot" src="${img}freeze.png" alt="The end of a case, frozen: the Lieutenant thinking, Mrs. Harrow caught" width="960" height="540" loading="lazy">
</section>

<section class="jj-section" id="next">
  <h2>Act II: the paper trail</h2>
  <p class="jj-intro">Designed, not built yet. More cases, and more of the language:</p>
  <ul class="jj-next">${next}</ul>
</section>

<section class="jj-section" id="controls">
  <h2>How to play</h2>
  <ul class="jj-keys">
    <li><b>Keyboard</b> <span>Arrows or A/D to walk, E to talk or to look at a record. In the notebook, arrows move between chips, Space picks one, Enter calls Records.</span></li>
    <li><b>Phone</b> <span>Hold it sideways. Arrows on the left, TALK on the right; in the notebook, tap the chips.</span></li>
    <li><b>Gamepad</b> <span>D-pad or stick to walk, X to talk, A to pick a chip, Y to call Records.</span></li>
  </ul>
  <p class="jj-fine">Just One More JOIN is an homage to a certain rumpled television detective and the mysteries that showed you the murder first. The names, cases, art and music are its own, and it isn't affiliated with or endorsed by anyone who made them.</p>
</section>
`;
  return jjPage(body, prefix);
}

export function jjPage(body: string, prefix: string): string {
  const title = "Just One More JOIN · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(JJ_DESC)}">
${headTags(title, JJ_DESC, "lieutenant/", "lieutenant.png", JJ_ALT)}
<link rel="icon" href="${prefix}static/img/lieutenant/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Caprasimo&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/lieutenant.css">
</head>
<body class="jj">
<a class="skip" href="#main">Skip to content</a>
<header class="jj-bar">
  <a class="jj-brand" href="./">Just One More JOIN</a>
  <nav aria-label="Just One More JOIN"><a href="#how">How it plays</a><a href="#cases">The cases</a><a href="#real">Real SQL</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="jj-btn jj-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="jj-foot">
  <p>Just One More JOIN. One lieutenant, one basset hound, and a records desk that takes you at your exact word.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("lieutenant", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/lieutenant">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-lieutenant">Dunder Club</a> · <a href="${prefix}feedback/?game=lieutenant">Feedback</a></p>
</footer>
${JOIN_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/lieutenant.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
