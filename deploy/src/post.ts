// A post: what the blog (site/build.ts, from content/blog/*.md) and the Dunder
// Club's newsletter (mail.ts, sent from the admin area in stats/) are both
// written in, so one piece of writing is both. A post is a Markdown file with
// a few lines of front matter; the body is a small subset of Markdown, read
// here into blocks and drawn twice: as the blog's HTML, styled by the site's
// CSS, and as an email's, which has to carry its styles inline.
//
// The subset: paragraphs split by a blank line (a single line break inside
// one is kept), "# ", "## " and "### " headings, "- " and "1. " lists, "> "
// quotes, "---" for a rule, a fenced code block, an image alone in its
// paragraph, and inline **bold**, *italic*, `code`, [links](https://...) and
// bare https:// links. A link or an image may be a path on the site ("/grid/"),
// which each drawing turns into the address it needs.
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
  /** An email: every tag carries its own style. */
  email?: boolean;
}

const MAIL = {
  link: "color:#b8501d",
  h1: "margin:0 0 14px;font-size:26px;line-height:1.2;color:#15122a",
  h2: "margin:28px 0 8px;font-size:20px;line-height:1.3;color:#15122a",
  h3: "margin:24px 0 6px;font-size:17px;line-height:1.3;color:#15122a",
  p: "margin:0 0 16px",
  list: "margin:0 0 16px;padding:0 0 0 22px",
  quote: "margin:0 0 16px;padding:2px 0 2px 14px;border-left:3px solid #f2b544;color:#5a4f47",
  pre: "margin:0 0 16px;padding:12px 14px;background:#15122a;color:#f4e4c4;border-radius:6px;font:14px/1.5 Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere",
  code: "padding:1px 4px;background:#e9e1d3;border-radius:3px;font:0.92em Menlo,Consolas,monospace",
  img: "display:block;max-width:100%;height:auto;margin:0 0 16px;border:0;border-radius:6px",
  hr: "margin:28px 0;border:0;border-top:1px solid #ddd3c4",
};

function inline(raw: string, draw: Draw): string {
  const held: string[] = [];
  const hold = (html: string) => `\u0000${held.push(html) - 1}\u0000`;
  const st = (key: keyof typeof MAIL) => (draw.email ? ` style="${MAIL[key]}"` : "");
  // Code and links first, out of the way of escaping and of each other.
  let s = raw.replace(/`([^`\n]+)`/g, (_, code: string) => hold(`<code${st("code")}>${escapeHtml(code)}</code>`));
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]*)\)/g, (_, label: string, url: string) =>
    hold(`<a href="${escapeHtml(draw.url(url))}"${st("link")}>${inlineMarks(escapeHtml(label))}</a>`));
  s = escapeHtml(s)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, pre: string, url: string) => `${pre}<a href="${url}"${st("link")}>${url}</a>`);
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

/** A post's body as HTML: the blog's (plain tags, for the site's CSS), or an email's when `draw.email`. */
export function renderHtml(body: string, draw: Draw): string {
  const st = (key: keyof typeof MAIL) => (draw.email ? ` style="${MAIL[key]}"` : "");
  return parseBlocks(body).map((b) => {
    switch (b.type) {
      case "h1": case "h2": case "h3": return `<${b.type}${st(b.type)}>${inline(b.text, draw)}</${b.type}>`;
      case "p": return `<p${st("p")}>${inline(b.text, draw)}</p>`;
      case "quote": return `<blockquote${st("quote")}>${inline(b.text, draw)}</blockquote>`;
      case "ul": case "ol": return `<${b.type}${st("list")}>${b.items.map((item) => `<li>${inline(item, draw)}</li>`).join("")}</${b.type}>`;
      case "code": return `<pre${st("pre")}><code>${escapeHtml(b.text)}</code></pre>`;
      case "img": return draw.email
        ? `<img src="${escapeHtml(draw.url(b.src))}" alt="${escapeHtml(b.alt)}" width="520" style="${MAIL.img}">`
        : `<figure><img src="${escapeHtml(draw.url(b.src))}" alt="${escapeHtml(b.alt)}" loading="lazy"></figure>`;
      case "hr": return `<hr${st("hr")}>`;
    }
  }).join("\n");
}

/** A post's body as plain text, for an email's text part. */
export function renderText(body: string, url: (href: string) => string): string {
  const plain = (raw: string) => raw
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]*)\)/g, (_, label: string, href: string) => `${label} (${url(href)})`)
    .replace(/\*\*([^*\n]+(?:\*[^*\n]+)*?)\*\*/g, "$1")
    .replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\w*])/g, "$1$2")
    .replace(/`([^`\n]+)`/g, "$1");
  return parseBlocks(body).map((b) => {
    switch (b.type) {
      case "h1": case "h2": case "h3": case "p": return plain(b.text);
      case "quote": return plain(b.text).split("\n").map((l) => `> ${l}`).join("\n");
      case "ul": return b.items.map((item) => `- ${plain(item)}`).join("\n");
      case "ol": return b.items.map((item, i) => `${i + 1}. ${plain(item)}`).join("\n");
      case "code": return b.text;
      case "img": return b.alt ? `[${b.alt}]` : "";
      case "hr": return "--";
    }
  }).filter((t) => t).join("\n\n");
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

/**
 * A post as the newsletter's subject and body: the post, under its title,
 * with a line at the foot that says it's on the blog too. The body is what
 * the admin area's editor is filled with, so it can still be changed there.
 */
export function postAsMail(post: Post): { subject: string; body: string } {
  return {
    subject: post.title,
    body: `# ${post.title}\n\n${post.body}\n\n---\n\nThis is on the blog too, with every post before it: [dunderquest.com/blog](/blog/${post.slug}/).`,
  };
}
