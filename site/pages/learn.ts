// The topic pages: /learn/, and /learn/<topic>/ for each topic in
// content/topics.json, gathering everything on the site that teaches it: its
// games, its live playground, its quiz, its public Shorts and the blog posts
// that discuss it (docs/decisions/content-by-topic.md). Nothing here is
// written by hand: a new game, Short or post shows up by itself.

import { PLAYGROUND_TOPICS, gamePage, orderedTopics, topicIcon } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { type Post } from "../../deploy/src/post.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page, trailerPlayer } from "../lib.ts";
import { postCard, postTopics } from "./blog.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts, shortCard, shortLevelFilter, sortShortsByLevel } from "./shorts.ts";
import { topicLessons } from "../../content/lessons/lessons.ts";
import { courseData, topicLessonUrl, topicLessonsListHtml } from "./lessons.ts";
import { type TopicVideo, topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { playgroundSection } from "./try.ts";
import { DATES, FIRST_DATE, type Profile, portraitUrl } from "./dates.ts";
import { PARODY_OF, programme, screenUrl, topicGame, whatsOn } from "./screens.ts";

const joinTopicNames = (keys: TopicKey[]) => {
  const names = keys.map((key) => TOPICS[key].name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : (names[0] ?? "");
};

export const LEARN_DESC = `Learn ${joinTopicNames(orderedTopics())}: each topic's game, live playground, quiz, written lessons and one-minute lessons in one place.`;

/** Every topic in display order: those with a released game first, then topics without a game yet. */
export function learnTopics(): TopicKey[] {
  return orderedTopics();
}

/** Accent colour for a topic: its primary game's accent, or the topic's own fallback accent. */
export function topicAccent(key: TopicKey): string {
  const game = RELEASED.find((g) => GAMES[g].topic === key);
  return (game ? GAMES[game].accent : TOPICS[key].accent) ?? "#f2b544";
}

/** Everything that teaches a topic. */
function gather(key: TopicKey, posts: Post[]) {
  const games = RELEASED.filter((game) => GAMES[game].topic === key);
  return {
    games,
    videos: topicVideos(key),
    lessons: topicLessons(key),
    quiz: allQuizzes().filter((quiz) => quiz.key === key),
    play: playground(key),
    shorts: sortShortsByLevel(allShorts().filter((s) => s.topic === key)),
    posts: posts.filter((post) => postTopics(post).includes(key)),
  };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Broad track group for the zero-JS filter bar on `/learn/`. */
const TOPIC_GROUP: Partial<Record<TopicKey, "web" | "data" | "systems" | "ai">> = {
  javascript: "web",
  css: "web",
  http: "web",
  python: "data",
  sql: "data",
  databases: "data",
  regex: "data",
  rust: "systems",
  git: "systems",
  shell: "systems",
  docker: "systems",
  auth: "web",
  hosting: "web",
  ai: "ai",
  mcp: "ai",
};

/** Pure-CSS filter bar paired with `.topic-filter-wrap` in style.css. */
export function topicFilterHtml(name: string): string {
  const topics = learnTopics();
  const playCount = topics.filter((k) => Boolean(playground(k))).length;
  const options: [string, string][] = [
    ["all", `All topics (${topics.length})`],
    ["playground", `Live playground (${playCount})`],
    ["web", "Web"],
    ["data", "Languages & data"],
    ["systems", "Dev tools & systems"],
    ["ai", "AI"],
  ];
  const labels = options
    .map(([value, label], i) => `<label><input type="radio" name="${name}" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`)
    .join("");
  return `<form class="topic-filter" aria-label="Filter topics">${labels}</form>`;
}

/** What a topic has, for its card. */
export function topicHas(key: TopicKey): string[] {
  return whatsOn(key, {
    videos: topicVideos(key).length,
    lessons: topicLessons(key)?.lessons.length ?? 0,
    play: Boolean(playground(key)),
    quiz: allQuizzes().some((q) => q.key === key),
    shorts: allShorts().filter((s) => s.topic === key).length,
  });
}

/** "Carry on with lesson 4": a link static/lesson-check.ts shows and fills in once a topic's written course is under way. */
const resumeLink = (key: TopicKey): string => {
  const lessons = topicLessons(key);
  return lessons ? `
      <a class="topic-resume" ${courseData(lessons)} hidden>
        <span class="sr">${esc(TOPICS[key].word)}: </span><span data-resume-label></span>
        <span data-resume-count></span>
      </a>` : "";
};
const progressBadge = (key: TopicKey): string => {
  const game = topicGame(key);
  return game ? `<span class="dq-card-prog" data-dq-card="${game}" hidden></span>` : "";
};

/** The home page's speed dating: a profile card per topic, one showing at a time
 * (static/dates.ts). Without a script the first one shows, and its button plays the game. */
export function dateCardsHtml(prefix: string): string {
  const topics = learnTopics();
  return [FIRST_DATE, ...topics.filter((key) => key !== FIRST_DATE)].map((key, i) => {
    const { wall, glow, bio, likes, flag, hello, tall }: Profile = DATES[key];
    const game = topicGame(key);
    const word = esc(TOPICS[key].word);
    const hub = `${prefix}learn/${key}/`;
    const video = topicVideos(key).length > 0;
    const go = game ? `${prefix}${GAMES[game].play.slice(1)}` : video ? `${hub}#learn-video` : hub;
    return `
    <article class="date-card" data-date="${key}" data-word="${word}" data-hello="${esc(hello)}" aria-labelledby="date-${key}"${i ? " hidden" : ""}>
      <div class="date-photo" style="--wall:${wall};--glow:${glow}">
        <img src="${portraitUrl(key, prefix)}" alt="" height="300"${tall ? ` style="height:${tall}px"` : ""}${i ? ' loading="lazy"' : ""}>
        <span class="date-match" aria-hidden="true">It’s a match!</span>
      </div>
      <div class="date-bio">
        <h2 id="date-${key}">${word}</h2>
        <div class="date-before">
          <p class="date-line">${bio}</p>
          <dl><dt>Likes</dt><dd>${likes}</dd><dt>Red flag</dt><dd>${flag}</dd></dl>
          <div class="date-act"><button class="btn btn-ghost" type="button" data-date-no hidden>Not my type</button><a class="btn" href="${go}" data-date-yes>Go on, then</a></div>
        </div>
        <div class="date-after" hidden>
          <p class="date-line">${game ? `${esc(GAMES[game].name)}: a free game, by way of ${esc(PARODY_OF[game])}.` : video ? `${esc(programme(key))}: a free video course.` : `${esc(TOPICS[key].tagline)}.`}</p>
          <p>${topicHas(key).join(" · ")}</p>
          <a class="btn btn-dark" href="${go}" data-date-go>${game ? `Play ${esc(GAMES[game].name)}` : video ? "Watch the course" : `Learn ${word}`}</a>
          <p class="date-out"><a href="${hub}">Everything about ${word}</a><button type="button" data-date-no>Sorry, I’ve seen someone else</button></p>
        </div>
      </div>
    </article>`;
  }).join("");
}

/** The lonely hearts column: every topic's advert, and the way to its page. */
export function heartsHtml(prefix: string): string {
  return learnTopics().map((key) => `
    <li class="topic-card heart" data-topic="${key}">
      <a class="topic-hub" href="${prefix}learn/${key}/">
        <img class="topic-logo" src="${topicIcon(key, prefix)}" alt="" width="30" height="30">
        <span><b>${esc(TOPICS[key].word)}</b> ${esc(DATES[key].ad)} ${progressBadge(key)}</span>
      </a>${resumeLink(key)}
    </li>`).join("");
}

/** /learn/'s cards: every topic with its picture. */
export function topicGridHtml(prefix: string): string {
  return learnTopics().map((key) => {
    const has = topicHas(key);
    return `
    <li class="topic-card" data-topic="${key}" data-group="${TOPIC_GROUP[key] ?? "systems"}" data-has-play="${Boolean(playground(key))}" style="--accent:${topicAccent(key)}">
      <a class="topic-hub" href="${prefix}learn/${key}/">
        <span class="topic-art">
          <img src="${screenUrl(key, prefix)}" alt="" width="480" height="270" loading="lazy">
        </span>
        <span class="topic-name"><img class="topic-logo" src="${topicIcon(key, prefix)}" alt="" width="24" height="24"><b>${esc(TOPICS[key].word)}</b>${progressBadge(key)}</span>
        <span class="topic-tag">${esc(TOPICS[key].tagline)}</span>
        <span class="topic-meta">${has.length ? has.join(" · ") : "Coming soon"}</span>
      </a>${resumeLink(key)}
    </li>`;
  }).join("");
}

/** /learn/: every topic, matching the home page's opening picker. */
export function buildLearnIndex(_posts: Post[], prefix: string): string {
  const topics = learnTopics();
  const playCount = topics.filter((key) => Boolean(playground(key))).length;
  for (const key of topics) {
    const hasPlay = Boolean(playground(key));
    if (hasPlay !== PLAYGROUND_TOPICS.has(key)) {
      throw new Error(`site/static/social/bar.ts: PLAYGROUND_TOPICS is out of step with content/try/ for "${key}"`);
    }
  }
  const body = `
<section class="section page-head">
  <h1>What do you want to learn?</h1>
  <p class="lede">They’re all here, and they’ve all scrubbed up. Pick a subject to start with a free pixel-art game, step-by-step written lessons, a 3-minute quiz, and one-minute lessons. ${playCount} topics also have a live code editor, right in your browser.</p>
  <div class="topic-filter-wrap">
    ${topicFilterHtml("learn-topic-filter")}
    <ul class="topic-grid">${topicGridHtml(prefix)}
    </ul>
  </div>
  <p class="fine learn-search-hint">Looking for a specific concept like <code>LEFT JOIN</code>, <code>flex-wrap</code> or <code>git revert</code>? <a href="${prefix}search/">Search the whole site →</a></p>
</section>

<section class="section" aria-labelledby="learn-club-h">
  <div class="club-end">
    <div>
      <h2 id="learn-club-h">Hear when there’s a new game</h2>
      <p class="lede">The Dunder Club is an occasional email, sent when something new is ready to play. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "learn")}</div>
  </div>
</section>`;
  return page("Topics", body, prefix, {
    description: LEARN_DESC, path: "learn/", active: "learn/", ...SITE_PAGE, social: true,
    scripts: `<script src="${prefix}static/lesson-check.js" defer></script>`,
    fullTitle: "Learn to code by topic: Python, JavaScript, Rust, Git, SQL, MCP and more · Dunder Quest",
  });
}

/** /learn/<topic>/: guided paths into a topic's game, playground, written lessons, quiz, Shorts and posts. */
export function buildLearnTopic(key: TopicKey, posts: Post[], prefix: string): string {
  const all = gather(key, posts);
  const title = topicTitle(key);
  const lead = all.games.length ? GAMES[all.games[0]] : null;
  const accent = topicAccent(key);
  const word = TOPICS[key].word;

  const leadVideo = all.videos[0] ?? null;
  // The first way in gets the topic's painting; the rest are listed beside it.
  const picture = `<span class="learn-picture"><img src="${screenUrl(key, prefix)}" alt="" width="960" height="540" fetchpriority="high"></span>`;
  const pathItems = [
    lead ? `<li class="learn-path learn-path-main">
      <span class="learn-path-kick">Start from scratch</span>
      <b>Play ${esc(lead.name)}</b>
      <p>${lead.levels.length} ${esc(lead.unit[1])} · Learn ${esc(TOPICS[key].name)} step by step in your browser.</p>
      <div class="learn-path-act">
        <a class="btn btn-small" href="${prefix}${lead.play.slice(1)}">Play now</a>
        <a class="learn-path-link" href="${gamePage(all.games[0], prefix)}">About the game →</a>
      </div>
    </li>` : "",
    leadVideo ? `<li class="learn-path${lead ? "" : " learn-path-main"}">
      <span class="learn-path-kick">Watch the course</span>
      <b>${all.videos.length === 1 ? `${esc(leadVideo.duration)} video lesson` : `${all.videos.length}-episode video course`}</b>
      <p>${esc(leadVideo.series)} · ${esc(leadVideo.title)}</p>
      <div class="learn-path-act">
        <a class="btn btn-small" href="#learn-video">Watch now ↓</a>
        <a class="learn-path-link" href="https://www.youtube.com/watch?v=${leadVideo.youtube.video}" target="_blank" rel="noopener">YouTube ↗</a>
      </div>
    </li>` : "",
    all.lessons ? `<li class="learn-path${lead || leadVideo ? "" : " learn-path-main"}">
      <span class="learn-path-kick">${lead || leadVideo ? "Read the lessons" : "Start from scratch"}</span>
      <b>${count(all.lessons.lessons.length, "step-by-step lesson", "step-by-step lessons")}</b>
      <p data-course-summary>Work through short examples and test your predictions with quick checks.</p>
      <div class="learn-path-act">
        <a class="btn btn-small" data-course-start href="${topicLessonUrl(key, all.lessons.lessons[0].slug, prefix)}">Start Lesson 1</a>
        <a class="learn-path-link" href="#learn-lessons">Browse syllabus ↓</a>
      </div>
    </li>` : "",
    key === "databases" ? `<li class="learn-path">
      <span class="learn-path-kick">SQL practice track</span>
      <b>Learn to query a database</b>
      <p>Solve cases in Just One More JOIN, watch SQL Shorts or take the quiz.</p>
      <div class="learn-path-act">
        <a class="btn btn-small" href="${prefix}learn/sql/">Explore SQL</a>
        <a class="learn-path-link" href="${prefix}learn/sql/#try">Open SQL playground →</a>
      </div>
    </li>` : "",
    all.play ? `<li class="learn-path${lead || leadVideo || all.lessons ? "" : " learn-path-main"}">
      <span class="learn-path-kick">Experiment with code</span>
      <b>Live ${esc(word)} playground</b>
      <p>Run real ${esc(word)} right on this page with zero setup.</p>
      <div class="learn-path-act"><a class="btn btn-small btn-ghost" href="#try">Open playground ↓</a></div>
    </li>` : "",
    all.quiz.length ? `<li class="learn-path${!lead && !leadVideo && !all.lessons && !all.play ? " learn-path-main" : ""}">
      <span class="learn-path-kick">Test what you know</span>
      <b>Take the 3-minute quiz</b>
      <p>10 real-tool-verified questions with instant explanations.</p>
      <div class="learn-path-act"><a class="btn btn-small btn-ghost" href="${prefix}quiz/${key}/">Start quiz →</a></div>
    </li>` : "",
    all.shorts.length ? `<li class="learn-path${!lead && !leadVideo && !all.lessons && !all.play && !all.quiz.length ? " learn-path-main" : ""}">
      <span class="learn-path-kick">Only have a minute?</span>
      <b>${count(all.shorts.length, "one-minute Short", "one-minute Shorts")}</b>
      <p>Beginner to advanced: the trap first, then the fix, with copyable code.</p>
      <div class="learn-path-act"><a class="btn btn-small btn-ghost" href="#learn-shorts">Browse Shorts ↓</a></div>
    </li>` : "",
  ].filter(Boolean);

  if (!pathItems.length) {
    pathItems.push(`<li class="learn-path learn-path-main">
      <span class="learn-path-kick">Coming soon</span>
      <b>First ${esc(word)} lessons are on the way</b>
      <p>We're building out ${esc(TOPICS[key].name)} — covering ${esc(TOPICS[key].tagline.toLowerCase())}, verified against the real tools just like every other topic on Dunder Quest.</p>
      <div class="learn-path-act">
        <a class="btn btn-small" href="#learn-topic-club-h">Get notified</a>
        <a class="learn-path-link" href="${prefix}feedback/">Suggest what to cover →</a>
      </div>
    </li>`);
  }
  const paths = pathItems.join("").replace(/(<li class="learn-path learn-path-main">)/, (li) => li + picture);

  const jumpLinks = [
    all.play ? { href: "#try", label: "Playground" } : null,
    all.games.length ? { href: "#learn-games", label: all.games.length === 1 ? "Game" : `Games (${all.games.length})` } : null,
    all.videos.length ? { href: "#learn-video", label: all.videos.length === 1 ? "Video" : `Videos (${all.videos.length})` } : null,
    all.shorts.length ? { href: "#learn-shorts", label: `Shorts (${all.shorts.length})` } : null,
    all.lessons ? { href: "#learn-lessons", label: `Lessons (${all.lessons.lessons.length})` } : null,
    all.posts.length ? { href: "#learn-posts", label: `Blog (${all.posts.length})` } : null,
  ].filter((x): x is { href: string; label: string } => Boolean(x));
  const jumpNav = jumpLinks.length >= 3
    ? `<nav class="learn-jump" aria-label="Jump to section"><span>On this page</span><ul>${jumpLinks.map((j) => `<li><a href="${j.href}">${esc(j.label)}</a></li>`).join("")}</ul></nav>`
    : "";

  const chapterSeconds = (at: string) => {
    const [m, s] = at.split(":").map(Number);
    return (m || 0) * 60 + (s || 0);
  };
  const isMultiVideo = all.videos.length > 1;
  const videoCard = (v: TopicVideo) => {
    const vid = v.youtube.video;
    const chapters = v.chapters.map((ch) => {
      const t = chapterSeconds(ch.at);
      return `<li><a href="https://www.youtube.com/watch?v=${vid}&amp;t=${t}s" target="_blank" rel="noopener"><code>${esc(ch.at)}</code><span>${esc(ch.title)}</span></a></li>`;
    }).join("");
    const epLabel = v.episode ? `Episode ${v.episode} · ` : "";
    const chapterBlock = isMultiVideo
      ? `<details class="video-chapters-fold"><summary>${count(v.chapters.length, "chapter", "chapters")}</summary><ol class="video-chapters">${chapters}</ol></details>`
      : `<ol class="video-chapters">${chapters}</ol>`;
    return `
    <article class="video-lesson" id="${esc(v.slug)}">
      <div class="video-lesson-head">
        <span class="video-lesson-meta">${esc(v.series)} · ${epLabel}${esc(v.duration)}</span>
        <h3>${esc(v.title)}</h3>
      </div>
      ${trailerPlayer(vid, `${prefix}static/img/${v.thumbnail}`, v.thumbnailAlt, v.title)}
      <p class="video-lesson-summary">${esc(v.summary)}</p>
      ${chapterBlock}
      <div class="cta"><a class="btn btn-small btn-ghost" href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">Watch on YouTube ↗</a></div>
    </article>`;
  };

  const gameCard = (game: GameKey) => {
    const def = GAMES[game];
    const topics = def.levels.map((l) => `<li>${esc(l.lesson)}</li>`).join("");
    return `
    <li class="learn-game" style="--accent:${def.accent}">
      <a class="post-art" href="${gamePage(game, prefix)}" tabindex="-1" aria-hidden="true"><img src="${prefix}static/img/og/${def.og}" alt="" width="1200" height="630" loading="lazy"></a>
      <div>
        <h3><a href="${gamePage(game, prefix)}">${esc(def.name)}</a></h3>
        <p>${def.home.hook}</p>
        <ol class="learn-curriculum">${topics}</ol>
        <div class="cta"><a class="btn" href="${prefix}${def.play.slice(1)}">Play ${esc(def.name)}</a><a class="btn btn-ghost" href="${gamePage(game, prefix)}">${esc(def.home.more)}</a></div>
      </div>
    </li>`;
  };
  const shorts = all.shorts.map((s) => shortCard(s, prefix)).join("");
  const section = (id: string, heading: string, inner: string) => `
<section class="section" id="learn-${id}" aria-labelledby="learn-${id}-h">
  <h2 id="learn-${id}-h">${heading}</h2>${inner}
</section>`;
  const otherTopics = learnTopics().filter((other) => other !== key).map((other) => {
    return `<li><a href="${prefix}learn/${other}/" data-topic="${other}" style="--accent:${topicAccent(other)}">${esc(TOPICS[other].word)}</a></li>`;
  }).join("");
  const videoSection = all.videos.length
    ? section("video", isMultiVideo ? `${word} video course (${all.videos.length} episodes)` : `Watch the ${word} walkthrough`, `
  <div class="video-lessons${isMultiVideo ? " video-lessons-multi" : ""}">${all.videos.map(videoCard).join("")}
  </div>`)
    : "";
  const gameGuides = key === "python" ? `
  <div class="cta"><a class="btn btn-small" href="${prefix}lessons/">Read the six Dunder Quest stages</a><a class="btn btn-small btn-ghost" href="${prefix}guide/">How to play Dunder Quest</a></div>` : "";
  const writtenLessons = all.lessons
    ? section("lessons", `${count(all.lessons.lessons.length, `${word} lesson`, `${word} lessons`)}, beginner to advanced`, topicLessonsListHtml(key, all.lessons, accent, prefix) + gameGuides)
    : "";
  const ldDesc = all.games.length
    ? `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, free in your browser.`
    : all.lessons
      ? `Learn ${TOPICS[key].name} with ${count(all.lessons.lessons.length, "step-by-step lesson", "step-by-step lessons")} and interactive checks — free in your browser.`
      : `Learn ${TOPICS[key].name}: ${TOPICS[key].tagline} — free in your browser on Dunder Quest.`;
  const ldBlocks = [
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: `Learn ${TOPICS[key].name}`,
      url: `${SITE_URL}learn/${key}/`,
      description: ldDesc,
      isAccessibleForFree: true,
      inLanguage: "en",
      educationalUse: "practice",
      provider: { "@type": "Organization", name: "Dunder Quest", url: SITE_URL },
    }),
    ...all.videos.map((v) => JSON.stringify({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: v.title,
      description: v.summary,
      thumbnailUrl: `${SITE_URL}static/img/${v.thumbnail}`,
      uploadDate: v.youtube.published,
      duration: v.durationIso,
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtube.video}`,
      contentUrl: `https://www.youtube.com/watch?v=${v.youtube.video}`,
    })),
  ].map((raw) => `<script type="application/ld+json">${raw.replace(/</g, "\\u003c")}</script>`).join("\n");
  const body = `
<section class="section page-head learn" data-topic="${key}" style="--accent:${accent}">
  <p class="learn-back"><a href="${prefix}learn/">All topics</a>${key === "sql" ? ` / <a href="${prefix}learn/databases/">Databases</a>` : ""}</p>
  <div class="learn-top">
    <div>
      <h1 class="learn-head"><img class="topic-logo" src="${topicIcon(key, prefix)}" alt="" width="48" height="48">Learn ${esc(TOPICS[key].name)}</h1>
      <p class="lede">${esc(TOPICS[key].tagline)}. Free in your browser, no sign-up.</p>
    </div>
    <div class="learn-hello">
      <p>${DATES[key].hello}</p>
      <span style="--wall:${DATES[key].wall};--glow:${DATES[key].glow}"><img src="${portraitUrl(key, prefix)}" alt="" height="96"></span>
    </div>
  </div>
  <ul class="learn-paths" style="--rows:${Math.max(1, pathItems.length - 1)}">${paths}</ul>
  ${jumpNav}
</section>
${all.play ? playgroundSection(all.play, prefix) : ""}
${all.games.length ? section("games", all.games.length === 1 ? "What the game teaches" : "What the games teach", `
  <ul class="learn-games">${all.games.map(gameCard).join("")}
  </ul>`) : ""}
${videoSection}
${shorts ? section("shorts", "One-minute lessons", `
  <p class="lede">Ordered from fundamentals to deep cuts. Pick a skill level or jump straight into any lesson.</p>
  <div class="shorts-filter-wrap">
    ${shortLevelFilter(all.shorts)}
    <ul class="shorts-home">${shorts}
    </ul>
  </div>
  <div class="cta"><a class="btn btn-small btn-ghost" href="${prefix}shorts/${key}/">All ${all.shorts.length} ${esc(word)} Shorts with code →</a></div>`) : ""}
${writtenLessons}
${all.posts.length ? section("posts", "From the blog", `
  <ul class="posts">${all.posts.map((post) => postCard(post, prefix, "h3")).join("")}
  </ul>`) : ""}
<section class="section" aria-labelledby="learn-more-h">
  <h2 id="learn-more-h">Pick another topic</h2>
  <ul class="chips">${otherTopics}</ul>
</section>
<section class="section" aria-labelledby="learn-topic-club-h">
  <div class="club-end">
    <div>
      <h2 id="learn-topic-club-h">Hear when there’s a new game</h2>
      <p class="lede">The Dunder Club is an occasional email, sent when something new is ready to play. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, `learn-${key}`)}</div>
  </div>
</section>`;
  const pageDesc = all.games.length
    ? `Learn ${TOPICS[key].name} with ${all.games.map((g) => GAMES[g].name).join(" and ")}, a free game in your browser, plus a quiz and one-minute lessons.`
    : all.lessons
      ? `Learn ${TOPICS[key].name} (${TOPICS[key].tagline}) with ${count(all.lessons.lessons.length, "step-by-step lesson", "step-by-step lessons")} and quick checks — free in your browser, no sign-up.`
      : `Learn ${TOPICS[key].name} (${TOPICS[key].tagline}) on Dunder Quest — free in your browser, no sign-up.`;
  const pageTitle = all.games.length
    ? `Learn ${title}: a free game, quiz and one-minute lessons · Dunder Quest`
    : all.lessons
      ? `Learn ${title}: ${count(all.lessons.lessons.length, "step-by-step lesson", "step-by-step lessons")} · Dunder Quest`
      : `Learn ${title} · Dunder Quest`;
  const scripts = [
    all.play ? `<script src="${prefix}static/try.js" defer></script>` : "",
    all.videos.length ? `<script src="${prefix}static/trailer.js" defer></script>` : "",
    all.lessons ? `<script src="${prefix}static/lesson-check.js" defer></script>` : "",
  ].filter(Boolean).join("\n");
  return page(`Learn ${title}`, body, prefix, {
    description: pageDesc,
    path: `learn/${key}/`, active: "learn/", ...SITE_PAGE, social: true, head: ldBlocks,
    ...(lead ? { image: lead.og, imageAlt: lead.ogAlt } : {}),
    fullTitle: pageTitle,
    scripts,
  });
}
