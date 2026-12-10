// A post is the blog's page and the Dunder Club's newsletter at once
// (src/post.ts), so these hold the two drawings to the same writing.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { newsletterMail, renderBody } from "../src/mail";
import { KINDS, longDate, parseBlocks, postAsMail, postLinks, readPost, renderHtml, renderText, sortPosts } from "../src/post";

const FILE = `---
title: Prince of Versions: Git, with a dagger
date: 2026-11-13
kind: news
summary: A palace platformer that teaches Git.
game: prince
---

The dagger only goes back to a *commit*.

## What you do

- Seal a moment: \`git commit -am "Light the torch"\`
- Fall on the spikes, then \`git reset --hard\`

![The Prince raising the dagger](/static/img/prince/title.png)

\`\`\`
$ git log --oneline
<abc1234> Light the torch
\`\`\`

> Whatever you didn't commit is **gone**.

Play it at [/prince/play/](/prince/play/), or read [the docs](https://git-scm.com/doc).
`;

describe("a post", () => {
  test("is read from its file: the slug from the name, the rest from the front matter", () => {
    const post = readPost("2026-11-13-prince-of-versions.md", FILE);
    expect(post).toMatchObject({
      slug: "prince-of-versions", title: "Prince of Versions: Git, with a dagger", date: "2026-11-13", kind: "news",
      summary: "A palace platformer that teaches Git.", game: "prince", topics: [],
    });
    expect(post.body.startsWith("The dagger")).toBe(true);
    expect(longDate(post.date)).toBe("13 November 2026");
  });

  test("a file that isn't a post says which file and why", () => {
    expect(() => readPost("prince.md", FILE)).toThrow("content/blog/prince.md");
    expect(() => readPost("2026-11-13-prince.md", "No front matter")).toThrow("front matter");
    expect(() => readPost("2026-11-13-prince.md", FILE.replace("kind: news", "kind: gossip"))).toThrow("kind must be one of");
    expect(() => readPost("2026-11-13-prince.md", FILE.replace("summary: A palace platformer that teaches Git.\n", ""))).toThrow("summary");
    expect(() => readPost("2026-11-13-prince.md", FILE.replace("game: prince", "colour: blue"))).toThrow('unknown front matter "colour"');
    expect(() => readPost("2026-11-13-prince.md", FILE.replace("game: prince", "topics: git sql"))).toThrow("split by commas");
    expect(() => readPost("2026-11-13-prince.md", FILE.replace("game: prince", "topics: git, git"))).toThrow("twice");
  });

  test("names the topics it discusses, as a list", () => {
    expect(readPost("2026-11-13-prince.md", FILE.replace("game: prince", "topics: git, sql ,shell")).topics).toEqual(["git", "sql", "shell"]);
  });

  test("the newest comes first, and two of one day keep the later file first", () => {
    const at = (name: string, date: string) => readPost(`${date}-${name}.md`, FILE.replace("2026-11-13", date));
    expect(sortPosts([at("a", "2026-11-25"), at("b", "2026-11-25"), at("c", "2026-12-02"), at("d", "2026-10-23")]).map((p) => p.slug))
      .toEqual(["c", "b", "a", "d"]);
  });

  test("its body is read into blocks", () => {
    const { body } = readPost("2026-11-13-prince.md", FILE);
    expect(parseBlocks(body).map((b) => b.type)).toEqual(["p", "h2", "ul", "img", "code", "quote", "p"]);
    expect(postLinks(body)).toEqual(["/static/img/prince/title.png", "/prince/play/", "https://git-scm.com/doc"]);
  });

  test("the blog's HTML is plain tags, with links to the site made relative to the page", () => {
    const { body } = readPost("2026-11-13-prince.md", FILE);
    const html = renderHtml(body, { url: (href) => (href.startsWith("/") ? `../..${href}` : href) });
    expect(html).toContain("<p>The dagger only goes back to a <em>commit</em>.</p>");
    expect(html).toContain("<h2>What you do</h2>");
    expect(html).toContain('<li>Seal a moment: <code>git commit -am &quot;Light the torch&quot;</code></li>');
    expect(html).toContain('<figure><img src="../../static/img/prince/title.png" alt="The Prince raising the dagger" loading="lazy"></figure>');
    expect(html).toContain("<pre><code>$ git log --oneline\n&lt;abc1234&gt; Light the torch</code></pre>");
    expect(html).toContain("<blockquote>Whatever you didn't commit is <strong>gone</strong>.</blockquote>");
    expect(html).toContain('<a href="../../prince/play/">/prince/play/</a>');
    expect(html).toContain('<a href="https://git-scm.com/doc">the docs</a>');
    expect(html).not.toContain("style=");
  });

  test("code is left alone: no bold, italics or links are read inside it", () => {
    const html = renderHtml("The pattern `^D.* Starr$` and `**kwargs`, then *really* `a*b*c`.", { url: (h) => h });
    expect(html).toBe("<p>The pattern <code>^D.* Starr$</code> and <code>**kwargs</code>, then <em>really</em> <code>a*b*c</code>.</p>");
    expect(renderHtml("2 * 3 * 4 is 24, and snake_case_names stay.", { url: (h) => h })).toBe("<p>2 * 3 * 4 is 24, and snake_case_names stay.</p>");
  });

  test("the newsletter is the same post, with its styles inline and its links whole", () => {
    const post = readPost("2026-11-13-prince-of-versions.md", FILE);
    const mail = postAsMail(post);
    expect(mail.subject).toBe(post.title);
    const { html, text } = renderBody(mail.body, "https://dev.dunderquest.com");
    expect(html).toContain('<h1 style="');
    expect(html).toContain(">Prince of Versions: Git, with a dagger</h1>");
    expect(html).toContain('<img src="https://dev.dunderquest.com/static/img/prince/title.png" alt="The Prince raising the dagger"');
    expect(html).toContain('<a href="https://dev.dunderquest.com/prince/play/" style="');
    expect(html).toContain('<a href="https://dev.dunderquest.com/blog/prince-of-versions/"');
    expect(html).toContain("<em>commit</em>");
    // Every block the blog shows is in the email too.
    const tags = (h: string) => [...h.matchAll(/<(h[1-3]|p|ul|ol|li|blockquote|pre|img|hr)\b/g)].map((m) => m[1]);
    const onBlog = tags(renderHtml(post.body, { url: (h) => h }));
    expect(tags(html).slice(1, 1 + onBlog.length)).toEqual(onBlog);
    expect(text).toContain("Play it at /prince/play/ (https://dev.dunderquest.com/prince/play/), or read the docs (https://git-scm.com/doc).");
    expect(text).toContain("- Fall on the spikes, then git reset --hard");
    expect(text).toContain("[The Prince raising the dagger]");
    expect(renderText("> one\n> two", (h) => h)).toBe("> one\n> two");
    const sent = newsletterMail("https://dunderquest.com", "tok123tok123tok123", mail.subject, mail.body, "PO Box 1, Town", "m1");
    expect(sent.html).toContain('href="https://dunderquest.com/prince/play/"');
  });
});

describe("the blog's own posts (content/blog)", () => {
  const dir = join(import.meta.dir, "..", "..", "content", "blog");
  const posts = readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => readPost(f, readFileSync(join(dir, f), "utf8")));

  test("every one reads, and has a summary short enough for a card", () => {
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      expect(post.kind in KINDS).toBe(true);
      expect(post.summary.length, post.slug).toBeLessThanOrEqual(200);
    }
  });

  test("none leaves raw Markdown or HTML on the page, and each makes an email", () => {
    for (const post of posts) {
      const html = renderHtml(post.body, { url: (h) => h });
      // Outside code, nothing that looks like markup the parser didn't take.
      const prose = html.replace(/<pre>[\s\S]*?<\/pre>/g, "").replace(/<code>[\s\S]*?<\/code>/g, "");
      expect(prose, post.slug).not.toMatch(/\*\*|\]\(|^#{1,6} |&lt;\/?[a-z]+&gt;|[–—]/m);
      const mail = newsletterMail("https://dunderquest.com", "tok123tok123tok123", ...Object.values(postAsMail(post)) as [string, string], "PO Box 1, Town", "m1");
      expect(mail.html, post.slug).not.toMatch(/(?:href|src)="\//);
      expect(mail.text.length, post.slug).toBeGreaterThan(200);
    }
  });
});
