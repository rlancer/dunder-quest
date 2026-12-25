// The videos: /videos/, and the pieces every page shows them with. A video is
// always a picture with a play mark and how long it runs, and it always plays
// where it's pressed: in place (trailerPlayer in lib.ts) or over the page
// (`pop` here), with static/trailer.ts. Without a script each is a plain link to
// YouTube. The one-minute Shorts' cards are in shorts.ts and use the same pieces.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { COURSE_TOPICS, orderedTopics } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
import { type TopicVideo, topicVideos } from "../../content/videos/videos.ts";
import { SITE, SITE_PAGE, SITE_URL, esc, page, trailerPlayer } from "../lib.ts";
import { type Short, allShorts, newestPerTopic, shortCard, shortTopics, sortShortsByLevel } from "./shorts.ts";

/** One video in a queue, as static/trailer.ts reads it: its YouTube ID, title, whether it's upright, and its page on the site. */
export type Queued = { v: string; t: string; s?: 1; p?: string; l?: string };

/** The topics with a video course, in the site's order. */
export const courseTopics = (): TopicKey[] => orderedTopics().filter((key) => COURSE_TOPICS.has(key));

const watchUrl = (v: TopicVideo) => `https://www.youtube.com/watch?v=${v.youtube.video}`;

/** "4:12", from a video's ISO duration. */
export function clock(iso: string): string {
  const [, h, m, s] = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)!.map(Number);
  const mins = (h || 0) * 60 + (m || 0);
  return `${mins}:${String(s || 0).padStart(2, "0")}`;
}
const seconds = (iso: string) => clock(iso).split(":").map(Number).reduce((min, sec) => min * 60 + sec);

/** "5 videos, 19 minutes": how much there is to watch. */
export function runtime(videos: TopicVideo[]): string {
  const mins = Math.round(videos.reduce((n, v) => n + seconds(v.durationIso), 0) / 60);
  return `${videos.length} ${videos.length === 1 ? "video" : "videos"}, ${mins} minutes`;
}

/** The thumbnail a page shows: the 960px WebP beside the 1080p PNG that YouTube and link previews get. */
export function thumb(v: TopicVideo, prefix: string): string {
  const small = v.thumbnail.replace(/\.png$/, ".webp");
  return `${prefix}static/img/${existsSync(join(SITE, "static", "img", small)) ? small : v.thumbnail}`;
}

/** The mark every video's picture carries: a play triangle, and how long it runs. */
export const playMark = (long = ""): string => `<span class="vid-mark" aria-hidden="true">${long && `<i>${long}</i>`}</span>`;

/** What makes a link play its video over the page. `queue` is what "Next" goes on to. */
export function pop(queue: Queued[]): string {
  return `data-yt="${queue[0].v}" data-yt-pop="${esc(JSON.stringify(queue))}"`;
}

/** A course's episodes from `from` on, for "Next". */
export const courseQueue = (videos: TopicVideo[], prefix: string, from = 0): Queued[] =>
  videos.slice(from).map((v) => ({ v: v.youtube.video, t: v.title, p: `${prefix}learn/${v.topic}/#${v.slug}`, l: `Its chapters, and the ${TOPICS[v.topic].word} lessons` }));

/** An episode as a card that plays over the page. */
function episodeCard(videos: TopicVideo[], i: number, prefix: string): string {
  const v = videos[i];
  return `
      <li><a class="vid" href="${watchUrl(v)}" ${pop(courseQueue(videos, prefix, i))}>
        <span class="vid-art"><img src="${thumb(v, prefix)}" alt="" width="960" height="540" loading="lazy">${playMark(clock(v.durationIso))}</span>
        <b><span class="sr">Watch: </span>${esc(v.title)}</b></a></li>`;
}

/** The home page's shelf: every video course, newest first, each starting at its first episode. */
export function courseShelf(prefix: string): string {
  const courses = courseTopics().map((key) => ({ key, videos: topicVideos(key) }))
    .sort((a, b) => b.videos.at(-1)!.youtube.published!.localeCompare(a.videos.at(-1)!.youtube.published!));
  // As many of the newest as it takes are double width, so rows of four (and of two, on a phone) come out full.
  const wide = (4 - (courses.length % 4)) % 4;
  return courses.map(({ key, videos }, i) => `
    <li class="course${i < wide ? " course-wide" : ""}" data-topic="${key}">
      <a class="vid" href="${watchUrl(videos[0])}" ${pop(courseQueue(videos, prefix))}>
        <span class="vid-art"><img src="${thumb(videos[0], prefix)}" alt="" width="960" height="540" loading="lazy">${playMark(clock(videos[0].durationIso))}</span>
        <span class="sr">Watch ${esc(TOPICS[key].word)}${videos.length > 1 ? ", episode 1" : ""}: ${esc(videos[0].title)}</span></a>
      <h3><a href="${prefix}learn/${key}/">${esc(TOPICS[key].word)}</a></h3>
      <p>${esc(videos[0].series)}. ${runtime(videos)}.</p>
    </li>`).join("");
}

/** /learn/<topic>/'s player: the course's first episode ready to play, the others beside it, and each one's chapters under it. */
export function watchSection(key: TopicKey, prefix: string): string {
  const videos = topicVideos(key);
  if (!videos.length) return "";
  const word = TOPICS[key].word;
  const many = videos.length > 1;
  const at = (time: string) => time.split(":").map(Number).reduce((min, sec) => min * 60 + sec);
  const episodes = videos.map((v, i) => `
    <article class="watch-ep" data-watch-ep="${v.slug}"${i ? " hidden" : ""}>
      ${trailerPlayer(v.youtube.video, thumb(v, prefix), v.thumbnailAlt, v.title)}
      <h3>${esc(v.title)}</h3>
      <p>${esc(v.summary)}</p>
      <ol class="video-chapters" aria-label="Chapters">${v.chapters.map((ch) =>
        `<li><a href="${watchUrl(v)}&amp;t=${at(ch.at)}s" data-yt-seek="${at(ch.at)}"><code>${esc(ch.at)}</code><span>${esc(ch.title)}</span></a></li>`).join("")}</ol>
    </article>`).join("");
  const list = many ? `
    <ol class="watch-list">${videos.map((v, i) => `
      <li id="${v.slug}"><a href="${watchUrl(v)}" data-watch-go="${v.slug}"${i ? "" : ' aria-current="true"'}>
        <span class="vid-art"><img src="${thumb(v, prefix)}" alt="" width="960" height="540" loading="lazy">${playMark(clock(v.durationIso))}</span>
        <span><small>Episode ${i + 1}</small>${esc(v.title)}</span></a></li>`).join("")}
    </ol>` : "";
  return `
<section class="section watch-section" id="learn-video" aria-labelledby="learn-video-h">
  <h2 id="learn-video-h">${many ? `${esc(word)} video course` : `Watch: ${esc(word)}`}</h2>
  <p class="lede">${esc(videos[0].series)}. ${runtime(videos)}${many ? ", in order. Press one and it plays right here" : ""}.</p>
  <div class="watch${many ? "" : " watch-one"}" data-watch${many ? "" : ` id="${videos[0].slug}"`}>
    <div class="watch-main">${episodes}
    </div>${list}
  </div>
</section>`;
}

/** A row of Shorts that play where they are: the page's own if it has a topic, else the newest from each. */
export const shortsStrip = (shorts: Short[], prefix: string): string =>
  `<ul class="shorts-home shorts-strip" data-yt-list>${shorts.map((s) => shortCard(s, prefix)).join("")}
  </ul>`;

/** A topic's videos where the page is about something else (under its quiz): the course, or up to six Shorts from the easiest. "" if it has none. */
export function topicVideosRow(key: TopicKey, prefix: string): string {
  const videos = topicVideos(key);
  if (videos.length) return `<ol class="vid-grid">${videos.map((_, i) => episodeCard(videos, i, prefix)).join("")}\n  </ol>`;
  const shorts = sortShortsByLevel(allShorts().filter((s) => s.topic === key)).slice(0, 6);
  return shorts.length ? shortsStrip(shorts, prefix) : "";
}

/** /videos/: every video course with all its episodes, then the newest Shorts. */
export function buildVideos(prefix: string): string {
  const topics = courseTopics();
  for (const key of Object.keys(TOPICS) as TopicKey[]) {
    if (topicVideos(key).length > 0 !== COURSE_TOPICS.has(key)) throw new Error(`site/static/social/bar.ts: COURSE_TOPICS is out of step with content/videos/ for "${key}"`);
  }
  const shorts = allShorts();
  const courses = topics.map((key) => {
    const videos = topicVideos(key);
    return `
<section class="section course-row" id="${key}" aria-labelledby="videos-${key}-h">
  <div class="shorts-topic-head"><h2 id="videos-${key}-h"><a href="${prefix}learn/${key}/">${esc(TOPICS[key].word)}</a></h2><a href="${prefix}learn/${key}/">${videos.length > 1 ? "The whole course" : `Everything on ${esc(TOPICS[key].word)}`} →</a></div>
  <p>${esc(videos[0].series)}. ${runtime(videos)}.</p>
  <ol class="vid-grid">${videos.map((_, i) => episodeCard(videos, i, prefix)).join("")}
  </ol>
</section>`;
  }).join("");
  const body = `
<section class="section page-head">
  <h1>Dinner and a film</h1>
  <p class="lede">Every video we’ve made. Press one and it plays right here. The courses are a few minutes an episode, and most have written lessons to go with them. The Shorts are a minute. You bring the dinner.</p>
  <nav class="shorts-jump" aria-label="On this page">${topics.map((key) => `<a href="#${key}">${esc(TOPICS[key].word)}</a>`).join("")}<a href="#shorts">One-minute Shorts</a></nav>
</section>
${courses}
<section class="section course-row" id="shorts" aria-labelledby="videos-shorts-h">
  <div class="shorts-topic-head"><h2 id="videos-shorts-h"><a href="${prefix}shorts/">One-minute Shorts</a></h2><a href="${prefix}shorts/">All ${shorts.length} →</a></div>
  <p>One thing people search for, the trap first and then the fix. The newest from each topic:</p>
  ${shortsStrip(newestPerTopic(shorts, 12), prefix)}
  <nav class="shorts-jump" aria-label="Shorts by topic">${shortTopics(shorts).map((key) => `<a href="${prefix}shorts/${key}/">${esc(TOPICS[key].word)}</a>`).join("")}</nav>
</section>
<section class="section" aria-labelledby="videos-club-h">
  <div class="club-end">
    <div>
      <h2 id="videos-club-h">Hear about the next one</h2>
      <p class="lede">The Dunder Club is an occasional email, sent when there’s something new. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "videos")}</div>
  </div>
</section>`;
  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "CollectionPage", name: "Videos", url: `${SITE_URL}videos/`,
    hasPart: topics.map((key) => ({ "@type": "Course", name: `${TOPICS[key].word}: ${topicVideos(key)[0].series}`, description: TOPICS[key].tagline, url: `${SITE_URL}learn/${key}/`, provider: { "@type": "Organization", name: "Dunder Quest", url: SITE_URL } })),
  }).replace(/</g, "\\u003c")}</script>`;
  return page("Videos", body, prefix, {
    description: `Free programming videos: short courses on ${topics.map((key) => TOPICS[key].word).join(", ")}, and ${shorts.length} one-minute lessons. Every line of code run before you see it.`,
    path: "videos/", active: "videos/", ...SITE_PAGE, social: true, head: ld,
    fullTitle: "Free programming videos: Python, AI, MCP, databases, hosting and more · Dunder Quest",
    scripts: `<script src="${prefix}static/trailer.js" defer></script>`,
  });
}
