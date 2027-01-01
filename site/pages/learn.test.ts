import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { allTopicLessons, topicLessons } from "../../content/lessons/lessons.ts";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
import { allTopicVideos, topicVideos } from "../../content/videos/videos.ts";
import { ROOT } from "../lib.ts";
import { COURSE_TOPICS, orderedTopics, siteNav } from "../static/social/bar.ts";
import { courseProgress, loadSaved, saveResult } from "../static/lessons/progress.ts";
import { buildLearnIndex, buildLearnTopic, learnTopics, topicAccent, topicGridHtml } from "./learn.ts";
import { buildTopicLesson, parseMarkdownTable } from "./lessons.ts";
import { buildSplash } from "./home.ts";
import { FIRST_DATE, portraitUrl } from "./dates.ts";
import { SCREENS } from "./screens.ts";
import { GAMES, RELEASED } from "../static/social/games.ts";
import { allQuizzes, buildQuiz, buildQuizIndex } from "./quiz.ts";
import { allShorts, buildShorts, buildShortsTopic, shortTopics } from "./shorts.ts";
import { buildAbout } from "./about.ts";
import { buildVideos, thumb } from "./watch.ts";
import { buildSearch, buildSearchIndex } from "./search.ts";
import { buildTeachers } from "./teachers.ts";

describe("written lesson progress", () => {
  test("the picker, syllabus and map use the same order and check counts for each course", () => {
    const picker = buildLearnIndex([], "../");
    expect(picker).toContain("static/lesson-check.js");
    for (const [topic, bank] of allTopicLessons()) {
      const hub = buildLearnTopic(topic, [], "../../");
      const lesson = buildTopicLesson(topic, bank, 0, topicAccent(topic), "../../../");
      const expected = bank.lessons.map(l => [l.slug, l.checks.length]);
      for (const html of [picker, hub, lesson]) {
        const encoded = html.match(new RegExp(`data-topic-lessons="${topic}" data-check-counts="([^"]+)"`))![1];
        expect(JSON.parse(encoded.replaceAll("&quot;", '"'))).toEqual(expected);
      }
      const map = lesson.split('class="lesson-map"')[1].split("</details>")[0];
      expect([...map.matchAll(/href="([^"]+)"/g)].map(match => match[1]))
        .toEqual(bank.lessons.map(l => `../../../learn/${topic}/${l.slug}/`));
      expect(map.match(/aria-current="page"/g)).toHaveLength(1);
      expect(lesson).toContain("data-check-missed hidden");
      expect(hub).toContain("Start Lesson 1");
    }
  });

  test("resume fills gaps before review, preserves best scores and ignores invalid saves", () => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const entries = new Map<string, string>();
    const storage = {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    };
    const progress = () => courseProgress("python", [["first", 2], ["second", 3], ["third", 2]]);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    try {
      entries.set("dq-lesson:python:first", '{"best":0,"total":2}');
      entries.set("dq-lesson:python:second", '{"best":4,"total":3}');
      entries.set("dq-lesson:python:third", "{");
      expect(progress()).toMatchObject({ done: 1, target: 1, review: 0 });
      saveResult("python", "third", 2, 2);
      expect(progress()).toMatchObject({ done: 2, label: "Continue lesson 2" });
      saveResult("python", "second", 3, 3);
      expect(progress()).toMatchObject({ done: 3, label: "Review lesson 1" });
      saveResult("python", "first", 2, 2);
      saveResult("python", "first", 1, 2);
      expect(progress()).toMatchObject({ done: 3, target: -1, label: "Course complete" });
      expect(loadSaved("python", "first", 3)).toBeNull();
      expect(loadSaved("mcp", "first", 2)).toBeNull();
      Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("blocked"); } });
      expect(progress().done).toBe(0);
      expect(saveResult("python", "first", 2, 2)).toBe(false);
    } finally {
      if (previous) Object.defineProperty(globalThis, "localStorage", previous);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});

for (const [topic, count] of [["python", 6], ["databases", 5], ["blood", 5]] as const) {
  test(`${topic} lessons cue real chapters and list published episodes in order`, () => {
    const course = topicVideos(topic);
    expect(course.map(v => v.episode)).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    const hub = buildLearnTopic(topic, [], "../../");
    const search = buildSearchIndex([]);
    expect(hub).toContain(`${count}-episode video course`);
    expect(hub.match(/"@type":"VideoObject"/g)).toHaveLength(count);
    let previous = -1;
    for (const video of course) {
      const pos = hub.indexOf(`data-yt="${video.youtube.video}"`);
      expect(pos).toBeGreaterThan(previous);
      previous = pos;
      expect(search.some(e => e.url === `/learn/${topic}/#${video.slug}`)).toBe(true);
    }
    const bank = topicLessons(topic)!;
    expect([...new Set(bank.lessons.map(l => l.video?.slug))]).toEqual(course.map(v => v.slug));
    bank.lessons.forEach((lesson, i) => {
      const { slug, start, label } = lesson.video!;
      const episode = course.find(v => v.slug === slug)!;
      expect(episode.chapters).toContainEqual({ at: start!, title: label! });
      expect(episode.youtube.description).toContain(`${start} ${label}`);
      const html = buildTopicLesson(topic, bank, i, topicAccent(topic), "../../../");
      expect(html).toContain(`data-yt="${episode.youtube.video}"`);
      if (slug === "python-before-rust") {
        expect(html).toContain("github.com/rlancer/dunder-quest/tree/main/content/videos/python/python-before-rust");
      }
      const [m, s] = start!.split(":").map(Number);
      if (m || s) expect(html).toContain(`data-yt-start="${60 * m + s}"`);
    });
  });
}

describe("the home page's speed dating", () => {
  const home = buildSplash([], "");
  const cards = [...home.matchAll(/<article class="date-card" data-date="([^"]+)"[\s\S]*?<\/article>/g)].map((m) => ({ key: m[1] as TopicKey, html: m[0] }));

  test("every topic has one card, with one showing", () => {
    expect(cards.map((c) => c.key).sort()).toEqual([...learnTopics()].sort());
    expect(cards.filter((c) => !/^<article[^>]* hidden>/.test(c.html)).map((c) => c.key)).toEqual([FIRST_DATE]);
  });

  test("saying yes goes to the topic's page, and a match plays its first video", () => {
    for (const { key, html } of cards) {
      expect(html).toContain(`<a class="btn" href="learn/${key}/" data-date-yes>`);
      const first = topicVideos(key)[0]?.youtube.video;
      const go = html.match(/<a class="btn btn-play" href="https:\/\/www\.youtube\.com\/[^"]+" data-yt="([^"]+)" data-yt-pop="[^"]+" data-date-go>/);
      if (first) expect(go![1]).toBe(first);
      else if (go) expect(allShorts().find((short) => short.video === go[1])!.topic).toBe(key);
      else expect(allShorts().some((short) => short.topic === key)).toBe(false);
      expect(html).toContain(`src="${portraitUrl(key, "")}"`);
      // What swiping stamps on it (static/dates.ts).
      expect(html).toContain("date-stamp-yes");
      expect(html).toContain("date-stamp-no");
    }
  });

  test("hosting's portrait is the Meter, from its own course, and nobody shares one", () => {
    const art = (key: TopicKey) => readFileSync(join(ROOT, "site", portraitUrl(key, "")));
    expect(art("hosting").equals(readFileSync(join(ROOT, "content", "videos", "hosting", "art", "meter_calm.png")))).toBe(true);
    const all = learnTopics().map((key) => art(key).toString("base64"));
    expect(new Set(all).size).toBe(all.length);
  });

  test("without the script, nothing's there to press that wouldn't work", () => {
    for (const { html } of cards) {
      expect(html).toContain('<div class="date-after" hidden>');
      expect(html).toMatch(/<button class="btn btn-ghost" type="button" data-date-no hidden>/);
    }
  });

  test("the lonely hearts column has every topic, in the site's order, with a painting for its page", () => {
    const hearts = [...home.matchAll(/<li class="topic-card heart" data-topic="([^"]+)"/g)].map((m) => m[1] as TopicKey);
    expect(hearts).toEqual(learnTopics());
    for (const key of hearts) expect(existsSync(join(ROOT, SCREENS[key]))).toBe(true);
  });

  test("every video course is on it, ready to play, and the rows of four come out full", () => {
    const shelf = home.match(/<li class="course[^>]*>/g)!;
    expect(shelf).toHaveLength(COURSE_TOPICS.size);
    expect((shelf.length + shelf.filter((li) => li.includes("course-wide")).length) % 4).toBe(0);
    for (const key of COURSE_TOPICS) expect(home).toContain(`href="https://www.youtube.com/watch?v=${topicVideos(key as TopicKey)[0].youtube.video}" data-yt=`);
  });
});

describe("videos first", () => {
  const pages: Record<string, string> = {
    "/": buildSplash([], ""),
    "/learn/": buildLearnIndex([], "../"),
    "/videos/": buildVideos("../"),
    "/shorts/": buildShorts(allShorts(), "../"),
    "/quiz/": buildQuizIndex(allQuizzes(), "../"),
    "/about/": buildAbout("../"),
    "/teachers/": buildTeachers("../"),
    "/search/": buildSearch(1, "../"),
    ...Object.fromEntries(learnTopics().map((key) => [`/learn/${key}/`, buildLearnTopic(key, [], "../../")])),
    ...Object.fromEntries(shortTopics(allShorts()).map((key) => [`/shorts/${key}/`, buildShortsTopic(key, allShorts(), "../../")])),
    ...Object.fromEntries(allQuizzes().map((quiz) => [`/quiz/${quiz.key}/`, buildQuiz(quiz, allQuizzes(), "../../")])),
  };
  const games = RELEASED.flatMap((key) => [GAMES[key].page, GAMES[key].play]).concat("/lessons/", "/guide/", "/leaderboards/");

  test("no page of the site links to a game", () => {
    for (const [path, html] of Object.entries(pages)) {
      const links = [...html.matchAll(/href="([^"#?]*)/g)].map((m) => new URL(m[1], `https://dunderquest.com${path}`)).filter((url) => url.host === "dunderquest.com").map((url) => url.pathname);
      expect(links.filter((link) => games.includes(link)), path).toEqual([]);
    }
    expect(buildSearchIndex([]).filter((entry) => games.includes(entry.url.split("#")[0]))).toEqual([]);
  });

  test("/videos/ has every published episode, in a picture that plays it, and the small pictures exist", () => {
    for (const key of learnTopics()) {
      expect(COURSE_TOPICS.has(key)).toBe(topicVideos(key).length > 0);
      for (const v of topicVideos(key)) {
        expect(pages["/videos/"]).toContain(`data-yt="${v.youtube.video}" data-yt-pop=`);
        expect(thumb(v, "")).toEndWith(".webp");
        expect(existsSync(join(ROOT, "site", thumb(v, "")))).toBe(true);
      }
    }
  });

  test("a topic's videos come before anything else on its page", () => {
    for (const key of learnTopics()) {
      const first = [...pages[`/learn/${key}/`].matchAll(/<section class="section[^"]*" id="([^"]+)"/g)].map((m) => m[1]).find((id) => id !== "");
      if (COURSE_TOPICS.has(key)) expect(first).toBe("learn-video");
      else if (allShorts().some((s) => s.topic === key)) expect(first).toBe("learn-shorts");
    }
  });

  test("a page with a video that plays over it has the script that plays it", () => {
    for (const [path, html] of Object.entries(pages)) {
      if (/data-yt[=-]/.test(html)) expect(html, path).toContain("static/trailer.js");
    }
  });

  test("every page has a preview card that's there", () => {
    for (const [path, html] of Object.entries(pages)) {
      if (path.startsWith("/quiz/")) continue; // drawn by the build
      const card = html.match(/og:image" content="https:\/\/dunderquest\.com\/([^"]+)"/)![1];
      expect(existsSync(join(ROOT, "site", card)), `${path} ${card}`).toBe(true);
    }
  });
});

describe("JavaScript written lessons", () => {
  test("the syllabus, search and teachers page link to the course, and its videos are cued", () => {
    const bank = topicLessons("javascript")!;
    expect(bank.lessons.map((l) => l.level)).toEqual([...Array(4).fill("beginner"), ...Array(4).fill("intermediate"), ...Array(4).fill("advanced")]);
    const hub = buildLearnTopic("javascript", [], "../../");
    expect(buildTeachers("../")).toContain('href="../learn/javascript/#learn-lessons"');
    const entries = buildSearchIndex([]);
    bank.lessons.forEach((lesson, i) => {
      const url = `/learn/javascript/${lesson.slug}/`;
      expect(hub).toContain(`href="../..${url}"`);
      expect(entries.some((e) => e.kind === "lesson" && e.url === url)).toBe(true);
      const html = buildTopicLesson("javascript", bank, i, topicAccent("javascript"), "../../../");
      expect(html).toContain(`Lesson ${i + 1} of 12`);
      for (const card of lesson.cards) expect(html).toContain(`id="${card.id}"`);
    });
    // What each lesson's cue points at is a chapter of an episode, and every lesson has one.
    const episodes = new Map(allTopicVideos().filter((v) => v.topic === "javascript").map((v) => [v.slug, v]));
    for (const { slug, video } of bank.lessons) {
      expect(episodes.get(video!.slug)?.chapters.map((c) => c.at), slug).toContain(video!.start!);
    }
  });
});

describe("Python written lessons", () => {
  test("the syllabus, search and teachers page link to the course", () => {
    const bank = topicLessons("python")!;
    expect(bank.lessons.map(l => l.level)).toEqual([
      ...Array(3).fill("beginner"), ...Array(5).fill("intermediate"), ...Array(5).fill("advanced"),
    ]);
    const hub = buildLearnTopic("python", [], "../../");
    expect(buildTeachers("../")).toContain('href="../learn/python/#learn-lessons"');
    const entries = buildSearchIndex([]);
    bank.lessons.forEach((lesson, i) => {
      const url = `/learn/python/${lesson.slug}/`;
      expect(hub).toContain(`href="../..${url}"`);
      expect(entries.some(e => e.kind === "lesson" && e.url === url)).toBe(true);
      const html = buildTopicLesson("python", bank, i, topicAccent("python"), "../../../");
      expect(html).toContain(`Lesson ${i + 1} of 13`);
      expect(html).toContain('href="../../../learn/python/#try"');
      expect(html).toContain("data-lesson-checks");
      for (const card of lesson.cards) expect(html).toContain(`id="${card.id}"`);
    });
  });

  test("playground Python reproduces every output comment and quick check answer", async () => {
    const { loadPyodide } = await import("pyodide");
    const py = await loadPyodide();
    const bank = topicLessons("python")!;
    expect(bank.specNote).toContain(py.runPython("import platform\nplatform.python_version()"));
    // Give each example its own namespace so it must work when copied on its own.
    py.runPython(`
from contextlib import redirect_stdout
from io import StringIO
def output(source):
    with redirect_stdout(StringIO()) as result:
        exec(source, {})
    return result.getvalue().rstrip("\\n")
`);
    for (const lesson of bank.lessons) {
      for (const item of [...lesson.cards, ...lesson.checks]) {
        expect(item.lang).toBe("Python");
        const code = item.code!.join("\n");
        const expected = "answer" in item ? item.options[item.answer] : code.match(/  # (.+)$/)?.[1];
        expect(py.runPython(`output(${JSON.stringify(code)})`), lesson.slug + "\n" + code).toBe(expected);
      }
    }
  }, 30000);
});

describe("topics, game-less topic hubs, and MCP written lessons", () => {
  test("mcp is registered in content/topics.json with its SVG logo", () => {
    expect(TOPICS.mcp).toEqual({
      name: "Model Context Protocol",
      word: "MCP",
      tagline: "Tools, resources, prompts & transports",
      accent: "#7dd3fc",
    });
    expect(existsSync(join(ROOT, "site", "static", "img", "topics", "mcp.svg"))).toBe(true);
  });

  test("orderedTopics and learnTopics include every topic, those with a video course first", () => {
    const ordered = orderedTopics();
    expect(ordered).toEqual(learnTopics());
    expect(ordered).toContain("mcp");
    expect(ordered.length).toBe(Object.keys(TOPICS).length);
    const courses = ordered.map((key) => COURSE_TOPICS.has(key));
    expect(courses.lastIndexOf(true)).toBeLessThan(courses.indexOf(false));
  });

  test("siteNav lists mcp and uses the total topic count", () => {
    const nav = siteNav("/");
    expect(nav).toContain('href="/learn/mcp/"');
    expect(nav).toContain("static/img/topics/mcp.svg");
    expect(nav).toContain(`All ${Object.keys(TOPICS).length} topics →`);
  });

  test("mcp written lessons validate cleanly and obey JSON-RPC 2.0 / MCP wire invariants", () => {
    const bank = topicLessons("mcp");
    expect(bank).not.toBeNull();
    expect(bank!.lessons.length).toBe(12);
    expect(allTopicLessons().get("mcp")).toBe(bank);

    for (const lesson of bank!.lessons) {
      for (const card of lesson.cards) {
        // Syntax only, which is all /about/#checks says of it.
        if (card.lang === "TypeScript") new Bun.Transpiler({ loader: "ts" }).transformSync(card.code.join("\n"));
        if (card.lang === "JSON") {
          const parsed = JSON.parse(card.code.join("\n"));
          if ("jsonrpc" in parsed) {
            expect(parsed.jsonrpc).toBe("2.0");
            const isResponse = "result" in parsed || "error" in parsed;
            if (isResponse) {
              expect("result" in parsed && "error" in parsed).toBe(false);
            } else {
              expect(typeof parsed.method).toBe("string");
              if (parsed.method.startsWith("notifications/")) {
                expect("id" in parsed).toBe(false);
              } else {
                expect("id" in parsed).toBe(true);
              }
            }
          }
        }
      }
    }
  });

  test("topicGridHtml and /learn/ say what mcp has to watch, and what else", () => {
    const grid = topicGridHtml("../");
    expect(grid).toContain('href="../learn/mcp/"');
    expect(grid).toContain(`--accent:${topicAccent("mcp")}`);
    expect(grid).toContain("Tools, resources, prompts &amp; transports");
    const mcp = grid.split('data-topic="mcp"')[1].split("</li>")[0];
    expect(mcp).toContain('<i class="has-vid">5 videos</i>');
    expect(mcp).toContain("12 lessons");
    expect(grid).not.toContain('data-dq-card="undefined"');

    const indexHtml = buildLearnIndex([], "../");
    expect(indexHtml).toContain("Model Context Protocol");
    expect(indexHtml).toContain('href="../learn/mcp/"');
  });

  test("buildLearnTopic renders /learn/mcp/ with all 5 course episodes in order, 12-lesson syllabus, and no empty game section", () => {
    const html = buildLearnTopic("mcp", [], "../../");
    expect(html).toContain("Learn Model Context Protocol");
    expect(html).toContain('id="learn-video"');
    expect(html).toContain("5-episode video course");
    const ids = ["B7CVqVTaZXU", "2l9ThDTbkt4", "cDX3IKukC-g", "HMRJ83nAOdY", "cYV6jG38jLk"];
    let prevPos = -1;
    for (const vid of ids) {
      const pos = html.indexOf(`data-yt="${vid}"`);
      expect(pos).toBeGreaterThan(prevPos);
      prevPos = pos;
    }
    expect(html).toContain("static/img/videos/mcp-complete-guide.webp");
    expect(html).toContain("static/img/videos/mcp-production-2026-spec.webp");
    expect(html).toContain('"@type":"VideoObject"');
    expect(html).toContain("static/trailer.js");
    expect(html).toContain("12 MCP lessons to read");
    expect(html).toContain('href="../../learn/mcp/protocol-basics/"');
    expect(html).toContain('href="../../learn/mcp/testing-and-debugging/"');
    expect(html).toContain('id="learn-lessons"');
    expect(html).not.toContain('id="learn-games"');
    expect(html).not.toContain("undefined");
  });

  test("buildTopicLesson renders all 12 MCP lesson pages with chapter-cued video embeds, concept cards, quick checks, and prev/next navigation", () => {
    const bank = topicLessons("mcp")!;
    const accent = topicAccent("mcp");
    let withVideo = 0;
    bank.lessons.forEach((lesson, i) => {
      const html = buildTopicLesson("mcp", bank, i, accent, "../../../");
      expect(html).toContain(lesson.title);
      expect(html).toContain(`Lesson ${i + 1} of ${bank.lessons.length}`);
      expect(html).toContain("static/lesson-check.js");
      expect(html).toContain("data-lesson-checks");
      if (lesson.video) {
        withVideo++;
        expect(html).toContain('id="watch"');
        expect(html).toContain("static/trailer.js");
      }
      if (lesson.slug === "tools-and-errors") {
        expect(html).toContain('data-yt="2l9ThDTbkt4"');
        expect(html).toContain('data-yt-start="69"');
      }
      if (lesson.slug === "resources-and-templates") {
        expect(html).toContain('data-yt="cDX3IKukC-g"');
        expect(html).toContain('data-yt-start="26"');
      }
      if (lesson.slug === "building-clients") {
        expect(html).toContain('data-yt="HMRJ83nAOdY"');
        expect(html).toContain('data-yt-start="21"');
      }
      if (lesson.slug === "oauth-and-authorization") {
        expect(html).toContain('data-yt="cYV6jG38jLk"');
        expect(html).toContain('data-yt-start="71"');
      }
      for (const card of lesson.cards) {
        expect(html).toContain(`id="${card.id}"`);
      }
      if (i > 0) expect(html).toContain(`href="../../../learn/mcp/${bank.lessons[i - 1].slug}/"`);
      if (i + 1 < bank.lessons.length) expect(html).toContain(`href="../../../learn/mcp/${bank.lessons[i + 1].slug}/"`);
    });
    expect(withVideo).toBe(12);
  });

  test("search index and teachers page include all 12 MCP lessons and all 5 course videos", () => {
    const entries = buildSearchIndex([]);
    const mcpHub = entries.find((e) => e.url === "/learn/mcp/");
    expect(mcpHub).toBeDefined();
    expect(mcpHub!.title).toBe("Learn Model Context Protocol");
    expect(mcpHub!.sub).toContain("5 videos");
    expect(mcpHub!.sub).toContain("12 lessons");
    expect(mcpHub!.accent).toBe(topicAccent("mcp"));

    for (const slug of [
      "mcp-complete-guide",
      "mcp-tools-structured-outputs",
      "mcp-resources-and-prompts",
      "mcp-transports-clients-testing",
      "mcp-production-2026-spec",
    ]) {
      const vidEntry = entries.find((e) => e.url === `/learn/mcp/#${slug}`);
      expect(vidEntry).toBeDefined();
      expect(vidEntry!.meta).toContain("Video lesson · MCP");
    }

    const mcpWritten = entries.filter((e) => e.kind === "lesson" && e.url.startsWith("/learn/mcp/") && !e.url.includes("#"));
    expect(mcpWritten.length).toBe(12);
    expect(mcpWritten.some((e) => e.url === "/learn/mcp/transports/")).toBe(true);
    expect(mcpWritten.some((e) => e.url === "/learn/mcp/tasks-extension/")).toBe(true);
    expect(mcpWritten.some((e) => e.url === "/learn/mcp/oauth-and-authorization/")).toBe(true);
    expect(mcpWritten.some((e) => e.url === "/learn/mcp/testing-and-debugging/")).toBe(true);

    const teachers = buildTeachers("../");
    expect(teachers).toContain('href="../learn/mcp/"');
    expect(teachers).toContain("12 lessons");
    expect(teachers).not.toContain('href="../quiz/mcp/"');
  });
});

for (const [topic, series] of [["auth", "Deny"], ["hosting", "Hosting Nightmares"], ["ai", "Token's Eleven"]] as const) {
  test(`${topic} lessons cue ${series}'s published episodes at their real chapters`, () => {
    const course = topicVideos(topic);
    expect(course.length).toBeGreaterThan(0);
    expect(course.map(v => v.series)).toEqual(course.map(() => series));
    expect(course.map(v => v.episode)).toEqual(course.map((_, i) => i + 1));
    const hub = buildLearnTopic(topic, [], "../../");
    expect(hub.match(/"@type":"VideoObject"/g)).toHaveLength(course.length);
    const bank = topicLessons(topic)!;
    const cued = new Set<string>();
    bank.lessons.forEach((lesson, i) => {
      if (!lesson.video) return;
      const { slug, start, label } = lesson.video;
      const episode = course.find(v => v.slug === slug)!;
      expect(episode).toBeDefined();
      cued.add(slug);
      expect(episode.chapters).toContainEqual({ at: start!, title: label! });
      expect(episode.youtube.description).toContain(`${start} ${label}`);
      const html = buildTopicLesson(topic, bank, i, topicAccent(topic), "../../../");
      expect(html).toContain(`data-yt="${episode.youtube.video}"`);
      const [m, s] = start!.split(":").map(Number);
      if (m || s) expect(html).toContain(`data-yt-start="${60 * m + s}"`);
    });
    expect([...cued].sort()).toEqual(course.map(v => v.slug).sort());
  });
}

describe("site UX improvements", () => {
  test("pure Markdown pipe tables render as semantic HTML tables while Markdown code blocks stay preformatted", () => {
    const parsed = parseMarkdownTable([
      "| Piece | What it is | Needs |",
      "| --- | --- | --- |",
      "| Menu | React | Static hosting |",
    ]);
    expect(parsed).toEqual({
      headers: ["Piece", "What it is", "Needs"],
      rows: [["Menu", "React", "Static hosting"]],
    });
    expect(parseMarkdownTable(["# Title", "Some prose", "| a | b |"])).toBeNull();

    const hostingBank = topicLessons("hosting")!;
    const hostingLesson1 = buildTopicLesson("hosting", hostingBank, 0, topicAccent("hosting"), "../../../");
    expect(hostingLesson1).toContain('<table class="lesson-table">');
    expect(hostingLesson1).toContain('<th scope="col">Needs</th>');
    expect(hostingLesson1).toContain('class="code-copy"');
    expect(hostingLesson1).toContain('data-lesson-topic="hosting"');
    expect(hostingLesson1).toContain('data-check-retry');

    const aiBank = topicLessons("ai")!;
    const skillIdx = aiBank.lessons.findIndex((l) => l.slug === "agent-skills");
    expect(skillIdx).toBeGreaterThanOrEqual(0);
    const skillHtml = buildTopicLesson("ai", aiBank, skillIdx, topicAccent("ai"), "../../../");
    expect(skillHtml).not.toContain('<table class="lesson-table">');
  });

  test("topic hubs include section-jump nav, a player with the other episodes beside it, and progress hooks", () => {
    const pyHub = buildLearnTopic("python", [], "../../");
    expect(pyHub).toContain('class="learn-jump"');
    const course = topicVideos("python");
    // One episode shows, and each has its place in the list and its chapters.
    expect(pyHub.match(/data-watch-ep="[^"]+">/g)).toHaveLength(1);
    expect([...pyHub.matchAll(/data-watch-go="([^"]+)"/g)].map((m) => m[1])).toEqual(course.map((v) => v.slug));
    expect(pyHub.match(/data-yt-seek=/g)).toHaveLength(course.reduce((n, v) => n + v.chapters.length, 0));
    expect(pyHub).toContain('data-topic-lessons="python"');
    expect(pyHub).toContain("static/lesson-check.js");

    const rustHub = buildLearnTopic("rust", [], "../../");
    expect(rustHub).toContain('class="watch watch-one"');
    expect(rustHub).not.toContain("watch-list");
  });

  test("search separates video courses from written lessons and includes pagination", () => {
    const entries = buildSearchIndex([]);
    const videoEntries = entries.filter((e) => e.kind === "video");
    const lessonEntries = entries.filter((e) => e.kind === "lesson");
    expect(videoEntries.length).toBeGreaterThan(10);
    expect(lessonEntries.every((e) => !e.meta.startsWith("Video lesson"))).toBe(true);

    const searchPage = buildSearch(entries.length, "../");
    expect(searchPage).toContain('value="video"');
    expect(searchPage).toContain('id="dq-search-more-btn"');
  });

  test("teachers curriculum table links to video courses", () => {
    const teachers = buildTeachers("../");
    expect(teachers).toContain('href="../learn/hosting/#learn-video"');
    expect(teachers).toContain('href="../learn/python/#learn-video"');
  });
});
