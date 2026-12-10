// The YouTube Shorts: /shorts/, and the strip of a game's Shorts on its page.

import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gamePage } from "../static/social/bar.ts";
import { GAMES, type GameKey } from "../static/social/games.ts";
import { longDate } from "../../deploy/src/post.ts";
import { CHANNEL, Json, ROOT, SITE_PAGE, SITE_URL, esc, page, read } from "../lib.ts";
import { type TopicKey, isTopic } from "../../content/topics.ts";

/** A YouTube Short, from its content/shorts/<topic>/<name>/short.json (content/shorts/README.md). `game` is whose cast acts it. */
export type Short = {
  name: string; topic: TopicKey; game: GameKey; title: string; lesson: string; video: string; published: string; background: string;
  code: { label: string; code: string[] }[]; script: { who: string; text: string }[];
};

export const SHORTS_DESC = "One-minute programming lessons from the Dunder Quest games: the trap first, then the fix, shown working, with the code and every word that's said.";

/** Where the Shorts are: content/shorts/<topic>/<name>/, a folder per topic (content/topics.json). */
export const SHORTS = join(ROOT, "content", "shorts");

/** Every Short's folder, by name (each topic's Shorts are in a folder of its own, named for the topic's key). */
export function shortFolders(): { topic: string; name: string }[] {
  const all: { topic: string; name: string }[] = [];
  for (const topic of readdirSync(SHORTS)) {
    if (!statSync(join(SHORTS, topic)).isDirectory()) continue;
    for (const name of readdirSync(join(SHORTS, topic))) all.push({ topic, name });
  }
  return all.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Every Short that's public on YouTube, newest first: one with a video ID and the date it went public (`youtube.published`, which `--publish` writes). */
export function loadShorts(): Short[] {
  const shorts: Short[] = [];
  for (const { topic, name } of shortFolders()) {
    const file = join(SHORTS, topic, name, "short.json");
    if (!existsSync(file)) continue;
    const data = JSON.parse(read(file));
    const where = `content/shorts/${topic}/${name}/short.json`;
    if (!isTopic(topic)) throw new Error(`${where}: ${topic} isn't a topic in content/topics.json`);
    const yt = data.youtube ?? {};
    if (!yt.video || !yt.published) continue;
    if (!(data.game in GAMES)) throw new Error(`${where}: "game" ${data.game} isn't in games.ts`);
    if (!/^\d{4}-\d\d-\d\d$/.test(yt.published)) throw new Error(`${where}: "published" should be a date, YYYY-MM-DD`);
    if (!data.lesson?.length) throw new Error(`${where}: a public Short needs a "lesson", the code it teaches, for /shorts/`);
    // A CSS Short's lesson may show only declarations its beats put on screen, where the renderer checked them in Chrome.
    if (data.room) {
      const shown = new Map<string, Set<string>>();
      const put = (sel: string, css: string) => { if (!shown.has(sel)) shown.set(sel, new Set()); shown.get(sel)!.add(css); };
      for (const css of data.room.css ?? []) put(`.${data.room.name}`, css);
      for (const css of data.item?.css ?? []) put(`.${data.item.name}`, css);
      for (const beat of data.beats) for (const act of beat.do ?? []) {
        const sel = act.add ?? act.swap;
        if (sel) put(sel, act.to ?? act.css);
      }
      for (const block of data.lesson) {
        let sel = "";
        for (const line of block.code as string[]) {
          const open = line.match(/^(\S+) \{$/);
          if (open) { sel = open[1]; continue; }
          const decl = line.trim().replace(/;$/, "");
          if (decl && decl !== "}" && !shown.get(sel)?.has(decl)) throw new Error(`${where}: the lesson's "${sel} { ${decl} }" never goes on in the Short`);
        }
      }
    }
    shorts.push({
      name, topic, game: data.game, video: yt.video, published: yt.published, background: data.background,
      title: yt.title.replace(/\s*#\w+/g, "").trim(),
      lesson: yt.description.split("\n\n")[0],
      code: data.lesson,
      script: data.beats.map((b: Json) => ({ who: data.cast[b.who].name, text: b.text })),
    });
  }
  return shorts.sort((a, b) => b.published.localeCompare(a.published) || a.name.localeCompare(b.name));
}
export let shortsRead: Short[] | undefined;
export const allShorts = (): Short[] => (shortsRead ??= loadShorts());

/** Links to a game's Shorts on /shorts/, for its own page ("" if it has none yet): "<a>How to center a div</a>, <a>...</a>". */
export function gameShortLinks(key: GameKey, prefix: string): string {
  return allShorts().filter((s) => s.game === key)
    .map((s) => `<a href="${prefix}shorts/#${s.name}">${esc(s.title)}</a>`).join(", ");
}

/** A game page's "One-minute lessons" section, linking its Shorts on /shorts/ ("" until it has one). `cls` is the
 * page's section class, and `who` says who teaches ("Hugh and Big Al teach"): "section" draws the shared kicker-and-heading style, any other ("pv-section"...) a bare h2. */
export function shortsSection(key: GameKey, prefix: string, cls: string, who: string): string {
  const links = gameShortLinks(key, prefix);
  if (!links) return "";
  const text = `<p>${esc(who)} in YouTube Shorts too: one thing people search for, the trap first and then the fix, in under a minute. ${links}. Each is on <a href="${prefix}shorts/">our page of Shorts</a> with the code it teaches and every word that's said.</p>`;
  const head = cls === "section"
    ? `<p class="kicker">Shorts</p>\n  <h2 id="shorts-h">One-minute lessons</h2>`
    : `<h2>One-minute lessons</h2>`;
  return `
<section class="${cls}" id="shorts"${cls === "section" ? ' aria-labelledby="shorts-h"' : ""}>
  ${head}
  ${text}
</section>
`;
}

/** /shorts/: every public Short as a mini lesson, so the lessons can be found from search and the site, not only on YouTube. */
export function buildShorts(shorts: Short[], prefix: string): string {
  const items = shorts.map((s) => {
    const game = GAMES[s.game];
    const code = s.code.map((block) =>
      `<figure class="code"><figcaption>${esc(block.label)}</figcaption><pre><code>${esc(block.code.join("\n"))}</code></pre></figure>`).join("");
    const script = s.script.map((line) => `<li><b>${esc(line.who)}</b> ${esc(line.text)}</li>`).join("");
    return `
    <li class="short" id="${s.name}" style="--accent:${game.accent}">
      <a class="trailer short-player" href="https://www.youtube.com/shorts/${s.video}" data-yt="${s.video}">
        <img src="${prefix}static/img/shorts/${s.name}.png" alt="" loading="lazy"><span class="short-hook" aria-hidden="true">${esc(s.title)}</span>
        <span class="trailer-play" aria-hidden="true"></span><span class="sr">Play the Short: ${esc(s.title)}</span></a>
      <div class="short-copy">
        <p class="post-kick"><a class="post-kind short-game" href="${gamePage(s.game, prefix)}">${esc(game.name)}</a><time datetime="${s.published}">${longDate(s.published)}</time></p>
        <h2><a href="#${s.name}">${esc(s.title)}</a></h2>
        <p class="short-lesson">${esc(s.lesson)}</p>
        ${code}
        <h3>What's said</h3>
        <ol class="short-script">${script}</ol>
        <div class="cta"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${gamePage(s.game, prefix)}">${esc(GAMES[s.game].home.more)}</a></div>
      </div>
    </li>`;
  }).join("");
  // What search engines read: each Short as a video, with its words.
  const videos = shorts.map((s) => ({
    "@type": "VideoObject", name: s.title, description: s.lesson, uploadDate: s.published,
    thumbnailUrl: `https://i.ytimg.com/vi/${s.video}/hqdefault.jpg`,
    contentUrl: `https://www.youtube.com/shorts/${s.video}`, embedUrl: `https://www.youtube-nocookie.com/embed/${s.video}`,
    url: `${SITE_URL}shorts/#${s.name}`, transcript: s.script.map((l) => `${l.who}: ${l.text}`).join("\n"),
  }));
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": videos }).replace(/</g, "\\u003c")}</script>`;
  const body = `
<section class="section page-head shorts">
  <p class="kicker">Shorts</p>
  <h1>One-minute programming lessons</h1>
  <p class="lede">Each Short is one thing people search for, acted by the characters of one of our games: the trap first, then the fix, shown working. Under each one is the code it teaches and every word that's said. More are on <a href="${CHANNEL}/shorts">the YouTube channel</a>.</p>
  <ul class="shorts-list">${items}
  </ul>
</section>`;
  return page("Shorts", body, prefix, {
    description: SHORTS_DESC, path: "shorts/", ...SITE_PAGE, head: ld,
    fullTitle: "Shorts: one-minute programming lessons · Dunder Quest",
    scripts: `<script src="${prefix}static/trailer.js"></script>`,
  });
}
