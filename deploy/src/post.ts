// A post: what the blog (site/build.ts, from content/blog/*.md) is written in.
// A post is a Markdown file with a few lines of front matter; the body is a
// small subset of Markdown, read here into blocks and drawn as the blog's
// HTML, styled by the site's CSS.
//
// The subset: paragraphs split by a blank line (a single line break inside
// one is kept), "# ", "## " and "### " headings, "- " and "1. " lists, "> "
// quotes, "---" for a rule, a fenced code block, an image alone in its
// paragraph, and inline **bold**, *italic*, `code`, [links](https://...) and
// bare https:// links. A link or an image may be a path on the site ("/grid/"),
// which the drawing turns into the address it needs.
//
// Nothing here touches a page, a file or the network, so the site build, the
// Worker and the admin area can all import it.

/** What a post is, shown as its label. */
export const KINDS = {
  news: "New game",
  tried: "Things we tried",
  notes: "Behind the scenes",
} as const;
export type PostKind = keyof typeof KINDS;

export interface Post {
  /** Its address: /blog/<slug>/. From the file's name, without the date. */
  slug: string;
  title: string;
  /** YYYY-MM-DD. */
  date: string;
  kind: PostKind;
  /** A sentence or two for the index, search engines and the feed. */
  summary: string;
  /** The game it's about, if it's about one: its art heads the post. A key of GAMES in site/static/social/games.ts. */
  game: string;
  /** The other topics it discusses, beyond its game's (`topics: rust, git` in its front matter): keys of content/topics.json. */
  topics: string[];
  body: string;
}

/** Reads a post from its file: `name` is like "2026-11-13-prince-of-versions.md". Throws, naming the file, if it isn't one. */
export function readPost(name: string, source: string): Post {
  const bad = (why: string): never => {
    throw new Error(`content/blog/${name}: ${why}`);
  };
  const file = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/.exec(name);
  if (!file) return bad("name it YYYY-MM-DD-some-slug.md");
  const text = source.replace(/\r\n?/g, "\n");
  const parts = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!parts) return bad("it must open with front matter between two --- lines");
  const meta: Record<string, string> = {};
  for (const line of parts[1].split("\n")) {
    if (!line.trim()) continue;
    const pair = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!pair) return bad(`can't read the front matter line "${line}"`);
    meta[pair[1]] = pair[2].trim();
  }
  for (const key of Object.keys(meta)) {
    if (!["title", "date", "kind", "summary", "game", "topics"].includes(key)) return bad(`unknown front matter "${key}"`);
  }
  if (!meta.title) return bad("it needs a title");
  if (!meta.summary) return bad("it needs a summary");
  if (!(meta.kind in KINDS)) return bad(`kind must be one of ${Object.keys(KINDS).join(", ")}`);
  const date = meta.date || file[1];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return bad(`"${date}" isn't a date`);
  const body = parts[2].trim();
  if (!body) return bad("it has no body");
  const topics = (meta.topics ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  if (topics.some((t) => !/^[a-z]+$/.test(t))) return bad(`topics are keys like "sql", split by commas: "${meta.topics}"`);
  if (new Set(topics).size !== topics.length) return bad("a topic is listed twice");
  return { slug: file[2], title: meta.title, date, kind: meta.kind as PostKind, summary: meta.summary, game: meta.game ?? "", topics, body };
}

/** Newest first; two of one day keep their files' order, last first. */
export function sortPosts(posts: Post[]): Post[] {
  return posts.map((post, i) => ({ post, i }))
    .sort((a, b) => (a.post.date === b.post.date ? b.i - a.i : a.post.date < b.post.date ? 1 : -1))
    .map((p) => p.post);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-11-13" as "13 November 2026". */
export function longDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// ---- Reading the body ----

export type Block =
  | { type: "p" | "h1" | "h2" | "h3" | "quote" | "code"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "img"; alt: string; src: string }
  | { type: "hr" };

const IMAGE = /^!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^\s)]+)\)$/;

export function parseBlocks(body: string): Block[] {
  const lines = body.replace(/\r\n?/g, "\n").trim().split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (!para.length) return;
    const text = para.join("\n").trim();
    para = [];
    const image = IMAGE.exec(text);
    if (image) return void blocks.push({ type: "img", alt: image[1], src: image[2] });
    const each = text.split("\n");
    if (each.every((l) => /^- /.test(l))) return void blocks.push({ type: "ul", items: each.map((l) => l.slice(2).trim()) });
    if (each.every((l) => /^\d+\. /.test(l))) return void blocks.push({ type: "ol", items: each.map((l) => l.replace(/^\d+\. /, "").trim()) });
    if (each.every((l) => /^>( |$)/.test(l))) return void blocks.push({ type: "quote", text: each.map((l) => l.slice(1).trim()).join("\n").trim() });
    if (each.length === 1) {
      const head = /^(#{1,3}) (.+)$/.exec(text);
      if (head) return void blocks.push({ type: `h${head[1].length}` as "h1" | "h2" | "h3", text: head[2].trim() });
      if (/^-{3,}$/.test(text)) return void blocks.push({ type: "hr" });
    }
    blocks.push({ type: "p", text });
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) code.push(lines[i]);
      blocks.push({ type: "code", text: code.join("\n") });
    } else if (!line.trim()) {
      flush();
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** How a drawing writes its links: `url` turns a post's link or image address into the one to print. */
export interface Draw {
  url: (href: string) => string;
}

function inline(raw: string, draw: Draw): string {
  const held: string[] = [];
  const hold = (html: string) => `\u0000${held.push(html) - 1}\u0000`;
  // Code and links first, out of the way of escaping and of each other.
  let s = raw.replace(/`([^`\n]+)`/g, (_, code: string) => hold(`<code>${escapeHtml(code)}</code>`));
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]*)\)/g, (_, label: string, url: string) =>
    hold(`<a href="${escapeHtml(draw.url(url))}">${inlineMarks(escapeHtml(label))}</a>`));
  s = escapeHtml(s)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, pre: string, url: string) => `${pre}<a href="${url}">${url}</a>`);
  s = inlineMarks(s).replace(/\n/g, "<br>");
  // A held piece can hold another (code inside a link's label), so until none are left.
  while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => held[Number(i)]);
  return s;
}

/** **bold** and *italic*, in text that's already escaped. */
function inlineMarks(s: string): string {
  return s
    .replace(/\*\*([^*\n]+(?:\*[^*\n]+)*?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\w*])/g, "$1<em>$2</em>");
}

/** A post's body as HTML: plain tags, for the site's CSS. */
export function renderHtml(body: string, draw: Draw): string {
  return parseBlocks(body).map((b) => {
    switch (b.type) {
      case "h1": case "h2": case "h3": return `<${b.type}>${inline(b.text, draw)}</${b.type}>`;
      case "p": return `<p>${inline(b.text, draw)}</p>`;
      case "quote": return `<blockquote>${inline(b.text, draw)}</blockquote>`;
      case "ul": case "ol": return `<${b.type}>${b.items.map((item) => `<li>${inline(item, draw)}</li>`).join("")}</${b.type}>`;
      case "code": return `<pre><code>${escapeHtml(b.text)}</code></pre>`;
      case "img": return `<figure><img src="${escapeHtml(draw.url(b.src))}" alt="${escapeHtml(b.alt)}" loading="lazy"></figure>`;
      case "hr": return `<hr>`;
    }
  }).join("\n");
}

/** A post's links and images, as written: for the site build to check that each one goes somewhere. */
export function postLinks(body: string): string[] {
  const out: string[] = [];
  for (const b of parseBlocks(body)) {
    if (b.type === "img") out.push(b.src);
    const texts = b.type === "ul" || b.type === "ol" ? b.items : "text" in b && b.type !== "code" ? [b.text] : [];
    for (const text of texts) {
      for (const m of text.replace(/`[^`\n]+`/g, "").matchAll(/\[[^\]]+\]\(((?:https?:\/\/|\/)[^\s)]*)\)/g)) out.push(m[1]);
    }
  }
  return out;
}
