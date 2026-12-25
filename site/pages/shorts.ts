// The YouTube Shorts: /shorts/, an index of every topic's newest few; /shorts/<topic>/,
// each topic's Shorts as mini lessons; and the strip of a game's Shorts on its page.

import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { PLAYGROUND_TOPICS } from "../static/social/bar.ts";
import { GAMES, type GameKey } from "../static/social/games.ts";
import { longDate } from "../../deploy/src/post.ts";
import { CHANNEL, Json, ROOT, SITE_PAGE, SITE_URL, esc, page, read } from "../lib.ts";
import { TOPICS, type TopicKey, isTopic, topicTitle } from "../../content/topics.ts";
import { playMark, pop } from "./watch.ts";
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS, LEVEL_ORDER, SHORT_LEVELS, type ShortLevel, isShortLevel } from "../../content/shorts/levels.ts";

/** A YouTube Short, from its content/shorts/<topic>/<name>/short.json (content/shorts/README.md). `game` is whose cast acts it, or `series` for a topic-native series. */
export type Short = {
  name: string; topic: TopicKey; game?: GameKey; series?: string; level: ShortLevel; title: string; lesson: string; video: string; published: string; background: string;
  /** The frame of the video its card shows (`render.ts --cover`), from the repo's root; null until it has one. */
  cover: string | null;
  code: { label: string; code: string[] }[]; script: { who: string; text: string }[];
};

const shortAccent = (s: Short): string => (s.game ? GAMES[s.game].accent : TOPICS[s.topic].accent) ?? "#f2b544";

export const SHORTS_DESC = "One-minute programming lessons on video: the trap first, then the fix, shown working, with the code and every word that's said.";

/** Where the Shorts are: content/shorts/<topic>/<name>/, a folder per topic (content/topics.json). */
export const SHORTS = join(ROOT, "content", "shorts");

/** Every Short's folder, by name (each topic's Shorts are in a folder of its own, named for the topic's key). */
export function shortFolders(): { topic: string; name: string }[] {
  const all: { topic: string; name: string }[] = [];
  for (const topic of readdirSync(SHORTS)) {
    if (topic === "node_modules" || !statSync(join(SHORTS, topic)).isDirectory()) continue;
    for (const name of readdirSync(join(SHORTS, topic))) all.push({ topic, name });
  }
  return all.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

export const DEFAULT_EXUVIA_SHORTS_STATS_URL =
  "https://exuvia.dunderquest.com/api/data/projects/dunder-quest-ops/nodes/youtube_stats";

const DATE_RE = /^\d{4}-\d\d-\d\d$/;
const LIVE_FETCH_TIMEOUT_MS = 6000;

export type ExuviaVideoStatus = {
  date: string;
  privacyStatus: string;
  publishedDate: string;
  scheduledDate: string;
};

const isoDate = (value: unknown): string => {
  if (typeof value !== "string") return "";
  const day = value.slice(0, 10);
  return DATE_RE.test(day) ? day : "";
};

/** Parse Exuvia's NodeOutput JSON (`{columns, rows}`) from `youtube_stats`, keeping the newest snapshot per video_id. */
export function parseExuviaYoutubeStats(payload: unknown): Map<string, ExuviaVideoStatus> {
  const out = new Map<string, ExuviaVideoStatus>();
  if (!payload || typeof payload !== "object") return out;
  const cols = (payload as { columns?: { name?: string }[] }).columns;
  const rows = (payload as { rows?: unknown[][] }).rows;
  if (!Array.isArray(cols) || !Array.isArray(rows)) return out;
  const colIndex = (name: string) => cols.findIndex((c) => c?.name === name);
  const iDate = colIndex("date");
  const iVid = colIndex("video_id");
  const iPriv = colIndex("privacy_status");
  const iPub = colIndex("yt_published_at");
  const iSched = colIndex("scheduled_publish_at");
  if (iVid < 0 || iPriv < 0) return out;

  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const vid = typeof row[iVid] === "string" ? row[iVid].trim() : "";
    if (!vid) continue;
    const date = iDate >= 0 ? isoDate(row[iDate]) : "";
    const prev = out.get(vid);
    if (prev && prev.date && date && date < prev.date) continue;
    const privacyStatus = typeof row[iPriv] === "string" ? row[iPriv].trim().toLowerCase() : "";
    const ytPub = iPub >= 0 ? isoDate(row[iPub]) : "";
    const sched = iSched >= 0 ? isoDate(row[iSched]) : "";
    out.set(vid, {
      date,
      privacyStatus,
      publishedDate: ytPub || sched || date,
      scheduledDate: sched,
    });
  }
  return out;
}

/** Shorts with a committed `youtube.video` ID but no hardcoded `youtube.published` date in `short.json`. */
export function pendingShortVideoIds(): string[] {
  const ids: string[] = [];
  for (const { topic, name } of shortFolders()) {
    const file = join(SHORTS, topic, name, "short.json");
    if (!existsSync(file)) continue;
    const data = JSON.parse(read(file));
    const yt = data.youtube ?? {};
    if (yt.video && !yt.published) ids.push(String(yt.video).trim());
  }
  return ids;
}

export type LiveShortsOptions = {
  exuviaKey?: string;
  exuviaUrl?: string;
  skipLive?: boolean;
  today?: string;
  fetchFn?: typeof fetch;
};

async function fetchExuviaStatuses(
  exuviaUrl: string,
  exuviaKey: string,
  today: string,
  fetchFn: typeof fetch,
): Promise<Map<string, ExuviaVideoStatus>> {
  const headers = { Authorization: `Bearer ${exuviaKey}`, Accept: "application/json" };
  const weekAgo = new Date(Date.parse(`${today}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  const sep = exuviaUrl.includes("?") ? "&" : "?";
  const recentUrl = `${exuviaUrl}${sep}limit=5000&partitions=${encodeURIComponent(`${weekAgo}..`)}`;
  try {
    const res = await fetchFn(recentUrl, { headers, signal: AbortSignal.timeout(LIVE_FETCH_TIMEOUT_MS) });
    if (res.ok) {
      const json = await res.json();
      const parsed = parseExuviaYoutubeStats(json);
      if (parsed.size > 0) return parsed;
    }
    // Fallback if no snapshots fell in the last 7 days (e.g. hub paused): fetch the latest window without a partition filter.
    const fallbackRes = await fetchFn(`${exuviaUrl}${sep}limit=5000`, {
      headers,
      signal: AbortSignal.timeout(LIVE_FETCH_TIMEOUT_MS),
    });
    if (!fallbackRes.ok) return new Map();
    const fallbackJson = (await fallbackRes.json()) as { total?: number; limit?: number; rows?: unknown[][] };
    if (typeof fallbackJson.total === "number" && fallbackJson.total > 5000) {
      const tailOffset = Math.max(0, fallbackJson.total - 5000);
      const tailRes = await fetchFn(`${exuviaUrl}${sep}limit=5000&offset=${tailOffset}`, {
        headers,
        signal: AbortSignal.timeout(LIVE_FETCH_TIMEOUT_MS),
      });
      if (tailRes.ok) return parseExuviaYoutubeStats(await tailRes.json());
    }
    return parseExuviaYoutubeStats(fallbackJson);
  } catch {
    return new Map();
  }
}

async function isPublicOnOembed(vid: string, fetchFn: typeof fetch): Promise<boolean> {
  const target = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/shorts/${vid}`)}`;
  try {
    const res = await fetchFn(target, { signal: AbortSignal.timeout(LIVE_FETCH_TIMEOUT_MS) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Resolve live `YYYY-MM-DD` publish dates for Shorts with a video ID and no hardcoded `youtube.published`.
 * Reads Exuvia's read-only Data API (`EXUVIA_DATA_API_KEY`) first, then verifies any remaining non-unlisted
 * videos via YouTube's public oEmbed endpoint (which also catches Shorts that went live after the morning snapshot).
 * Always degrades cleanly to an empty map offline or when `SKIP_LIVE_SHORTS=1`. */
export async function resolveLiveShorts(videoIds: string[], opts: LiveShortsOptions = {}): Promise<Map<string, string>> {
  const live = new Map<string, string>();
  const skip = opts.skipLive ?? /^(1|true|yes)$/i.test(process.env.SKIP_LIVE_SHORTS ?? "");
  if (skip || videoIds.length === 0) return live;

  const fetchFn = opts.fetchFn ?? fetch;
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const exuviaKey = (opts.exuviaKey ?? process.env.EXUVIA_DATA_API_KEY ?? "").trim();
  const exuviaUrl = (opts.exuviaUrl ?? process.env.EXUVIA_SHORTS_STATS_URL ?? DEFAULT_EXUVIA_SHORTS_STATS_URL).trim();

  const exuviaMap = exuviaKey ? await fetchExuviaStatuses(exuviaUrl, exuviaKey, today, fetchFn) : new Map<string, ExuviaVideoStatus>();

  const needOembed: string[] = [];
  for (const vid of videoIds) {
    const st = exuviaMap.get(vid);
    if (st?.privacyStatus === "public") {
      live.set(vid, st.publishedDate || today);
    } else if (st?.privacyStatus === "unlisted") {
      // Never promote an explicitly unlisted video to public via oEmbed.
      continue;
    } else {
      needOembed.push(vid);
    }
  }

  if (needOembed.length > 0) {
    const checks = await Promise.all(
      needOembed.map(async (vid) => ({ vid, ok: await isPublicOnOembed(vid, fetchFn) })),
    );
    for (const { vid, ok } of checks) {
      if (!ok) continue;
      const st = exuviaMap.get(vid);
      const schedDate = st?.scheduledDate && st.scheduledDate <= today ? st.scheduledDate : "";
      live.set(vid, schedDate || today);
    }
  }

  return live;
}

/** Every Short that's public on YouTube, newest first: one with a video ID and either a hardcoded `youtube.published` date
 * in `short.json` or a live public date resolved from Exuvia / YouTube (`livePublished`, keyed by video ID). */
export function loadShorts(livePublished?: ReadonlyMap<string, string>): Short[] {
  const shorts: Short[] = [];
  for (const { topic, name } of shortFolders()) {
    const file = join(SHORTS, topic, name, "short.json");
    if (!existsSync(file)) continue;
    const data = JSON.parse(read(file));
    const where = `content/shorts/${topic}/${name}/short.json`;
    if (!isTopic(topic)) throw new Error(`${where}: ${topic} isn't a topic in content/topics.json`);
    const yt = data.youtube ?? {};
    const video = typeof yt.video === "string" ? yt.video.trim() : "";
    const published = (typeof yt.published === "string" && yt.published.trim()) || (video ? livePublished?.get(video) ?? "" : "");
    if (!video || !published) continue;
    if (data.game !== undefined) {
      if (!(data.game in GAMES)) throw new Error(`${where}: "game" ${data.game} isn't in games.ts`);
    } else if (typeof data.series !== "string" || !data.series.trim()) {
      throw new Error(`${where}: needs either "game" or a "series" name`);
    }
    if (!isShortLevel(data.level)) throw new Error(`${where}: "level" must be one of ${SHORT_LEVELS.join(", ")}`);
    if (!DATE_RE.test(published)) throw new Error(`${where}: "published" should be a date, YYYY-MM-DD`);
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
      name, topic, ...(data.game ? { game: data.game } : {}), ...(data.series ? { series: data.series } : {}),
      level: data.level, video, published, background: data.background,
      cover: existsSync(join(SHORTS, topic, name, "cover.webp")) ? `content/shorts/${topic}/${name}/cover.webp` : null,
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

/** Populate `allShorts()` with live public Shorts resolved from Exuvia Data API / YouTube oEmbed before building pages. */
export async function initLiveShorts(opts: LiveShortsOptions = {}): Promise<Short[]> {
  const pending = pendingShortVideoIds();
  const live = await resolveLiveShorts(pending, opts);
  shortsRead = loadShorts(live);
  if (live.size > 0) {
    console.log(`live Shorts: +${live.size} newly public from Exuvia/YouTube (${shortsRead.length} total)`);
  }
  return shortsRead;
}

/** Where a Short's lesson is on the site: its topic's page, at its own anchor. */
export const shortUrl = (s: Short, prefix: string) => `${prefix}shorts/${s.topic}/#${s.name}`;

/** The topics with a public Short, in content/topics.json's order (the order their first game came out). */
export const shortTopics = (shorts: Short[]): TopicKey[] => (Object.keys(TOPICS) as TopicKey[]).filter((key) => shorts.some((s) => s.topic === key));

/** How many of a topic's Shorts /shorts/ shows, newest first; the rest are on its own page. */
export const SHORTS_PER_TOPIC = 4;

/** Links to a game's Shorts, for its own page ("" if it has none yet): "<a>How to center a div</a>, <a>...</a>". */
export function gameShortLinks(key: GameKey, prefix: string): string {
  return allShorts().filter((s) => s.game === key)
    .map((s) => `<a href="${shortUrl(s, prefix)}">${esc(s.title)}</a>`).join(", ");
}

/** A game page's "One-minute lessons" section, linking its Shorts on its topic's page of Shorts ("" until it has one). `cls` is the
 * page's section class, and `who` says who teaches ("Hugh and Big Al teach"): "section" draws the shared kicker-and-heading style, any other ("pv-section"...) a bare h2. */
export function shortsSection(key: GameKey, prefix: string, cls: string, who: string): string {
  const links = gameShortLinks(key, prefix);
  if (!links) return "";
  const topicKey = GAMES[key].topic as TopicKey;
  const topicName = TOPICS[topicKey].name;
  const hub = PLAYGROUND_TOPICS.has(topicKey)
    ? ` See them alongside a live ${esc(topicName)} playground and quiz on <a href="${prefix}learn/${topicKey}/">Learn ${esc(topicName)}</a>.`
    : ` Everything else on ${esc(topicName)}, quiz included, is on <a href="${prefix}learn/${topicKey}/">Learn ${esc(topicName)}</a>.`;
  const text = `<p>${esc(who)} in YouTube Shorts too: one thing people search for, the trap first and then the fix, in under a minute. ${links}. Each is on <a href="${prefix}shorts/${topicKey}/">our page of ${esc(topicName)} Shorts</a> with the code it teaches and every word that's said.${hub}</p>`;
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

/** Sort Shorts from basics to deep cuts (`beginner` -> `intermediate` -> `advanced`), then earliest-published and name within each tier. */
export function sortShortsByLevel(shorts: Short[]): Short[] {
  return [...shorts].sort((a, b) =>
    LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.published.localeCompare(b.published) || a.name.localeCompare(b.name));
}

/** Skill-level badge for a Short card or lesson entry. */
export function levelBadge(level: ShortLevel): string {
  return `<span class="short-level short-level-${level}">${LEVEL_LABELS[level]}</span>`;
}

/** Pure-CSS radio filter chips by skill level (`All`, `Beginner`, `Intermediate`, `Advanced` with counts), shared by /shorts/<topic>/ and /learn/<topic>/. */
export function shortLevelFilter(shorts: Short[]): string {
  const counts = Object.fromEntries(SHORT_LEVELS.map((lvl) => [lvl, shorts.filter((s) => s.level === lvl).length])) as Record<ShortLevel, number>;
  const levels = SHORT_LEVELS.filter((lvl) => counts[lvl] > 0);
  if (levels.length <= 1) return "";
  const options: [string, string][] = [
    ["all", `All (${shorts.length})`],
    ...levels.map((lvl): [string, string] => [lvl, `${LEVEL_LABELS[lvl]} (${counts[lvl]})`]),
  ];
  const inputs = options.map(([value, label], i) =>
    `<label data-filter-level="${value}"><input type="radio" name="level" value="${value}"${i ? "" : " checked"}><span>${esc(label)}</span></label>`).join("");
  return `<form class="post-filter shorts-filter" aria-label="Filter lessons by skill level">${inputs}</form>`;
}

/** Where a Short's picture is served: a frame of the video, or until it has one, the scene it's set in. */
export const shortPicture = (s: Short, prefix: string): string => `${prefix}static/img/shorts/${s.name}.${s.cover ? "webp" : "png"}`;

/** The newest Short from each topic, newest first, then each topic's next, up to `n`: so a row of them is never all one subject. */
export function newestPerTopic(shorts: Short[], n: number): Short[] {
  const seen = new Map<TopicKey, number>();
  const turn = new Map(shorts.map((s) => { const k = seen.get(s.topic) ?? 0; seen.set(s.topic, k + 1); return [s, k]; }));
  return [...shorts].sort((a, b) => turn.get(a)! - turn.get(b)!).slice(0, n);
}

/** What plays a Short over the page: just itself, or with the ones after it for "Next". */
export const shortQueue = (shorts: Short[], prefix: string) =>
  shorts.map((s) => ({ v: s.video, t: s.title, s: 1 as const, p: shortUrl(s, prefix), l: "The code, and every word" }));

/** A Short as a card: a frame of it, its topic, level badge and title. Pressing it plays it right there (static/trailer.ts); without
 * the script it goes to its lesson. `id` puts its name on the card, so an old /shorts/#<name> link still lands. */
export function shortCard(s: Short, prefix: string, id = false): string {
  return `
    <li${id ? ` id="${s.name}"` : ""} data-level="${s.level}" style="--accent:${shortAccent(s)}"><a class="vid" href="${shortUrl(s, prefix)}" ${pop(shortQueue([s], prefix))}>
      <span class="vid-art vid-tall"><img src="${shortPicture(s, prefix)}" alt="" width="360" height="640" loading="lazy">${playMark("Short")}</span>
      <span class="short-card-meta"><span class="kicker">${esc(TOPICS[s.topic].word)}</span>${levelBadge(s.level)}</span><b><span class="sr">Watch: </span>${esc(s.title)}</b></a></li>`;
}

/** /shorts/: each topic's newest few Shorts as cards, and a link to all of them. Old links to /shorts/#<name> are sent on to the Short's topic page. */
export function buildShorts(shorts: Short[], prefix: string): string {
  const topics = shortTopics(shorts).map((key) => {
    const mine = shorts.filter((s) => s.topic === key);
    const more = mine.length > SHORTS_PER_TOPIC ? `<a href="${prefix}shorts/${key}/">All ${mine.length} →</a>` : `<a href="${prefix}shorts/${key}/">With their code →</a>`;
    return `
<section class="section shorts-topic" id="${key}" aria-labelledby="shorts-${key}-h" style="--accent:${shortAccent(mine[0])}">
  <div class="shorts-topic-head"><h2 id="shorts-${key}-h"><a href="${prefix}shorts/${key}/">${esc(topicTitle(key))}</a></h2>${more}</div>
  <ul class="shorts-home" data-yt-list>${mine.map((s, i) => (i < SHORTS_PER_TOPIC ? shortCard(s, prefix, true) : `\n    <li id="${s.name}" hidden><a href="${shortUrl(s, prefix)}">${esc(s.title)}</a></li>`)).join("")}
  </ul>
</section>`;
  }).join("");
  const where = Object.fromEntries(shorts.map((s) => [s.name, s.topic]));
  const forward = `<script>(function(){var t=${JSON.stringify(where)}[location.hash.slice(1)];if(t)location.replace(t+"/"+location.hash);})();</script>`;
  const jump = shortTopics(shorts).map((key) => `<a href="#${key}">${esc(TOPICS[key].word)}</a>`).join("");
  const body = `
<section class="section page-head shorts">
  <h1>One-minute programming lessons</h1>
  <p class="lede">Each video is one thing people search for, acted by our cast: the trap first, then the fix, shown working. Press one and it plays right here. Each topic's page has all of them, with the code they teach and every word that's said. For something longer, there are <a href="${prefix}videos/">the video courses</a>. They're also on <a href="${CHANNEL}/shorts">the YouTube channel</a>.</p>
  <nav class="shorts-jump" aria-label="Topics">${jump}</nav>
</section>
${topics}`;
  return page("Shorts", body, prefix, {
    description: SHORTS_DESC, path: "shorts/", active: "videos/", ...SITE_PAGE, head: forward,
    scripts: `<script src="${prefix}static/trailer.js" defer></script>`,
    fullTitle: "Shorts: one-minute programming lessons · Dunder Quest",
  });
}

/** /shorts/<topic>/: a topic's public Shorts as mini lessons ordered by skill level, so learners progress from basics to deep cuts. */
export function buildShortsTopic(key: TopicKey, all: Short[], prefix: string): string {
  const shorts = sortShortsByLevel(all.filter((s) => s.topic === key));
  const shortItem = (s: Short) => {
    const accent = shortAccent(s);
    const code = s.code.map((block) =>
      `<figure class="code"><figcaption>${esc(block.label)}</figcaption><pre><code>${esc(block.code.join("\n"))}</code></pre></figure>`).join("");
    const script = s.script.map((line) => `<li><b>${esc(line.who)}</b> ${esc(line.text)}</li>`).join("");
    return `
    <li class="short" id="${s.name}" style="--accent:${accent}">
      <a class="trailer short-player${s.cover ? " has-cover" : ""}" href="https://www.youtube.com/shorts/${s.video}" data-yt="${s.video}">
        <img src="${shortPicture(s, prefix)}" alt="" width="360" height="640" loading="lazy">${s.cover ? "" : `<span class="short-hook" aria-hidden="true">${esc(s.title)}</span>`}
        <span class="trailer-play" aria-hidden="true"></span><span class="sr">Play the Short: ${esc(s.title)}</span></a>
      <div class="short-copy">
        <p class="post-kick">${levelBadge(s.level)}<time datetime="${s.published}">${longDate(s.published)}</time></p>
        <h3><a href="#${s.name}">${esc(s.title)}</a></h3>
        <p class="short-lesson">${esc(s.lesson)}</p>
        ${code}
        <details class="short-said"><summary>Transcript</summary><ol class="short-script">${script}</ol></details>
      </div>
    </li>`;
  };
  const groups = SHORT_LEVELS.map((lvl) => {
    const group = shorts.filter((s) => s.level === lvl);
    if (!group.length) return "";
    return `
  <div class="shorts-group shorts-group-${lvl}" data-level="${lvl}">
    <div class="shorts-tier-head">
      <h2 id="tier-${lvl}">${levelBadge(lvl)}<span>${esc(LEVEL_DESCRIPTIONS[lvl])}</span></h2>
      <span class="shorts-tier-count">${group.length} ${group.length === 1 ? "lesson" : "lessons"}</span>
    </div>
    <ul class="shorts-list">${group.map(shortItem).join("")}
    </ul>
  </div>`;
  }).join("");
  // What search engines read: each Short as a video, with its words.
  const videos = shorts.map((s) => ({
    "@type": "VideoObject", name: s.title, description: s.lesson, uploadDate: s.published,
    thumbnailUrl: `https://i.ytimg.com/vi/${s.video}/hqdefault.jpg`,
    contentUrl: `https://www.youtube.com/shorts/${s.video}`, embedUrl: `https://www.youtube-nocookie.com/embed/${s.video}`,
    url: `${SITE_URL}shorts/${key}/#${s.name}`, transcript: s.script.map((l) => `${l.who}: ${l.text}`).join("\n"),
  }));
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": videos }).replace(/</g, "\\u003c")}</script>`;
  const name = TOPICS[key].name;
  const jump = shortTopics(all).map((t) =>
    `<a href="${prefix}shorts/${t}/"${t === key ? ' aria-current="page"' : ""}>${esc(TOPICS[t].word)}</a>`).join("");
  const body = `
<section class="section page-head shorts shorts-filter-wrap" style="--accent:${shortAccent(shorts[0])}">
  <p class="kicker"><a href="${prefix}videos/">Videos</a> / <a href="${prefix}shorts/">Shorts</a></p>
  <h1>${esc(topicTitle(key))} in a minute</h1>
  <p class="lede">${shorts.length === 1 ? "One lesson" : `${shorts.length} lessons`} on ${esc(name)}, ordered from beginner basics to advanced edge cases: each one thing people search for, the trap first and then the fix, shown working, with the code it teaches and every word that's said. For everything else we have on it, go to <a href="${prefix}learn/${key}/">Learn ${esc(name)}</a>.</p>
  <nav class="shorts-jump" aria-label="Topics">${jump}</nav>
  ${shortLevelFilter(shorts)}
  ${groups}
</section>`;
  return page(`${topicTitle(key)} Shorts`, body, prefix, {
    description: `One-minute ${name} lessons on Dunder Quest: the trap first, then the fix, shown working, with the code and every word that's said.`,
    path: `shorts/${key}/`, active: "videos/", ...SITE_PAGE, head: ld,
    fullTitle: `${topicTitle(key)} in a minute: Shorts · Dunder Quest`,
    scripts: `<script src="${prefix}static/trailer.js"></script>`,
  });
}
