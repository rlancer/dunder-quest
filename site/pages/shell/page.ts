// Yes, Shell!'s page at /shell/, its play page's tags, and its trailer's
// facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, Json, REPO, RESUME_JS, SHELL, SHELL_TRAILER_ID, SITE_URL, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const YS_THUMB_ALT = GAMES.shell.trailer.thumbAlt;
export const YS_TRAILER_FACTS = [
  ["Length", "73 seconds"],
  ["Music", "An original cue for a scrappy rock band and a kitchen's pots and pans, 120 BPM; every cut lands on a beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses eleven of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the pass and the line are sharp; 4K is ×2"],
];
export const YS_CHAPTERS = "0:00 The Standard Inn\n0:23 Build the line\n0:40 The pass is a pipe\n0:52 The critic's question";
export const YS_YOUTUBE_TITLE = "Yes, Shell! – Learn the Command Line in a Kitchen Where the Pass Is a Pipe | Official Trailer";
export const YS_YOUTUBE_DESCRIPTION = `The Standard Inn ran on shouting for forty years. Then the chef came home with a roll of green tape and a system: every station does one thing, does it well, and passes it down the line. That's also how the Unix shell works.

Yes, Shell! is a free pixel-art kitchen comedy that teaches the command line. You're Ash Bourne, the new chef. Read the ticket, build one line of shell from chips, and watch the pass print what it prints right now, or the shell's own error, word for word. Then fire. Every station is a command, and the pass is a pipe.

▶ Play free in your browser: ${SITE_URL}shell/play/
▶ The five shifts and what each one teaches: ${SITE_URL}shell/
▶ More games that teach code (Python, JavaScript, Rust, Git, SQL, regex): ${SITE_URL}

What's inside
• 5 shifts and 20 tickets: ls, cat, head, tail and wc; grep and its options; the pipe; sort and uniq; cut, tr, > and a five-command pipeline
• Real shell: every line the game can run is checked against the real bash and GNU tools, down to the words of every error
• It ends on the line people reach for every week to find the most common thing in a file: cut | sort | uniq -c | sort -rn | head
• Never opened a terminal? A narrated prologue says what a command, a file and a pipe are
• Every line is voiced
• No typing: you build each line from chips, and the text on the line is all that runs
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, a shell written in GDScript, the checks that hold it to the real bash, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/shell

${YS_CHAPTERS}

An affectionate spoof of the frantic restaurant-kitchen drama. The names, restaurant, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the shows it winks at.

#bash #commandline #linux #learntocode #indiegame #pixelart #godot #codinggame`;
export const YS_YOUTUBE_TAGS = "learn bash, command line, linux command line, terminal for beginners, shell tutorial, unix pipe, grep, "
  + "sort uniq, bash for beginners, coding game, educational game, pixel art, indie game, godot, kitchen game, yes shell, "
  + "dunder quest";
// Yes, Shell!'s page at /shell/, the shell game: the Standard Inn's kitchen
// at night, in stainless steel, ticket paper, heat-lamp amber and a
// terminal's black, with the game's own tall capitals (Bebas Neue) for
// headings. The shifts, the lesson cards, the example ticket and what every
// line prints all come from `shell/data/shifts.json`, the data the game
// plays and `shell/tests/verify_shell.ts` holds to the real bash: nothing on
// this page is run here, so every line of output on it is one bash printed.
export const YS_NAME = "Yes, Shell!";
export const YS_ALT = GAMES.shell.ogAlt;
export const YS_DESC = "Yes, Shell!, a Dunder Quest game that teaches the Unix command line: in the kitchen of the Standard Inn every "
  + "station is a command, the pass is a pipe, and the kitchen does exactly what you say. Play it free in your browser.";
// Each shift's screenshot, by shift id.
export const YS_SHOTS: Record<number, [string, string]> = {
  1: ["family.png", "The first shift's pass: orders.txt on the rail, the line head -n 3 orders.txt on a terminal, and the first three orders printed between them"],
  2: ["rail.png", "The second shift: a line that printed every order when the ticket only wanted the ones that aren't melts, and Shell saying which line was too much"],
  3: ["pass.png", "The third shift: grep melt orders.txt, piped into grep -v turkey, piped into wc -l, printing 2"],
  4: ["mise.png", "The fourth shift: sort sold.txt piped into uniq -c, every line of the ticket ticked, and the order-up banner"],
  5: ["critic.png", "The last ticket: five commands joined by pipes, cut, sort, uniq -c, sort -rn and head -n 1, printing 5 fries"],
};
// The cast, in the order the page shows them, with their portraits.
export const YS_CAST: [string, string, string][] = [
  ["chef", "Ash Bourne", "You. Home from the finest kitchen in the country with a roll of green tape, a marker and a system. Says very little, and most of it is “Yes, Shell.”"],
  ["shell", "Shell", "Michelle Tee, who runs the pass, and has been typing the orders up behind Uncle Awk's back. She teaches every command. She never guesses, and neither does the kitchen."],
  ["awk", "Uncle Awk", "Front of house for thirty years. Ran the window with a pencil and his voice, and would like it noted that it worked."],
  ["dev", "Dev Null", "The dish pit. Whatever you hand him, you never see again. Keeps everything in order, and nobody notices until he doesn't."],
  ["root", "Regina Root", "The critic from the Lakeside Ledger, with a table for one on Friday. What Root asks for, Root gets."],
];

/** The same tags for Yes, Shell!, the shell game in shell/, which Godot
 * exports to shell/play/index.html. */
export function tagShellPage(index: string): void {
  const desc = "Play Yes, Shell!, the Dunder Quest game that teaches the Unix command line, right in your browser.";
  tagGamePage(index, `Play ${YS_NAME} · Dunder Quest`, desc, "shell/play/", "shell.png", YS_ALT, "shell");
}

/** A line of shell with each word marked for what it is: a command, an option, a file, a pipe. */
export function ysLine(line: string): string {
  const commands = ["ls", "cat", "head", "tail", "wc", "grep", "sort", "uniq", "cut", "tr"];
  return line.split(" ").map((w) => {
    const e = esc(w);
    if (w === "|" || w === ">" || w === "<") return `<span class="p">${e}</span>`;
    if (commands.includes(w)) return `<span class="c">${e}</span>`;
    if (/^-./.test(w)) return `<span class="o">${e}</span>`;
    if (w.includes(".")) return `<span class="f">${e}</span>`;
    return e;
  }).join(" ");
}

export function buildShell(prefix: string): string {
  const data = JSON.parse(read(join(SHELL, "data", "shifts.json")));
  const img = `${prefix}static/img/shell/`;
  const tickets: Json[] = data.shifts.flatMap((s: Json) => s.tickets);
  // The example ticket: two beef, on the fly.
  const ex: Json = tickets.find((t) => t.id === "3b") ?? tickets[0];
  const exLine = ex.solution.join(" ");
  const exFile: string = ex.files[0];
  const exShift = data.shifts.find((s: Json) => s.tickets.includes(ex));
  const pre = (lines: string[]) => lines.map((l) => esc(l)).join("\n");
  const chips = ex.chips.map((c: string) =>
    `<span class="ys-chip${ex.solution.includes(c) ? " ys-chip-on" : ""}">${ysLine(c)}</span>`).join("");

  const steps = [
    ["Read the ticket", "Every ticket says exactly what has to reach the pass: these lines, in this order. The kitchen's files are on the rail beside it."],
    ["Build the line", "Put chips on the command line: a command, an option, a file, a pipe. No typing, and nothing runs but the text on the line."],
    ["Watch the pass", "The line runs as you build it. The pass shows what it prints, or the shell's own error, word for word, when it won't run."],
    ["Fire!", "Send it. If the pass matches the ticket, order up. Fewer fires is better, and a line with the fewest chips it can be done in earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="ys-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const shifts = data.shifts.map((j: Json) => {
    const ids: string[] = [];
    for (const t of j.tickets) if (t.card && !ids.includes(t.card)) ids.push(t.card);
    const cards = ids.map((id) => {
      const card = data.cards[id];
      const toks = (card.chips ?? []).map(([t, what]: [string, string]) =>
        `<li><code>${ysLine(t)}</code> <span>${esc(what)}</span></li>`).join("");
      const note = card.demo.into ? `<span class="ys-note">(nothing printed: it's in ${esc(card.demo.into)})</span>\n` : "";
      const demo = `<div class="ys-demo"><pre><span class="d">$</span> <code>${ysLine(card.demo.line)}</code>\n${note}${pre(card.demo.out)}</pre></div>`;
      return `<figure class="ys-card"><figcaption>${esc(card.title)}</figcaption><ul class="ys-toks">${toks}</ul>${demo}<p>${esc(card.text)}</p></figure>`;
    }).join("");
    const [shot, alt] = YS_SHOTS[j.id] ?? ["title.png", YS_ALT];
    return `
    <li class="ys-shift">
      <img class="ys-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="ys-shift-copy">
        <p class="ys-num">Shift ${j.id} · ${j.tickets.length} tickets</p>
        <h3>${esc(j.title)}</h3>
        <p class="ys-lesson">${esc(j.lesson)}</p>
        <div class="ys-cards">${cards}</div>
      </div>
    </li>`;
  }).join("");

  const cast = YS_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");
  const last: Json = tickets[tickets.length - 1];

  // No trailer yet: the section appears once SHELL_TRAILER_ID is set.
  const trailer = !SHELL_TRAILER_ID ? "" : `
<section class="ys-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(SHELL_TRAILER_ID, `${img}trailer.png`, YS_THUMB_ALT, YS_NAME)}
  <p class="ys-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="ys-hero">
  <div class="ys-hero-copy">
    <p class="ys-kicker">a dunder_quest game · learn the command line</p>
    <h1><span>The Standard Inn presents</span> Yes, Shell!</h1>
    <p class="ys-lede">The Standard Inn ran on shouting for forty years. Then the chef came home with a roll of green tape and a system: every station does one thing, does it well, and passes it down the line. That is also, word for word, how the Unix shell works.</p>
    <p class="ys-actions"><a class="ys-btn" href="play/">Play in your browser</a><a class="ys-more" href="#shifts">The five shifts →</a>${quizLink("shell", prefix, "ys-more")}</p>
    ${resumePanel("shell", "ys-btn ys-btn-small")}
    <p class="ys-fine">Free. No typing: you build every line from chips, and it runs exactly as written.</p>
  </div>
  <img class="ys-shot" src="${img}title.png" alt="${esc(YS_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("shell", prefix, "ys-section", "Chef Bourne and Shell teach")}
<section class="ys-section" id="how">
  <h2>How it plays</h2>
  <p>You're the new chef, Ash Bourne. Each shift is a handful of tickets, and each ticket is answered with one line of <b>shell</b>: the commands people type into a terminal to list, search, sort, count and slice text. Every station in the kitchen is a command. The pass, where one cook's plate becomes the next cook's job, is the pipe.</p>
  <div class="ys-ticket">
    <div class="ys-rail"><h3>${esc(exFile)}</h3><pre>${pre(data.files[exFile])}</pre></div>
    <div class="ys-pass"><h3>The pass</h3><pre>${pre(ex.want)}</pre></div>
    <div class="ys-want"><h3>The ticket</h3><pre>${pre(ex.want)}</pre></div>
    <div class="ys-prompt"><code><span class="d">$</span> ${ysLine(exLine)}</code></div>
    <p class="ys-chips" aria-label="The chips to build it from">${chips}</p>
  </div>
  <p class="ys-caption">A ticket from shift ${exShift.id}, ${esc(exShift.title)}: “${esc(ex.brief.text)}” The file is on the left, what the line prints is in the middle, and it matches the ticket.</p>
  <ol class="ys-steps">${stepHtml}</ol>
</section>

<section class="ys-section" id="story">
  <h2>Never opened a terminal? It starts there</h2>
  <p>A first game opens on a prologue that sets up the kitchen and says what the shell is: a place to type commands, each a small program that does one job, with a way to hand one's output to the next. Every new command arrives on a card, with what it means and a line run in a terminal, and every line of dialogue is voiced.</p>
  <div class="ys-pair">
    <img class="ys-shot" src="${img}intro.png" alt="The prologue: Shell at the pass, a file called orders.txt, and under it a terminal where grep beef orders.txt piped into wc -l prints 2" width="960" height="540" loading="lazy">
    <img class="ys-shot" src="${img}card.png" alt="A lesson card from the game: the pipe, what it means, and cat specials.txt piped into wc -l printing 3" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="ys-section" id="shifts">
  <h2>The shifts</h2>
  <p class="ys-intro">Five shifts, from one word that lists the files to five commands in a row. These are the cards the game teaches from, and what's printed under each line is what bash prints.</p>
  <ol class="ys-shifts">${shifts}
  </ol>
</section>

<section class="ys-section ys-real" id="real">
  <h2>It's the real shell</h2>
  <p>The chips only write text. What runs it in the game is a small shell written for it, and on every change to the game a script runs every line of up to three chips that any ticket's chips can spell, a couple of thousand longer ones, the solutions to all ${tickets.length} tickets, every card's example and a set of harder cases, more than seven thousand lines in all, through the real <code>bash</code> and the GNU tools as well. It fails if the two disagree on a single character of output, on a file written, or on the words of an error: when the game shows you <code>grep: beef: No such file or directory</code>, that is what your own terminal would say.</p>
  <p>The last ticket is the line people who work in terminals reach for every week, to find the most common thing in a file: <code>${ysLine(last.solution.join(" "))}</code>. By then you can read every word of it.</p>
</section>

<section class="ys-section" id="cast">
  <h2>The Standard Inn</h2>
  <ul class="ys-cast">${cast}</ul>
</section>

<section class="ys-section" id="small">
  <p class="ys-fine">Yes, Shell! is an affectionate spoof of the frantic restaurant-kitchen drama. The names, the restaurant, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the shows it winks at.</p>
</section>
`;
  return ysPage(body, prefix);
}

export function ysPage(body: string, prefix: string): string {
  const title = `${YS_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(YS_DESC)}">
${headTags(title, YS_DESC, "shell/", "shell.png", YS_ALT)}
<link rel="icon" href="${prefix}static/img/shell/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/shell.css">
</head>
<body class="ys">
<a class="skip" href="#main">Skip to content</a>
<header class="ys-bar">
  <a class="ys-brand" href="./">Yes, Shell!</a>
  <nav aria-label="${YS_NAME}"><a href="#how">How it plays</a><a href="#shifts">The shifts</a><a href="#real">Real shell</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="ys-btn ys-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="ys-foot">
  <p>Yes, Shell! One chef, one pass, and a kitchen that does exactly what you say.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("shell", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/shell">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-shell">Dunder Club</a> · <a href="${prefix}feedback/?game=shell">Feedback</a></p>
</footer>
${SHELL_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/shell.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
