// The topic pages: /learn/, and /learn/<topic>/ for each topic in
// content/topics.json, gathering everything on the site that teaches it: its
// videos first, ready to play, then its live playground, its written lessons,
// its quiz and the blog posts that discuss it (docs/decisions/content-by-topic.md).
// Nothing here is written by hand: a new video, lesson or post shows up by itself.
// The games aren't linked (docs/decisions/site-design.md).

import { PLAYGROUND_TOPICS, orderedTopics, topicIcon } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, RELEASED } from "../static/social/games.ts";
import { type Post } from "../../deploy/src/post.ts";
import { TOPICS, type TopicKey, topicTitle } from "../../content/topics.ts";
import { SITE_PAGE, SITE_URL, esc, page } from "../lib.ts";
import { postCard, postTopics } from "./blog.ts";
import { allQuizzes } from "./quiz.ts";
import { allShorts, shortCard, shortLevelFilter, shortQueue, sortShortsByLevel } from "./shorts.ts";
import { topicLessons } from "../../content/lessons/lessons.ts";
import { courseData, topicLessonUrl, topicLessonsListHtml } from "./lessons.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { playground } from "../../content/try/try.ts";
import { playgroundSection } from "./try.ts";
import { DATES, FIRST_DATE, type Profile, portraitUrl } from "./dates.ts";
import { screenUrl } from "./screens.ts";
import { courseQueue, pop, runtime, watchSection } from "./watch.ts";

const joinTopicNames = (keys: TopicKey[]) => {
  const names = keys.map((key) => TOPICS[key].name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : (names[0] ?? "");
};

export const LEARN_DESC = `Learn ${joinTopicNames(orderedTopics())}: each topic's videos, written lessons, live playground and quiz in one place, free.`;

/** Every topic in display order: those with a video course first. */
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
  return {
    videos: topicVideos(key),
    lessons: topicLessons(key),
    quiz: allQuizzes().filter((quiz) => quiz.key === key),
    play: playground(key),
    shorts: sortShortsByLevel(allShorts().filter((s) => s.topic === key)),
    // Not the posts about a game: the site doesn't send people to those.
    posts: posts.filter((post) => !post.game && postTopics(post).includes(key)),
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
  blood: "systems",
  ai: "ai",
  mcp: "ai",
};

/** Pure-CSS filter bar paired with `.topic-filter-wrap` in style.css. */
export function topicFilterHtml(name: string): string {
  const topics = learnTopics();
  const playCount = topics.filter((k) => Boolean(playground(k))).length;
  const courses = topics.filter((k) => topicVideos(k).length > 0).length;
  const options: [string, string][] = [
    ["all", `All topics (${topics.length})`],
    ["course", `Video course (${courses})`],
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

/** What a topic has to watch, which goes on its picture: "5 videos", or "8 Shorts". */
export function topicWatch(key: TopicKey): string {
  const videos = topicVideos(key).length;
  if (videos) return count(videos, "video", "videos");
  const shorts = allShorts().filter((s) => s.topic === key).length;
  return shorts ? count(shorts, "Short", "Shorts") : "";
}

/** What else a topic has, for its card: "13 lessons", "Quiz". */
export function topicHas(key: TopicKey): string[] {
  const shorts = allShorts().filter((s) => s.topic === key).length;
  const lessons = topicLessons(key)?.lessons.length ?? 0;
  return [
    topicVideos(key).length && shorts ? count(shorts, "Short", "Shorts") : "",
    lessons ? count(lessons, "lesson", "lessons") : "",
    playground(key) ? "Live editor" : "",
    allQuizzes().some((q) => q.key === key) ? "Quiz" : "",
  ].filter(Boolean);
}

/** What a topic shows first: its course from episode 1, or its Shorts from the easiest. Null if there's nothing to watch yet. */
export function firstWatch(key: TopicKey, prefix: string): { href: string; attrs: string; label: string; line: string } | null {
  const videos = topicVideos(key);
  if (videos.length) {
    return {
      href: `https://www.youtube.com/watch?v=${videos[0].youtube.video}`, attrs: pop(courseQueue(videos, prefix)),
      label: videos.length > 1 ? "Watch episode 1" : "Watch the video", line: `${videos[0].series}. ${runtime(videos)}.`,
    };
  }
  const shorts = sortShortsByLevel(allShorts().filter((s) => s.topic === key));
  if (!shorts.length) return null;
  return {
    href: `https://www.youtube.com/shorts/${shorts[0].video}`, attrs: pop(shortQueue(shorts, prefix)),
    label: "Watch the first one", line: `${count(shorts.length, "video", "videos")}, a minute each. First: ${shorts[0].title}`,
  };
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
/** The home page's speed dating: a profile card per topic, one showing at a time
 * (static/dates.ts). Without a script the first one shows, and its button goes to its page. */
export function dateCardsHtml(prefix: string): string {
  const topics = learnTopics();
  return [FIRST_DATE, ...topics.filter((key) => key !== FIRST_DATE)].map((key, i) => {
    const { wall, glow, bio, likes, flag, hello, tall }: Profile = DATES[key];
    const word = esc(TOPICS[key].word);
    const hub = `${prefix}learn/${key}/`;
    const watch = firstWatch(key, prefix);
    return `
    <article class="date-card" data-date="${key}" data-word="${word}" data-hello="${esc(hello)}" aria-labelledby="date-${key}"${i ? " hidden" : ""}>
      <div class="date-photo" style="--wall:${wall};--glow:${glow}">
        <img src="${portraitUrl(key, prefix)}" alt="" height="300" draggable="false"${tall ? ` style="height:${tall}px"` : ""}${i ? ' loading="lazy"' : ""}>
        <span class="date-match" aria-hidden="true">It’s a match!</span>
        <span class="date-stamp date-stamp-yes" aria-hidden="true">Go on, then</span>
        <span class="date-stamp date-stamp-no" aria-hidden="true">Not my type</span>
      </div>
      <div class="date-bio">
        <h2 id="date-${key}">${word}</h2>
        <div class="date-before">
          <p class="date-line">${bio}</p>
          <dl><dt>Likes</dt><dd>${likes}</dd><dt>Red flag</dt><dd>${flag}</dd></dl>
          <div class="date-act"><button class="btn btn-ghost" type="button" data-date-no hidden>Not my type</button><a class="btn" href="${hub}" data-date-yes>Go on, then</a></div>
        </div>
        <div class="date-after" hidden>
          <p class="date-line">${watch ? esc(watch.line) : `${esc(TOPICS[key].tagline)}.`}</p>
          ${topicHas(key).length ? `<p>Also: ${topicHas(key).join(" · ")}</p>` : "<p></p>"}
          ${watch ? `<a class="btn btn-play" href="${watch.href}" ${watch.attrs} data-date-go>${watch.label}</a>` : `<a class="btn" href="${hub}" data-date-go>Learn ${word}</a>`}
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
        <span><b>${esc(TOPICS[key].word)}</b> ${esc(DATES[key].ad)}${topicWatch(key) ? ` <i class="has-vid">${topicWatch(key)}</i>` : ""}</span>
      </a>${resumeLink(key)}
    </li>`).join("");
}

/** /learn/'s cards: every topic with its picture. */
export function topicGridHtml(prefix: string): string {
  return learnTopics().map((key) => {
    const has = topicHas(key);
    return `
    <li class="topic-card" data-topic="${key}" data-group="${TOPIC_GROUP[key] ?? "systems"}" data-has-play="${Boolean(playground(key))}" data-has-course="${topicVideos(key).length > 0}" style="--accent:${topicAccent(key)}">
      <a class="topic-hub" href="${prefix}learn/${key}/">
        <span class="topic-art">
          <img src="${screenUrl(key, prefix)}" alt="" width="480" height="270" loading="lazy">
          ${topicWatch(key) ? `<i class="has-vid">${topicWatch(key)}</i>` : ""}
        </span>
        <span class="topic-name"><img class="topic-logo" src="${topicIcon(key, prefix)}" alt="" width="24" height="24"><b>${esc(TOPICS[key].word)}</b></span>
        <span class="topic-tag">${esc(TOPICS[key].tagline)}</span>
        <span class="topic-meta">${has.length ? has.join(" · ") : topicWatch(key) ? "" : "Coming soon"}</span>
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
  <p class="lede">They’re all here, and they’ve all scrubbed up. Every one of them has videos: a proper course, or a stack of one-minute lessons. Most have a quiz, some have written lessons, and ${playCount} have a code editor on the page.</p>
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
      <h2 id="learn-club-h">Hear when there’s something new</h2>
      <p class="lede">The Dunder Club is an occasional email, sent when there’s something new to watch or try. Free, and one click to leave.</p>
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

/** /learn/<topic>/: the videos, ready to play, then everything else that teaches the topic, all on the one page. */
export function buildLearnTopic(key: TopicKey, posts: Post[], prefix: string): string {
  const all = gather(key, posts);
  const title = topicTitle(key);
  const accent = topicAccent(key);
  const word = TOPICS[key].word;
  const nLessons = all.lessons?.lessons.length ?? 0;

  // Everything the page has, at the top: what's to watch first, and marked as such.
  const jump = [
    all.videos.length ? ["#learn-video", count(all.videos.length, "video", "videos"), "vid"] : null,
    all.shorts.length ? ["#learn-shorts", count(all.shorts.length, "Short", "Shorts"), "vid"] : null,
    all.lessons ? ["#learn-lessons", count(nLessons, "lesson", "lessons")] : null,
    all.play ? ["#try", "Playground"] : null,
    all.quiz.length ? ["#learn-quiz", "Quiz"] : null,
    all.posts.length ? ["#learn-posts", "Blog"] : null,
  ].filter((x): x is string[] => Boolean(x));
  const jumpNav = jump.length > 1
    ? `<nav class="learn-jump" aria-label="On this page"><ul>${jump.map(([href, label, vid]) => `<li><a href="${href}"${vid ? ' class="has-vid"' : ""}>${esc(label)}</a></li>`).join("")}</ul></nav>`
    : "";

  const section = (id: string, heading: string, inner: string) => `
<section class="section" id="learn-${id}" aria-labelledby="learn-${id}-h">
  <h2 id="learn-${id}-h">${heading}</h2>${inner}
</section>`;
  const shorts = all.shorts.length ? section("shorts", `${esc(word)} in a minute`, `
  <p class="lede">${all.shorts.length === 1 ? "One video, one minute" : `${all.shorts.length} videos, a minute each`}: the trap first, then the fix. Press ${all.shorts.length === 1 ? "it" : "one"} and it plays right here.</p>
  <div class="shorts-filter-wrap">
    ${shortLevelFilter(all.shorts)}
    <ul class="shorts-home" data-yt-list>${all.shorts.map((s) => shortCard(s, prefix)).join("")}
    </ul>
  </div>
  <p><a href="${prefix}shorts/${key}/">${all.shorts.length === 1 ? "Its code" : "All their code"}, and every word that’s said →</a></p>`) : "";
  const lessons = all.lessons ? section("lessons", `${count(nLessons, `${esc(word)} lesson`, `${esc(word)} lessons`)} to read`, `
  <div class="lesson-start"><p data-course-summary>Beginner to advanced, with quick checks to test yourself.</p>
  <a class="btn" data-course-start href="${topicLessonUrl(key, all.lessons.lessons[0].slug, prefix)}">Start Lesson 1</a></div>
${topicLessonsListHtml(key, all.lessons, accent, prefix)}`) : "";
  const quiz = all.quiz.map((q) => `
<section class="section" id="learn-quiz" aria-labelledby="learn-quiz-h">
  <div class="learn-quiz">
    <img src="${prefix}static/img/${q.host.img}" alt="" loading="lazy">
    <div><h2 id="learn-quiz-h">Think you know ${esc(word)}?</h2>
    <p>${q.questions.length} questions, about three minutes, mostly on the traps. ${esc(q.host.name)} is asking.</p></div>
    <a class="btn" href="${prefix}quiz/${key}/">Take the quiz</a>
  </div>
</section>`).join("");
  const sqlTrack = key === "databases" ? `
<section class="section" aria-labelledby="learn-sql-h">
  <h2 id="learn-sql-h">Want more practice with SQL?</h2>
  <p class="lede">It has a page of its own, with one-minute videos, a quiz and <a href="${prefix}learn/sql/#try">an editor to run queries in</a>. <a href="${prefix}learn/sql/">Meet SQL →</a></p>
</section>` : "";
  const soon = jump.length ? "" : `
<section class="section"><p class="lede">Nothing here yet: the first ${esc(word)} videos and lessons are on the way. <a href="${prefix}feedback/">Tell us what to cover</a>.</p></section>`;
  const otherTopics = learnTopics().filter((other) => other !== key).map((other) => {
    return `<li><a href="${prefix}learn/${other}/" data-topic="${other}" style="--accent:${topicAccent(other)}">${esc(TOPICS[other].word)}</a></li>`;
  }).join("");

  // "5 videos, 12 lessons and a quiz": what search engines and link previews say it has.
  const has = [
    all.videos.length ? `a ${all.videos.length > 1 ? `${all.videos.length}-episode video course` : "video"}` : "",
    all.shorts.length ? count(all.shorts.length, "one-minute video", "one-minute videos") : "",
    all.lessons ? count(nLessons, "written lesson", "written lessons") : "",
    all.play ? "a live playground" : "",
    all.quiz.length ? "a quiz" : "",
  ].filter(Boolean);
  const hasText = has.length > 1 ? `${has.slice(0, -1).join(", ")} and ${has.at(-1)}` : has[0] ?? "lessons on the way";
  const description = `Learn ${TOPICS[key].name} (${TOPICS[key].tagline}) with ${hasText}. Free in your browser, no sign-up.`;
  const ldBlocks = [
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: `Learn ${TOPICS[key].name}`,
      url: `${SITE_URL}learn/${key}/`,
      description,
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
      ${jumpNav}
    </div>
    <div class="learn-hello">
      <p>${DATES[key].hello}</p>
      <span style="--wall:${DATES[key].wall};--glow:${DATES[key].glow}"><img src="${portraitUrl(key, prefix)}" alt="" height="96"></span>
    </div>
  </div>
</section>
${watchSection(key, prefix)}
${shorts}
${all.play ? playgroundSection(all.play, prefix) : ""}
${lessons}
${sqlTrack}
${quiz}
${soon}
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
      <h2 id="learn-topic-club-h">Hear when there’s something new</h2>
      <p class="lede">The Dunder Club is an occasional email, sent when there’s something new to watch or try. Free, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, `learn-${key}`)}</div>
  </div>
</section>`;
  const scripts = [
    all.play ? `<script src="${prefix}static/try.js" defer></script>` : "",
    all.videos.length || all.shorts.length ? `<script src="${prefix}static/trailer.js" defer></script>` : "",
    all.lessons ? `<script src="${prefix}static/lesson-check.js" defer></script>` : "",
  ].filter(Boolean).join("\n");
  const kinds = [all.videos.length || all.shorts.length ? "free videos" : "", all.lessons ? "lessons" : "", all.play ? "a playground" : "", all.quiz.length ? "a quiz" : ""].filter(Boolean);
  return page(`Learn ${title}`, body, prefix, {
    description,
    path: `learn/${key}/`, active: "learn/", ...SITE_PAGE, social: true, head: ldBlocks,
    image: `topics/${key}.png`, imageAlt: `Learn ${TOPICS[key].name} with Dunder Quest`,
    fullTitle: `Learn ${title}: ${kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} and ${kinds.at(-1)}` : kinds[0] ?? "coming soon"} · Dunder Quest`,
    scripts,
  });
}
