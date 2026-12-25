// Prince of Versions' page at /prince/, its play page's tags, and its
// trailer's facts and upload copy.

import { GAMES } from "../../static/social/games.ts";
import { join } from "node:path";
import { CHANNEL, Json, PRINCE, PRINCE_TRAILER_ID, REPO, RESUME_JS, SITE_URL, esc, headTags, otherGames, read, resumePanel, tagGamePage, trailerPlayer } from "../../lib.ts";
import { shortsSection } from "../shorts.ts";
import { quizLink } from "../quiz.ts";

export const PV_TRAILER_FACTS = [
  ["Length", "84 seconds, opening cold on the prologue"],
  ["Music", "The prologue's own, read aloud; then an original cue on oud, santur, ney and frame drums, 120 BPM; every cut lands on a beat"],
  ["Loudness", "−14 LUFS, YouTube's target"],
  ["Pixels", "Captured at 1920×1080 so the console's text is sharp; 4K is ×2"],
];
// Its YouTube chapters: `python tools/make_trailer.py` prints them (CHAPTER m:ss ...).
export const PV_CHAPTERS = "0:00 The Princess and the ledger\n0:18 The dagger turns back time\n0:35 The Vizier commits too\n0:50 The merge conflict\n1:06 Five rooms of real Git";
export const PV_YOUTUBE_TITLE = "Prince of Versions – Learn Git With a Dagger That Turns Back Time | Official Trailer";
export const PV_YOUTUBE_DESCRIPTION = `Git is how you undo a mistake. Here, undo is a dagger that turns back time, and it only goes back to a commit.

Prince of Versions is a free pixel-art platformer that teaches Git. The Vizier has the Princess, the hourglass is running, and every torch, gate and bridge in the palace is a file in a real Git repository. Pull a lever and the file changes. Seal the moment with the dagger and that's a commit. Fall on the spikes and the only way on is git reset --hard, back to a moment you sealed; whatever you hadn't committed is gone.

▶ Play free in your browser: ${SITE_URL}prince/play/
▶ The five rooms and what each one teaches: ${SITE_URL}prince/
▶ More games that teach code (Rust, Python, JavaScript): ${SITE_URL}

What's inside
• 5 rooms, from your first commit to your first merge conflict: commit, status, reset --hard, log, revert, ORIG_HEAD, switch -c, merge, and a conflict with the Vizier
• Real commit ids: the game hashes every commit the way Git does
• Every room's solution replayed against the real git on every change, ids, files, conflicts and output
• The palace guard who refuses commits on main is a real pre-commit hook
• No typing: the dagger's commands are buttons, and each shows the exact command and Git's own reply
• Keyboard, gamepad or touch. No signup.

How it was made
Claude Opus 5.5 and Claude Fable 5.2 built the game together: every line of Godot code, a Git model written in GDScript, the sprites painted from Python scripts, its web page, and this trailer, cut from a scripted gameplay capture with no video editor. Image, music and voice models made the backdrops, the soundtrack and the prologue's narration. My part was prompting and playtesting.
Source: ${REPO}/tree/main/games/prince

${PV_CHAPTERS}

An homage to a certain palace-run platformer and its time-rewinding sequel. The names, rooms, art and music are original; it isn't affiliated with or endorsed by anyone who made them.

#git #learngit #github #indiegame #pixelart #godot #codinggame`;
export const PV_YOUTUBE_TAGS = "learn git, git for beginners, git tutorial, version control, git commit, merge conflict, coding game, "
  + "educational game, pixel art, indie game, godot, platformer, prince of versions, dunder quest";
export const PV_THUMB_ALT = GAMES.prince.trailer.thumbAlt;
// Prince of Versions' page at /prince/, the Git game: a palace at night, in
// deep blue and sand gold. The rooms, their lesson cards, the cast and the
// palace guard's hook all come from `prince/data/levels.json`, the data the
// game plays and `prince/tests/verify_git.ts` holds to the real git. The
// screenshots are copied in by `prince/tools/site_art.py`.
export const PV_ALT = GAMES.prince.ogAlt;
export const PV_DESC = "Prince of Versions, a Dunder Quest game that teaches Git: the dagger that turns back the sands is version control, "
  + "and it only takes you back to a commit. Play it free in your browser.";
// Act II, from prince/GAME.md: designed, not built yet.
export const PV_NEXT: [string, string][] = [["git stash", "put a change down, switch timelines, pick it back up"],
  ["git cherry-pick", "take one commit from another timeline without the rest"],
  ["git bisect", "find which commit sprang the trap by halving the history"],
  ["git reflog", "the last resort: everywhere HEAD has been, even after a reset"],
  ["git rebase", "the Vizier rewrites history, and why nobody rewrites a shared branch"]];

/** The same tags for Prince of Versions, the Git game in prince/, which
 * Godot exports to prince/play/index.html. */
export function tagPrincePage(index: string): void {
  const desc = "Play Prince of Versions, the Dunder Quest game that teaches Git, right in your browser.";
  tagGamePage(index, "Play Prince of Versions · Dunder Quest", desc, "prince/play/", "prince.png", PV_ALT, "prince");
}

/** A lesson card's lines: commands in sand, comments dimmed. */
export function pvCode(lines: string[]): string {
  return lines.map((line) => {
    const at = line.indexOf("#");
    if (at < 0) return esc(line);
    return `${esc(line.slice(0, at))}<span class="c">${esc(line.slice(at))}</span>`;
  }).join("\n");
}

export function buildPrince(prefix: string): string {
  const data = JSON.parse(read(join(PRINCE, "data", "levels.json")));
  const img = `${prefix}static/img/prince/`;
  const steps = [
    ["commit.png", "Seal the moment", "The Prince lighting a torch, with git commit -am \"Light the first torch\" and its real output along the top",
      "Every torch, gate and bridge in a room is a file in a real Git repository. Pull a lever and the file changes. "
      + "Draw the dagger and commit, and that moment is yours to come back to."],
    ["dead.png", "Die, and turn back the sands", "The dagger's console over a sepia room: the Prince is dead, and the only command offered is git reset --hard",
      "Fall on the spikes and time stops. The dagger only goes back to a commit, so whatever you hadn't sealed is gone. "
      + "You learn when to commit the way everybody does: by losing something."],
    ["conflict.png", "Settle the conflict", "The console showing a merge conflict in gate, with Git's own markers: HEAD says open, winch says barred",
      "Later rooms need two timelines at once. Branch, pull a lever in each, and merge. When both changed the same "
      + "line, Git stops and asks, in the markers it really writes."],
  ];
  const stepHtml = steps.map(([shot, h, alt, p]) =>
    `<li><img src="${img}${shot}" alt="${esc(alt)}" width="960" height="540" loading="lazy"><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const rooms = data.levels.map((level: Json) => `
    <li class="pv-room">
      <p class="pv-num">Room ${level.id}${level.boss ? " · boss" : ""}</p>
      <h3>${esc(level.title)}</h3>
      <p class="pv-git"><code>${esc(level.git)}</code></p>
      <figure class="pv-card"><figcaption>${esc(level.card.title)}</figcaption><pre><code>${pvCode(level.card.code)}</code></pre></figure>
      <p>${esc(level.card.insight)}</p>
    </li>`).join("");
  const cast = Object.values(data.cast).map((p: Json) => `<li><b>${esc(p.full)}</b> <span>${esc(p.role)}</span></li>`).join("");
  // No trailer yet: the section appears once PRINCE_TRAILER_ID is set.
  const trailer = !PRINCE_TRAILER_ID ? "" : `
<section class="pv-section" id="trailer">
  <h2>The trailer</h2>
  ${trailerPlayer(PRINCE_TRAILER_ID, `${img}trailer.png`, PV_THUMB_ALT, "Prince of Versions")}
  <p class="pv-fine">More on the channel: <a href="${CHANNEL}">youtube.com/@dunderquest</a>.</p>
</section>
`;
  const next = PV_NEXT.map(([cmd, what]) => `<li><code>${esc(cmd)}</code> <span>${esc(what)}</span></li>`).join("");
  const body = `
<section class="pv-hero">
  <div class="pv-hero-copy">
    <p class="pv-kicker">a dunder_quest game · learn Git</p>
    <h1><span>Prince of</span> Versions</h1>
    <p class="pv-lede">The Vizier has the Princess, the hourglass is running, and all you have is a dagger full of sand. It turns back time, but only to a moment you sealed. A seal is a <code>git commit</code>.</p>
    <p class="pv-actions"><a class="pv-btn" href="play/">Play in your browser</a><a class="pv-more" href="#rooms">The five rooms →</a>${quizLink("prince", prefix, "pv-more")}</p>
    ${resumePanel("prince", "pv-btn pv-btn-small")}
    <p class="pv-fine">Free. Works on a phone held sideways, or with a keyboard or gamepad. Act I is playable now.</p>
  </div>
  <img class="pv-shot" src="${img}title.png" alt="${esc(PV_ALT)}" width="960" height="540">
</section>

${trailer}${shortsSection("prince", prefix, "pv-section", "The Prince teaches")}
<section class="pv-section" id="how">
  <h2>How it plays</h2>
  <ol class="pv-steps">${stepHtml}</ol>
</section>

<section class="pv-section" id="rooms">
  <h2>The rooms</h2>
  <p class="pv-intro">Act I is five rooms, from your first commit to your first merge conflict. Every room ends on a card with the commands you just used, as you'd type them.</p>
  <ol class="pv-rooms">${rooms}
  </ol>
</section>

<section class="pv-section pv-real" id="real">
  <h2>It's real Git</h2>
  <p>The dagger does the typing, and it shows every command it runs and Git's own reply. The commit ids on screen are the ones Git computes: the game hashes each commit the way Git does. On every change to the game, a script replays each room's solution, and a set of wrong turns, in a real repository and checks that <code>git</code> gives the same ids, the same files, the same conflicts and the same output.</p>
  <p>The palace guard who refuses commits on <code>main</code> is a real <code>pre-commit</code> hook. This is all of him:</p>
  <figure class="pv-card"><figcaption>.git/hooks/pre-commit</figcaption><pre><code>${esc(data.guard_hook.join("\n"))}</code></pre></figure>
</section>

<section class="pv-section" id="cast">
  <h2>The palace</h2>
  <ul class="pv-cast">${cast}</ul>
  <img class="pv-shot" src="${img}vizier.png" alt="The Vizier on a balcony over armed spikes and a barred door, his own commit on the sand trail in violet" width="960" height="540" loading="lazy">
</section>

<section class="pv-section" id="next">
  <h2>Act II: the Vizier rewrites history</h2>
  <p class="pv-intro">Designed, not built yet. The dagger still has tricks to learn:</p>
  <ul class="pv-next">${next}</ul>
</section>

<section class="pv-section" id="controls">
  <h2>How to play</h2>
  <ul class="pv-keys">
    <li><b>Keyboard</b> <span>Arrows or A/D to run, Space to jump, Q to draw the dagger. Arrows and Enter (or the mouse) pick a command.</span></li>
    <li><b>Phone</b> <span>Hold it sideways. Arrows on the left, JUMP and GIT on the right; the dagger's commands are buttons.</span></li>
    <li><b>Gamepad</b> <span>D-pad or stick to run, A to jump, Y to draw the dagger.</span></li>
  </ul>
  <p class="pv-fine">Prince of Versions is an homage to a certain palace-run platformer and its time-rewinding sequel. The names, rooms, art and music are its own, and it isn't affiliated with or endorsed by anyone who made them.</p>
</section>
`;
  return pvPage(body, prefix);
}

export function pvPage(body: string, prefix: string): string {
  const title = "Prince of Versions · Dunder Quest";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(PV_DESC)}">
${headTags(title, PV_DESC, "prince/", "prince.png", PV_ALT)}
<link rel="icon" href="${prefix}static/img/prince/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Pixelify+Sans:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}static/prince.css">
</head>
<body class="pv">
<a class="skip" href="#main">Skip to content</a>
<header class="pv-bar">
  <a class="pv-brand" href="./">Prince of Versions</a>
  <nav aria-label="Prince of Versions"><a href="#how">How it plays</a><a href="#rooms">The rooms</a><a href="#real">Real Git</a><a href="${prefix}learn/">All topics</a></nav>
  <a class="pv-btn pv-btn-small" href="play/">Play</a>
</header>
<main id="main">
${body}
</main>
<footer class="pv-foot">
  <p>Prince of Versions. One prince, one dagger, and every commit you'll wish you'd made.</p>
  <p><a href="play/">Play in your browser</a> · <a href="${prefix}leaderboards/">Leaderboards</a> · ${otherGames("prince", prefix)} · <a href="${CHANNEL}">YouTube</a> · <a href="${REPO}/tree/main/games/prince">Source on GitHub</a> · <a href="${prefix}blog/">Blog</a> · <a href="${prefix}club/?from=foot-prince">Dunder Club</a> · <a href="${prefix}feedback/?game=prince">Feedback</a></p>
</footer>
${PRINCE_TRAILER_ID ? `<script src="${prefix}static/trailer.js"></script>
` : ""}<script src="${prefix}static/fun/prince.js" defer></script>
${RESUME_JS}
</body>
</html>
`;
}
