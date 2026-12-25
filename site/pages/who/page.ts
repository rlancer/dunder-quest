// Docker Who's page at /who/, its play page's tags, and its trailer's facts
// and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, Json, REPO, RESUME_JS, SITE_URL, WHO, WHO_TRAILER_ID, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const DW_THUMB_ALT = GAMES.who.trailer.thumbAlt;
export const DW_TRAILER_FACTS = [
  ["Length", "84 seconds"],
  ["Music", "An original cue for a twangy baritone guitar, analog synths, a punchy kit, anvils and chains, 120 BPM; every cut lands on its beat"],
  ["Voices", "The game's own: every line in it is voiced, and the trailer uses sixteen of them"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the console and the dock are sharp; 4K is ×2"],
];
export const DW_CHAPTERS = "0:00 A box that's bigger inside\n0:22 Run it, name it, prune it\n0:35 Volumes: what outlives a box\n0:48 Errors, the build cache and ports";
export const DW_YOUTUBE_TITLE = "Docker Who – Learn Docker and Containers in a Box That's Bigger Inside | Official Trailer";
export const DW_YOUTUBE_DESCRIPTION = `Three in the morning at Tilbury Docks: forty thousand containers on the manifest, and forty thousand and one on the quay. The extra one is blue, it's humming, and it's bigger on the inside.

Docker Who is a free pixel-art adventure that teaches Docker and containers. The Docker, last of the Uptime Lords, needs a hand with his boxes, and Kit Marlow, the night clerk, has been handed the controls. Every scene has a dock (containers, volumes, networks, published ports) and somebody who needs it a certain way. You put the command together from cards, run it, and Docker answers on the console, word for word as the real one does. The dock changes, and stays changed. Rewind puts it back.

▶ Play free in your browser: ${SITE_URL}who/play/
▶ The five episodes and what each one teaches: ${SITE_URL}who/
▶ More games that teach code (Rust, Git, SQL, regex, the shell, HTTP, Python, JavaScript): ${SITE_URL}

What's inside
• 5 episodes and 20 scenes, from a first docker run to two boxes on a network that find each other by name: run, ps, stop, start, rm, logs, exec, -d, --name, -p, -e, volumes, a Dockerfile (FROM, COPY, RUN, CMD) and the build cache, and networks
• The catches, taught as catches: a stopped container still holds its name, a running one won't be removed without -f, a volume in use won't go, a port can only be published by one box, and changing an early line of a Dockerfile rebuilds everything after it
• Real Docker: about 800 commands and 150 builds, every one the cards can make, are played through a real Docker daemon, and the game has to agree with it on the output, the errors and the exit codes
• Never run a container? A narrated prologue says what a container and an image are
• Every line is voiced
• No typing: you build each command from cards, and what's on the line is all that's run
• Keyboard, mouse or touch. No signup.

How it was made
Claude built the game: every line of Godot code, the checks that hold it to real Docker, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. An image model made the backdrops and the cast, a music model made the music and the trailer's cue, and the voices are ElevenLabs text-to-speech. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/who

${DW_CHAPTERS}

A comic spoof of the long-running British science-fiction adventure about a traveller in a box. The names, places, lines, art and music are original; it isn't affiliated with or endorsed by anyone who made the shows it winks at. Docker is a trademark of Docker, Inc.; this game isn't affiliated with or endorsed by Docker, Inc.

#docker #containers #devops #learntocode #indiegame #pixelart #godot #codinggame`;
export const DW_YOUTUBE_TAGS = "learn docker, docker tutorial, docker for beginners, docker explained, containers, docker run, "
  + "docker volumes, dockerfile, docker build cache, docker networks, devops, coding game, educational game, pixel art, "
  + "indie game, godot, docker who, dunder quest";
// Docker Who's page at /who/, the Docker game: a container port at night in
// container blue and hi-vis amber, with the game's own wide capitals
// (Audiowide) for headings. The episodes, the manual's pages and the example
// scene come from `who/data/episodes.json`, the data the game plays, and
// every console on the page from `who/data/page.json`: what the game's own
// Docker (dock/docker.gd) prints, written out by `who/tests/replay.gd`
// (which fails if the file is out of date) and held to a real Docker daemon
// by `who/tests/verify_docker.ts`.
export const DW_NAME = "Docker Who";
export const DW_ALT = GAMES.who.ogAlt;
export const DW_DESC = "Docker Who, a Dunder Quest game that teaches Docker and containers: a blue shipping container that's bigger than it looks, "
  + "and a dock that changes with every command. docker run, ps, stop, rm, logs, exec, ports, volumes, a Dockerfile and networks. Free in your browser.";
// Each episode's screenshot, by episode id.
export const DW_SHOTS: Record<number, [string, string]> = {
  1: ["berth.png", "The first episode on the docks: docker run -d --name lamp beacon on the console, and a box called lamp, Up, on the dock"],
  2: ["lighthouse.png", "The second episode at the lighthouse: a box run again with -p 8080:80, and the dock showing its door"],
  3: ["regenerate.png", "The third episode inside the Crate: a new diary box run on the same volume, with its notes still there"],
  4: ["foundry.png", "The fourth episode at the foundry: a four-line Dockerfile built twice, with RUN forge CACHED on the second build"],
  5: ["fleet.png", "The last episode on the flagship: two boxes on a network called fleet, a volume and a published port"],
};
// The cast, in the order the page shows them, with their portraits.
export const DW_CAST: [string, string, string][] = [
  ["docker", "The Docker", "Last of the Uptime Lords. Travels in a blue shipping container that's bigger than it looks, with a mug of tea in one hand. Explains everything, cheerfully, slightly too late."],
  ["kit", "Kit Marlow", "Night clerk at Tilbury Docks. Counts containers for a living, found one too many, and was handed the controls eleven minutes later. Reads the manifest. Somebody has to."],
  ["pid", "Pid", "A robot dog, and process one: the program that keeps a box going. While Pid is up, the box is Up. Says woof, then something exact."],
  ["pruner", "The Pruners", "Forklift-sized, with shears. They hold that anything left lying about should be removed: stopped boxes, spare volumes, small moons. They take orders from a file."],
  ["root", "The Root", "The other Uptime Lord, who was removed a long time ago and keeps coming back. Has a fleet, and runs everything on it as herself."],
];

/** The same tags for Docker Who, the Docker game in who/, which Godot
 * exports to who/play/index.html. */
export function tagWhoPage(index: string): void {
  const desc = "Play Docker Who, the Dunder Quest game that teaches Docker and containers, right in your browser.";
  tagGamePage(index, `Play ${DW_NAME} · Dunder Quest`, desc, "who/play/", "who.png", DW_ALT, "who");
}

/** A console's lines, [text, kind] each, as the game colours them. */
export function dwConsole(rows: [string, string][]): string {
  const cls: Record<string, string> = { prompt: "dw-p", bad: "dw-bad", cached: "dw-cached", note: "dw-note" };
  return rows.map(([text, kind]) => (cls[kind] ? `<span class="${cls[kind]}">${esc(text)}</span>` : esc(text))).join("\n");
}

/** A card on the table, coloured by what it is. */
export function dwCard(card: string, on: boolean, programs: Set<string>): string {
  const first = card.split(" ")[0];
  const kind = /^(FROM|COPY|RUN|CMD)$/.test(first) ? "l" : card.startsWith("docker ") || card === "curl" ? "v" : card.startsWith("-") ? "f" : programs.has(first) ? "c" : "t";
  return `<span class="dw-chip dw-chip-${kind}${on ? " dw-chip-on" : ""}">${esc(card)}</span>`;
}

export function buildWho(prefix: string): string {
  const data = JSON.parse(read(join(WHO, "data", "episodes.json")));
  const shown = JSON.parse(read(join(WHO, "data", "page.json")));
  const img = `${prefix}static/img/who/`;
  const programs = new Set<string>(["cat", "echo", "printenv", "wget"]);
  for (const image of Object.values(data.images) as Json[]) for (const name of Object.keys(image.programs ?? {})) programs.add(name);
  const scenes: Json[] = data.episodes.flatMap((e: Json) => e.scenes);
  // The example scene: the lamp gets a door.
  const ex: Json = scenes.find((s) => s.id === "2c") ?? scenes[0];
  const exEp = data.episodes.find((e: Json) => e.scenes.includes(ex));
  const after = shown.scenes[ex.id];
  const used = new Set<string>((ex.solution as string[][]).flat());
  const cards = (ex.cards as string[]).map((c) => dwCard(c, used.has(c), programs)).join("");
  const boxes = (after.boxes as [string, string, string][]).map(([name, state, about]) =>
    `<li${state === "running" ? "" : ' class="dw-off"'}><b>${esc(name)}</b><span>${esc(about)}</span></li>`).join("");

  const steps = [
    ["Read what's wanted", "Every scene has somebody who needs the dock a certain way: a box called lamp, Up, with a door on port 8080. It's written on the dock, under the boxes."],
    ["Put cards on the line", "A command, its flags, what it's aimed at, what to run inside. No typing, and the line on the console is exactly what's run."],
    ["Run it", "Docker answers word for word as the real one does: the id of a new container, a table, or the error and its exit code. And the dock changes."],
    ["Or rewind", "Nothing is put back between commands, as in life. Rewind puts the dock back as the scene found it, for free. Fewer commands is better, and a scene done in the fewest earns a star."],
  ];
  const stepHtml = steps.map(([h, p], i) => `<li><span class="dw-step">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const episodes = data.episodes.map((e: Json) => {
    const ids: string[] = [];
    for (const s of e.scenes) if (s.card && !ids.includes(s.card)) ids.push(s.card);
    const pages = ids.map((id) => {
      const card = data.cards[id];
      const file = card.build ? `<pre>${(card.build.file as string[]).map((l) => l.replace(/^(\S+)(.*)$/, (_m, w, rest) => `<b>${esc(w)}</b>${esc(rest)}`)).join("\n")}</pre>` : "";
      const rows = shown.cards[id];
      const demo = rows || file ? `<div class="dw-demo">${file}${rows ? `<pre class="dw-logs">${dwConsole(rows)}</pre>` : ""}</div>` : "";
      const note = card.note ? ` <i>${esc(card.note)}</i>` : "";
      return `<figure class="dw-card"><figcaption>${esc(card.title)}</figcaption>${demo}<p>${esc(card.text)}${note}</p></figure>`;
    }).join("");
    const [shot, alt] = DW_SHOTS[e.id] ?? ["title.png", DW_ALT];
    return `
    <li class="dw-episode">
      <img class="dw-shot" src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy">
      <div class="dw-episode-copy">
        <p class="dw-num">Episode ${e.id} · ${e.scenes.length} scenes</p>
        <h3>${esc(e.title)}</h3>
        <p class="dw-lesson">${esc(e.lesson)}</p>
        <div class="dw-cards">${pages}</div>
      </div>
    </li>`;
  }).join("");

  const cast = DW_CAST.map(([id, name, about]) =>
    `<li><img src="${img}cast_${id}.png" alt="${esc(name)}" width="192" height="192" loading="lazy"><div><b>${esc(name)}</b><p>${esc(about)}</p></div></li>`).join("");

  // The section appears once WHO_TRAILER_ID is set.
  const trailer = !WHO_TRAILER_ID ? "" : `
<section class="dw-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(WHO_TRAILER_ID, `${img}trailer.png`, DW_THUMB_ALT, DW_NAME)}
  <p class="dw-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const body = `
<section class="dw-hero">
  <div class="dw-hero-copy">
    <p class="dw-kicker">a dunder_quest game · learn Docker and containers</p>
    <h1>Docker <span>Who</span></h1>
    <p class="dw-lede">Three in the morning at Tilbury Docks. Forty thousand containers on the manifest, and forty thousand and one on the quay. The extra one is blue, it's humming, and the inside doesn't match the outside. The man who lives in it needs a hand with his boxes.</p>
    <p class="dw-actions"><a class="dw-btn" href="play/">Play in your browser</a><a class="dw-more" href="#episodes">The five episodes →</a>${quizLink("who", prefix, "dw-more")}</p>
    ${resumePanel("who", "dw-btn dw-btn-small")}
    <p class="dw-fine">Free. No typing: every command is made from cards, and what's on the line is exactly what's run.</p>
  </div>
  <img class="dw-shot" src="${img}title.png" alt="${esc(DW_ALT)}" width="960" height="540">
</section>
${trailer}${shortsSection("who", prefix, "dw-section", "The Docker and Kit Marlow teach")}
<section class="dw-section" id="how">
  <h2>How it plays</h2>
  <p>A <b>container</b> is a box with its own little world inside: its own files, its own programs, its own network. An <b>image</b> is the sealed blueprint a box is made from. <b>Docker</b> is the tool that makes them, runs them, wires them together and throws them away, and most software now ships in one. In the game the dock is yours: every command you run changes it, and it stays changed.</p>
  <div class="dw-scene">
    <div class="dw-dock"><h3>The dock</h3><ul>${boxes}</ul><p class="dw-wanted"><b>WANTED</b>${(ex.want as string[]).map(esc).join("<br>")}</p></div>
    <div class="dw-console"><h3>Console</h3><pre>${dwConsole(after.console)}</pre></div>
    <p class="dw-table" aria-label="The cards on the table">${cards}</p>
  </div>
  <p class="dw-caption">A scene from episode ${exEp.id}, ${esc(exEp.title)}: “${esc(ex.brief.text)}” The highlighted cards made the two commands. Try the second one first and Docker says the name lamp is already in use, in its own words, and leaves the dock as it was.</p>
  <ol class="dw-steps">${stepHtml}</ol>
</section>

<section class="dw-section" id="story">
  <h2>Never run a container? It starts there</h2>
  <p>A first game opens on a prologue that says what a container and an image are, with a real <code>docker run</code> on the console as it's told. Every new idea arrives as a page of the Crate's manual, with a command or two run there and then, and every line of dialogue is voiced.</p>
  <div class="dw-pair">
    <img class="dw-shot" src="${img}intro.png" alt="The prologue: the Docker inside the Crate, beside a console where docker run postcard has just printed its one line" width="960" height="540" loading="lazy">
    <img class="dw-shot" src="${img}card.png" alt="A page of the Crate's manual: stop, start and rm, with docker rm refusing to remove a running container" width="960" height="540" loading="lazy">
  </div>
</section>

<section class="dw-section" id="episodes">
  <h2>The episodes</h2>
  <p class="dw-intro">Five stops, from a first <code>docker run</code> to two boxes on a network with a volume and a published port. These are the pages the game teaches from, and every console beside them is what the game's Docker prints.</p>
  <ol class="dw-episodes">${episodes}
  </ol>
</section>

<section class="dw-section dw-real" id="real">
  <h2>It's real Docker</h2>
  <p>The cards only write a command line. What answers it in the game is a model of Docker written for it: images, containers, volumes, networks and published ports. On every change to the game, a script takes every scene's solution, every page of the manual, every line a card away from a solution and a spread of Dockerfiles, about eight hundred commands and a hundred and fifty builds, and runs them through a real Docker daemon. It fails if the two disagree on a line of output, the wording of an error, an exit code, or the containers, volumes and networks left behind.</p>
  <p>Three things are the game's own, and say so on screen. Its console can't stay attached to a program that never ends, so a box like that has to be run with <code>-d</code>. A real flag the game hasn't taught yet is turned down politely. And there's no registry a thousand years from anywhere, so only the images in the hold can be run. The <code>docker ps</code> table shows four of its seven columns, without the clock.</p>
</section>

<section class="dw-section" id="cast">
  <h2>Aboard</h2>
  <ul class="dw-cast">${cast}</ul>
</section>

<section class="dw-section" id="small">
  <p class="dw-fine">Docker Who is an affectionate spoof of the long-running television adventures of a traveller in a box that's bigger inside. The names, the places, the jokes, the art and the music are its own, and it isn't affiliated with or endorsed by anyone who made the shows it winks at. Docker is a trademark of Docker, Inc.; this game is a fan's way of teaching the tool, and isn't affiliated with or endorsed by them either.</p>
</section>
`;
  return dwPage(body, prefix);
}

export function dwPage(body: string, prefix: string): string {
  const title = `${DW_NAME} · Dunder Quest`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(DW_DESC)}">
${headTags(title, DW_DESC, "who/", "who.png", DW_ALT)}
<link rel="icon" href="${prefix}static/img/who/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/who.css">
</head>
<body class="dw">
<a class="skip" href="#main">Skip to content</a>
<header class="dw-bar">
  <a class="dw-brand" href="./">Docker Who</a>
  <nav aria-label="${DW_NAME}"><a href="#how">How it plays</a><a href="#episodes">The episodes</a><a href="#real">Real Docker</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="dw-btn dw-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="dw-foot">
  <p>Docker Who. One blue box, five stops, and a dock that changes with every command.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("who", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/who">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-who">Dunder Club</a> · <a href="${prefix}feedback/?game=who">Feedback</a></p>
</footer>
${WHO_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>` : ""}
<script src="${prefix}static/fun/who.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
