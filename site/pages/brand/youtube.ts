// The brand kit's trailers page, and every trailer's YouTube upload form
// (/brand/youtube/, and brand/youtube/uploads.json for scripts/youtube_upload.py).

import { GAMES, RELEASED, type GameKey } from "../../static/social/games.ts";
import { CHANNEL, CURB_TRAILER_ID, FM_TRAILER_ID, GREEDY_TRAILER_ID, JOIN_TRAILER_ID, NOTHING_TRAILER_ID, PRINCE_TRAILER_ID, REPO, SHELL_TRAILER_ID, TRAILER_ID, WHO_TRAILER_ID, esc, len, trailerPlayer } from "../../lib.ts";
import { DQ_THUMB_ALT, TRAILER_CUTS, TRAILER_FACTS, YOUTUBE_DESCRIPTION, YOUTUBE_TAGS, YOUTUBE_TITLE } from "../dunder-quest/page.ts";
import { CHANNEL_ART, CHANNEL_DESCRIPTION, CHANNEL_KEYWORDS, CHANNEL_LINKS, CHANNEL_PLAYLISTS, UPLOAD_SETTINGS, brandPage, copyBlock } from "./kit.ts";
import { PV_THUMB_ALT, PV_TRAILER_FACTS, PV_YOUTUBE_DESCRIPTION, PV_YOUTUBE_TAGS, PV_YOUTUBE_TITLE } from "../prince/page.ts";
import { FM_THUMB_ALT, FM_TRAILER_FACTS, FM_YOUTUBE_DESCRIPTION, FM_YOUTUBE_TAGS, FM_YOUTUBE_TITLE } from "../flatmates/page.ts";
import { CURB_THUMB_ALT, CURB_YOUTUBE_DESCRIPTION, CURB_YOUTUBE_TAGS, CURB_YOUTUBE_TITLE } from "../curb/page.ts";
import { JJ_THUMB_ALT, JJ_TRAILER_FACTS, JJ_YOUTUBE_DESCRIPTION, JJ_YOUTUBE_TAGS, JJ_YOUTUBE_TITLE } from "../lieutenant/page.ts";
import { GR_THUMB_ALT, GR_TRAILER_FACTS, GR_YOUTUBE_DESCRIPTION, GR_YOUTUBE_TAGS, GR_YOUTUBE_TITLE } from "../greedy/page.ts";
import { YS_THUMB_ALT, YS_TRAILER_FACTS, YS_YOUTUBE_DESCRIPTION, YS_YOUTUBE_TAGS, YS_YOUTUBE_TITLE } from "../shell/page.ts";
import { AN_THUMB_ALT, AN_TRAILER_FACTS, AN_YOUTUBE_DESCRIPTION, AN_YOUTUBE_TAGS, AN_YOUTUBE_TITLE } from "../nothing/page.ts";
import { DW_THUMB_ALT, DW_TRAILER_FACTS, DW_YOUTUBE_DESCRIPTION, DW_YOUTUBE_TAGS, DW_YOUTUBE_TITLE } from "../who/page.ts";
import { GD_YOUTUBE_DESCRIPTION, GD_YOUTUBE_TAGS, GD_YOUTUBE_TITLE } from "../grid/page.ts";

export function buildBrandTrailers(prefix: string): string {
  const img = `${prefix}static/img/`;
  const facts = TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const fmFacts = FM_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const cuts = TRAILER_CUTS.map(([a, b, c]) => `<tr><td>${a}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("");
  const body = `
<section class="section kit" aria-labelledby="trailer-h">
  <p class="kicker">dunder_quest.__trailer__</p>
  <h2 id="trailer-h">Dunder Quest</h2>
  <p class="lede">Built entirely from the game's repo by a Python script, with no video editor: real gameplay, captured frame by frame, with motion graphics in the game's own fonts and colors.</p>
  <div id="trailer">${trailerPlayer(TRAILER_ID, `${img}trailer.png`, DQ_THUMB_ALT, "Dunder Quest")}</div>
  <dl class="facts">${facts}</dl>
  <div class="table-wrap"><table>
    <thead><tr><th>Cut</th><th>Format</th><th>Where</th></tr></thead>
    <tbody>${cuts}</tbody>
  </table></div>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/dunder-quest/trailer/README.md">games/dunder-quest/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="fm-trailer-h">
  <p class="kicker">flatmates.__trailer__</p>
  <h2 id="fm-trailer-h">Flatmates.js</h2>
  <p class="lede">Played as a flat-share sitcom: the inner voices do the talking, the camera sits in one flatmate's head and stares at the other, and the jokes land in the awkward silences. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(FM_TRAILER_ID, `${img}flatmates/trailer.png`, FM_THUMB_ALT, "Flatmates.js")}
  <dl class="facts">${fmFacts}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/flatmates/trailer/README.md">games/flatmates/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="cy-trailer-h">
  <p class="kicker">curb.__trailer__</p>
  <h2 id="cy-trailer-h">Curb Your Oxidation</h2>
  <p class="lede">Cut like the series it's an homage to: black title cards, a squint, a freeze frame and a tuba, cut fast to the music. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(CURB_TRAILER_ID, `${img}curb/trailer.png`, CURB_THUMB_ALT, "Curb Your Oxidation")}
  <p class="fine">Its working files are in <code>games/curb/trailer/</code>.</p>
</section>

<section class="section kit" aria-labelledby="pv-trailer-h">
  <p class="kicker">prince.__trailer__</p>
  <h2 id="pv-trailer-h">Prince of Versions</h2>
  <p class="lede">A palace run cut fast to an original cue on oud, santur and frame drums: a commit, a death and the sands running back, the Vizier's sabotage commit, branches on the sand trail, and a merge conflict on the music's dead stop. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(PRINCE_TRAILER_ID, `${img}prince/trailer.png`, PV_THUMB_ALT, "Prince of Versions")}
  <dl class="facts">${PV_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/prince/trailer/README.md">games/prince/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="jj-trailer-h">
  <p class="kicker">lieutenant.__trailer__</p>
  <h2 id="jj-trailer-h">Just One More JOIN</h2>
  <p class="lede">Cut to an original cue for a small jazz band: a cold open, the Lieutenant and his dog, a query spelled from chips and read to Records, and then the false exit in one take, with the bubble landing on the music's stop. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(JOIN_TRAILER_ID, `${img}lieutenant/trailer.png`, JJ_THUMB_ALT, "Just One More JOIN")}
  <dl class="facts">${JJ_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/lieutenant/trailer/README.md">games/lieutenant/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="gr-trailer-h">
  <p class="kicker">greedy.__trailer__</p>
  <h2 id="gr-trailer-h">The Good, the Bad and the Greedy</h2>
  <p class="lede">Cut to an original cue for a scrappy western band, with the game's own voices: the band standing in the desert, a town where everybody is a Hobson, a wanted poster written chip by chip, Big Backtrack in the music's dead stop, and greedy against lazy. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(GREEDY_TRAILER_ID, `${img}greedy/trailer.png`, GR_THUMB_ALT, "The Good, the Bad and the Greedy")}
  <dl class="facts">${GR_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/greedy/trailer/README.md">games/greedy/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="ys-trailer-h">
  <p class="kicker">shell.__trailer__</p>
  <h2 id="ys-trailer-h">Yes, Shell!</h2>
  <p class="lede">Cut to an original cue for a scrappy rock band and a kitchen's pots and pans, with the game's own voices: a kitchen that ran on shouting, a line of shell written chip by chip with the pass printing as it goes, the shell's own error word for word, the pipe, the ticket machine in the music's dead stop, and the five-command line that answers the critic. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(SHELL_TRAILER_ID, `${img}shell/trailer.png`, YS_THUMB_ALT, "Yes, Shell!")}
  <dl class="facts">${YS_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/shell/trailer/README.md">games/shell/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="an-trailer-h">
  <p class="kicker">nothing.__trailer__</p>
  <h2 id="an-trailer-h">A Game About Nothing</h2>
  <p class="lede">Cut to an original cue for a slapped bass and a light funk band, with the game's own voices: Stu on stage noticing that the whole internet is people asking for things, a request slip made card by card, the broth counter's one word, and then the music drops to almost nothing for 204 No Content. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(NOTHING_TRAILER_ID, `${img}nothing/trailer.png`, AN_THUMB_ALT, "A Game About Nothing")}
  <dl class="facts">${AN_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/nothing/trailer/README.md">games/nothing/trailer/README.md</a>.</p>
</section>

<section class="section kit" aria-labelledby="dw-trailer-h">
  <p class="kicker">who.__trailer__</p>
  <h2 id="dw-trailer-h">Docker Who</h2>
  <p class="lede">Cut to an original cue for a baritone guitar, analog synths, anvils and chains, with the game's own voices: forty thousand and one containers, "Docker who?" just before the band slams in, a box run in the background and named, the Docker's regeneration in the music's dead stop (what he remembers is in the volume), Docker's own error word for word, a build with its cache, and the Root losing her port. Made the same way, from the repo, with no video editor.</p>
  ${trailerPlayer(WHO_TRAILER_ID, `${img}who/trailer.png`, DW_THUMB_ALT, "Docker Who")}
  <dl class="facts">${DW_TRAILER_FACTS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <p class="fine">How it's made: <a href="${REPO}/blob/main/games/who/trailer/README.md">games/who/trailer/README.md</a>.</p>
</section>

<section class="section kit">
  <p>Uploading them? The titles, descriptions and thumbnails are on <a href="${prefix}brand/youtube/">the YouTube page</a>.</p>
</section>`;
  return brandPage("trailers", body, prefix, `<script src="${prefix}static/trailer.js"></script>`);
}

// Every trailer's upload form. The brand kit's YouTube page shows them, and
// the build writes them to brand/youtube/uploads.json for
// scripts/youtube_upload.py, so a terminal upload uses the same words.
export type Upload = { game: string; name: string; video: string; thumb: string; download: string; title: string;
  description: string; tags: string; playlist: string; master: string };
// Each video's title, description and tags; the rest of its form (the files,
// the playlist, the video ID once it's up) is the game's game.json, `trailer`.
export const UPLOAD_COPY: Record<GameKey, [string, string, string]> = {
  "dunder-quest": [YOUTUBE_TITLE, YOUTUBE_DESCRIPTION, YOUTUBE_TAGS],
  flatmates: [FM_YOUTUBE_TITLE, FM_YOUTUBE_DESCRIPTION, FM_YOUTUBE_TAGS],
  curb: [CURB_YOUTUBE_TITLE, CURB_YOUTUBE_DESCRIPTION, CURB_YOUTUBE_TAGS],
  prince: [PV_YOUTUBE_TITLE, PV_YOUTUBE_DESCRIPTION, PV_YOUTUBE_TAGS],
  lieutenant: [JJ_YOUTUBE_TITLE, JJ_YOUTUBE_DESCRIPTION, JJ_YOUTUBE_TAGS],
  greedy: [GR_YOUTUBE_TITLE, GR_YOUTUBE_DESCRIPTION, GR_YOUTUBE_TAGS],
  shell: [YS_YOUTUBE_TITLE, YS_YOUTUBE_DESCRIPTION, YS_YOUTUBE_TAGS],
  nothing: [AN_YOUTUBE_TITLE, AN_YOUTUBE_DESCRIPTION, AN_YOUTUBE_TAGS],
  who: [DW_YOUTUBE_TITLE, DW_YOUTUBE_DESCRIPTION, DW_YOUTUBE_TAGS],
  grid: [GD_YOUTUBE_TITLE, GD_YOUTUBE_DESCRIPTION, GD_YOUTUBE_TAGS],
};
export const UPLOADS: Upload[] = RELEASED.map((game) => {
  const { youtube: video, thumb, download, playlist, master } = GAMES[game].trailer;
  const [title, description, tags] = UPLOAD_COPY[game];
  return { game, name: GAMES[game].name, video, thumb, download, title, description, tags, playlist, master };
});

/** One video's YouTube upload form, field by field. */
export function uploadKit(name: string, video: string, thumb: string, download: string, title: string, description: string,
  tags: string, playlist: string, master: string): string {
  const status = video
    ? `Live at <a href="https://www.youtube.com/watch?v=${video}">youtube.com/watch?v=${video}</a>.`
    : "Not uploaded yet.";
  return `
  <article class="upload">
    <h3>${esc(name)} trailer</h3>
    <p class="fine">${status} Playlists: Trailers, ${esc(playlist)}. Video file: <code>${esc(master)}</code>.</p>
    <div class="upload-grid">
      <figure class="shot"><a href="${thumb}" download="${download}"><img src="${thumb}" alt="" width="1920" height="1080" loading="lazy"></a>
        <figcaption>Thumbnail: <a href="${thumb}" download="${download}">${download}</a>, 1920×1080</figcaption></figure>
      <div>
        ${copyBlock("Title", title, `${len(title)} / 100`)}
        ${copyBlock("Tags", tags, `${len(tags)} / 500`)}
      </div>
    </div>
    ${copyBlock("Description", description, `${len(description)} / 5000`)}
  </article>`;
}

export function buildBrandYoutube(prefix: string): string {
  const img = `${prefix}static/img/`;
  const art = CHANNEL_ART.map(([file, name, size, where, alt]) =>
    `<li class="yt-${file.slice(0, -4)}"><a href="${img}youtube/${file}" download="dunder_quest_${file}">`
    + `<img src="${img}youtube/${file}" alt="${esc(alt)}" loading="lazy"></a>`
    + `<b>${esc(name)}</b><span>${esc(size)}</span><span>${esc(where)}</span></li>`,
  ).join("");
  const links = CHANNEL_LINKS.map(([title, url], i) =>
    copyBlock(`Link ${i + 1}: title`, title) + copyBlock(`Link ${i + 1}: URL`, url)).join("");
  const playlists = CHANNEL_PLAYLISTS.map(([n, what]) => `<tr><td>${esc(n)}</td><td>${esc(what)}</td></tr>`).join("");
  const settings = UPLOAD_SETTINGS.map(([k, v]) => `<tr><th scope=row>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const kits = UPLOADS.map((u) => uploadKit(u.name, u.video, `${img}${u.thumb}`, u.download, u.title,
    u.description, u.tags, u.playlist, u.master)).join("");
  const body = `
<section class="section kit" aria-labelledby="channel-h">
  <p class="kicker">dunder_quest.__channel__</p>
  <h2 id="channel-h">@dunderquest</h2>
  <p class="lede">One channel for every game: <a href="${CHANNEL}">youtube.com/@dunderquest</a>. Everything YouTube Studio asks for is below, ready to upload or paste.</p>
  <dl class="facts">
    <div><dt>Name</dt><dd>Dunder Quest</dd></div>
    <div><dt>Handle</dt><dd>@dunderquest</dd></div>
    <div><dt>Channel trailer</dt><dd>The Dunder Quest trailer</dd></div>
    <div><dt>Featured video</dt><dd>The newest trailer</dd></div>
  </dl>
</section>

<section class="section kit" aria-labelledby="yt-art-h">
  <p class="kicker">dunder_quest.__channel__.art</p>
  <h2 id="yt-art-h">The channel art</h2>
  <p class="lede">Click one to download it. On the banner, the dashed box is what a phone shows; the cast stands just outside it, so desktops and TVs see them and phones lose nothing they need.</p>
  <ul class="yt-art">${art}</ul>
  <p class="fine">Painted by <code>games/dunder-quest/tools/make_channel.py</code>.</p>
</section>

<section class="section kit" aria-labelledby="yt-about-h">
  <p class="kicker">dunder_quest.__channel__.about</p>
  <h2 id="yt-about-h">The channel's details</h2>
  <p class="lede">In Studio under Customization → Basic info, plus the keywords under Settings → Channel.</p>
  ${copyBlock("Description", CHANNEL_DESCRIPTION, `${len(CHANNEL_DESCRIPTION)} / 1000`)}
  ${copyBlock("Keywords", CHANNEL_KEYWORDS, `${len(CHANNEL_KEYWORDS)} / 500`)}
  <div class="yt-links">${links}</div>
  <h3>Playlists</h3>
  <div class="table-wrap"><table>
    <thead><tr><th>Playlist</th><th>What goes in it</th></tr></thead>
    <tbody>${playlists}</tbody>
  </table></div>
</section>

<section class="section kit" aria-labelledby="yt-videos-h">
  <p class="kicker">dunder_quest.__channel__.videos</p>
  <h2 id="yt-videos-h">The videos</h2>
  <p class="lede">Each trailer's upload form, field by field. Check the chapter times against the uploaded video: YouTube needs the first at 0:00, at least three, and each at least 10 seconds long.</p>
  <div class="table-wrap"><table class="settings">
    <thead><tr><th scope=col>Setting</th><th scope=col>For every video</th></tr></thead>
    <tbody>${settings}</tbody>
  </table></div>
  ${kits}
  <p class="fine">Once a trailer is up, put its video ID in <code>TRAILER_ID</code>, <code>FM_TRAILER_ID</code>, <code>CURB_TRAILER_ID</code>, <code>PRINCE_TRAILER_ID</code>, <code>JOIN_TRAILER_ID</code>, <code>GREEDY_TRAILER_ID</code>, <code>SHELL_TRAILER_ID</code>, <code>NOTHING_TRAILER_ID</code> <code>WHO_TRAILER_ID</code> or <code>GRID_TRAILER_ID</code> in <code>site/build.ts</code>, and the site embeds it.</p>
</section>`;
  return brandPage("youtube", body, prefix);
}
