// The blog at /blog/: a page for each post in content/blog/, the index and the
// RSS feed. The posts are the Dunder Club's newsletter too (deploy/src/post.ts).

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gamePage } from "../static/social/bar.ts";
import { clubJoinHtml } from "../static/social/club_button.ts";
import { GAMES, type GameDef, type GameKey } from "../static/social/games.ts";
import { KINDS, type Post, type PostKind, longDate, postLinks, readPost, renderHtml, sortPosts } from "../../deploy/src/post.ts";
import { ROOT, SITE_PAGE, SITE_URL, esc, page, read } from "../lib.ts";
import { type TopicKey, isTopic } from "../../content/topics.ts";

// ---- The blog ----
//
// content/blog/*.md, one post a file (deploy/src/post.ts says how they're
// written). The Dunder Club's newsletter is these posts, mailed: the admin
// area's editor (stats/src/routes/club.tsx) starts from one, and mail.ts
// draws it with the same parser this does, so the two can't drift apart.

export const BLOG = join(ROOT, "content", "blog");
export const BLOG_DESC = "The Dunder Quest blog: each new game when it's ready, and the things we tried that didn't work. It's the Dunder Club's newsletter too.";
/** The blog's feed, for a page's <head>. */
export const feedLink = (prefix: string) => `<link rel="alternate" type="application/rss+xml" title="The Dunder Quest blog" href="${prefix}blog/feed.xml">`;

/** Every post, newest first. A post that names a game must name a real one, and its topics real ones (content/topics.json). */
export function loadPosts(): Post[] {
  const files = readdirSync(BLOG).filter((f) => f.endsWith(".md")).sort();
  const posts = files.map((f) => readPost(f, read(join(BLOG, f))));
  const seen = new Set<string>();
  for (const post of posts) {
    if (post.game && !(post.game in GAMES)) throw new Error(`content/blog: "${post.slug}" names a game that isn't in games.ts: ${post.game}`);
    for (const topic of post.topics) {
      if (!isTopic(topic)) throw new Error(`content/blog: "${post.slug}" names a topic that isn't in content/topics.json: ${topic}`);
      if (post.game && GAMES[post.game as GameKey].topic === topic) throw new Error(`content/blog: "${post.slug}" lists ${topic} in "topics", but its game teaches that already`);
    }
    if (seen.has(post.slug)) throw new Error(`content/blog: two posts are called "${post.slug}"`);
    seen.add(post.slug);
  }
  return sortPosts(posts);
}

export const postGame = (post: Post): GameDef | null => (post.game ? GAMES[post.game as GameKey] : null);
/** What a post is about: its game's topic, then the others it names. */
export const postTopics = (post: Post): TopicKey[] =>
  [...(post.game ? [GAMES[post.game as GameKey].topic] : []), ...post.topics] as TopicKey[];
export const postUrl = (post: Post, prefix: string) => `${prefix}blog/${post.slug}/`;
export const postDate = (post: Post) => `<time datetime="${post.date}">${longDate(post.date)}</time>`;

/** A post's art: its game's card, or a slate with what kind of post it is. */
export function postArt(post: Post, prefix: string): string {
  const game = postGame(post);
  if (game) return `<img src="${prefix}static/img/og/${game.og}" alt="" width="1200" height="630" loading="lazy">`;
  return `<span class="post-slate post-slate-${post.kind}" aria-hidden="true"><b>${esc(KINDS[post.kind])}</b><i>${esc(longDate(post.date))}</i></span>`;
}

/** A post on the index and the home page: its art, what it is, its title and its summary. */
export function postCard(post: Post, prefix: string, heading = "h2"): string {
  const game = postGame(post);
  return `
    <li class="post-card" data-kind="${post.kind}"${game ? ` style="--accent:${game.accent}"` : ""}>
      <a class="post-art" href="${postUrl(post, prefix)}" tabindex="-1" aria-hidden="true">${postArt(post, prefix)}</a>
      <div class="post-copy">
        <p class="post-kick"><span class="post-kind post-kind-${post.kind}">${esc(KINDS[post.kind])}</span>${postDate(post)}</p>
        <${heading}><a href="${postUrl(post, prefix)}">${esc(post.title)}</a></${heading}>
        <p>${esc(post.summary)}</p>
      </div>
    </li>`;
}

/** /blog/: every post, newest first, with a filter by kind that needs no script (`.blog:has(...)` in style.css). */
export function buildBlogIndex(posts: Post[], prefix: string): string {
  const kinds = (Object.keys(KINDS) as PostKind[]).filter((kind) => posts.some((p) => p.kind === kind));
  const plural: Record<PostKind, string> = { news: "New games", tried: "Things we tried", notes: "Behind the scenes" };
  const filter = [["all", "Everything"], ...kinds.map((kind) => [kind, plural[kind]])].map(([value, label], i) =>
    `<label><input type="radio" name="kind" value="${value}"${i ? "" : " checked"}><span>${label}</span></label>`).join("");
  const body = `
<section class="section page-head blog">
  <p class="kicker">The blog</p>
  <h1>New games, and the things we tried</h1>
  <p class="lede">Each new game when it's ready to play, and what happened on the way, the ideas that didn't make it included. It's the Dunder Club's newsletter too, so <a href="${prefix}club/?from=blog">join the club</a> and each post comes to you.</p>
  <form class="post-filter" aria-label="Show">${filter}</form>
  <ul class="posts">${posts.map((post) => postCard(post, prefix)).join("")}
  </ul>
  <p class="fine">The blog began in December 2026. Posts dated before that were written then, and dated for when the thing happened. There's a <a href="${prefix}blog/feed.xml">feed</a> for readers that take one.</p>
</section>

<section class="section" aria-labelledby="blog-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="blog-club-h">Get the next post by email</h2>
      <p class="lede">The club's newsletter is this blog: a post when a new game is ready, and now and then the story of something we tried. Nothing else, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "blog")}</div>
  </div>
</section>`;
  return page("Blog", body, prefix, {
    description: BLOG_DESC, path: "blog/", ...SITE_PAGE, active: "blog/", social: true, head: feedLink(prefix),
  });
}

/** /blog/<slug>/: one post, with the game it's about, the club's invitation, and the posts either side of it. */
export function buildBlogPost(post: Post, posts: Post[], prefix: string): string {
  const game = postGame(post);
  const at = posts.indexOf(post);
  const newer = posts[at - 1], older = posts[at + 1];
  const hero = game ? `
  <a class="post-hero" href="${gamePage(post.game as GameKey, prefix)}"><img src="${prefix}static/img/og/${game.og}" alt="${esc(GAMES[post.game as GameKey].ogAlt)}" width="1200" height="630"></a>` : "";
  const play = game ? `
  <div class="cta post-play"><a class="btn" href="${prefix}${game.play.slice(1)}">Play ${esc(game.name)}</a><a class="btn btn-ghost" href="${gamePage(post.game as GameKey, prefix)}">${GAMES[post.game as GameKey].home.more}</a><a class="btn btn-ghost" href="${prefix}learn/${game.topic}/">Learn ${esc(game.lang)} hub</a></div>` : "";
  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    url: `${SITE_URL}blog/${post.slug}/`,
    image: `${SITE_URL}static/img/og/${game ? game.og : "home.png"}`,
    publisher: { "@type": "Organization", name: "Dunder Quest", url: SITE_URL },
  }).replace(/</g, "\\u003c")}</script>`;
  const beside = (p: Post | undefined, label: string, cls: string) => (p
    ? `<a class="${cls}" href="${postUrl(p, prefix)}"><span>${label}</span><b>${esc(p.title)}</b></a>` : "<span></span>");
  const url = (href: string) => (href.startsWith("/") ? prefix + href.slice(1) : href);
  const body = `
<article class="section page-head post post-${post.kind}"${game ? ` style="--accent:${game.accent}"` : ""}>
  <p class="post-kick"><a class="post-kind post-kind-${post.kind}" href="${prefix}blog/">${esc(KINDS[post.kind])}</a>${postDate(post)}</p>
  <h1>${esc(post.title)}</h1>
  <p class="lede">${esc(post.summary)}</p>${hero}
  <div class="post-body">
${renderHtml(post.body, { url })}
  </div>${play}
</article>

<section class="section post-after" aria-labelledby="post-club-h">
  <div class="club-end">
    <div>
      <p class="kicker">Dunder Club</p>
      <h2 id="post-club-h">Get the next one by email</h2>
      <p class="lede">The club's newsletter is this blog: a post when a new game is ready, and now and then the story of something we tried. Nothing else, and one click to leave.</p>
    </div>
    <div class="club-end-join">${clubJoinHtml(`${prefix}club/`, "blog-post")}</div>
  </div>
  <nav class="post-nav" aria-label="More posts">
    ${beside(older, "← Before this", "post-older")}
    ${beside(newer, "After this →", "post-newer")}
  </nav>
  <p class="post-all"><a href="${prefix}blog/">Every post</a></p>
</section>`;
  return page(post.title, body, prefix, {
    description: post.summary, path: `blog/${post.slug}/`, ...SITE_PAGE, active: "blog/", social: true, head: `${feedLink(prefix)}\n${ld}`,
    fullTitle: `${post.title} · Dunder Quest blog`,
    ...(game ? { image: game.og, imageAlt: GAMES[post.game as GameKey].ogAlt } : {}),
  });
}

/** /blog/feed.xml: every post in full, as RSS, with whole addresses. */
export function buildBlogFeed(posts: Post[]): string {
  const url = (href: string) => (href.startsWith("/") ? SITE_URL + href.slice(1) : href);
  const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const items = posts.map((post) => `  <item>
    <title>${xml(post.title)}</title>
    <link>${SITE_URL}blog/${post.slug}/</link>
    <guid isPermaLink="true">${SITE_URL}blog/${post.slug}/</guid>
    <pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate>
    <category>${xml(KINDS[post.kind])}</category>
    <description>${xml(post.summary)}</description>
    <content:encoded><![CDATA[${renderHtml(post.body, { url }).replace(/]]>/g, "]]]]><![CDATA[>")}]]></content:encoded>
  </item>`).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>The Dunder Quest blog</title>
  <link>${SITE_URL}blog/</link>
  <atom:link href="${SITE_URL}blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>${xml(BLOG_DESC)}</description>
  <language>en</language>
${items}
</channel>
</rss>
`;
}

/** Fails the build if a post links to a page or shows a picture the built site doesn't have. */
export function checkPostLinks(posts: Post[], out: string): void {
  const plays = new Set(Object.values(GAMES).map((game) => game.play));
  for (const post of posts) {
    for (const href of postLinks(post.body)) {
      if (!href.startsWith("/")) continue;
      const path = href.split(/[?#]/)[0];
      if (plays.has(path)) continue; // the games themselves are exported into the site after this (scripts/export_web.sh)
      const file = join(out, path.endsWith("/") ? `${path}index.html` : path);
      if (!existsSync(file)) throw new Error(`content/blog: "${post.slug}" links to ${href}, which the site doesn't have`);
    }
  }
}
