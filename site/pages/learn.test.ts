import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { TOPICS } from "../../content/topics.ts";
import { ROOT } from "../lib.ts";
import { orderedTopics, siteNav } from "../static/social/bar.ts";
import { buildLearnIndex, buildLearnTopic, learnTopics, topicAccent, topicGridHtml } from "./learn.ts";
import { buildSearchIndex } from "./search.ts";
import { buildTeachers } from "./teachers.ts";

describe("topics and game-less topic hubs", () => {
  test("mcp is registered in content/topics.json with its SVG logo", () => {
    expect(TOPICS.mcp).toEqual({
      name: "Model Context Protocol",
      word: "MCP",
      tagline: "Tools, resources, prompts & transports",
      accent: "#7dd3fc",
    });
    expect(existsSync(join(ROOT, "site", "static", "img", "topics", "mcp.svg"))).toBe(true);
  });

  test("orderedTopics and learnTopics include every topic, with mcp listed after game-backed topics", () => {
    const ordered = orderedTopics();
    expect(ordered).toEqual(learnTopics());
    expect(ordered).toContain("mcp");
    expect(ordered.length).toBe(Object.keys(TOPICS).length);
    expect(ordered.at(-1)).toBe("mcp");
  });

  test("siteNav lists mcp and uses the total topic count", () => {
    const nav = siteNav("/");
    expect(nav).toContain('href="/learn/mcp/"');
    expect(nav).toContain("static/img/topics/mcp.svg");
    expect(nav).toContain(`All ${Object.keys(TOPICS).length} topics →`);
  });

  test("topicGridHtml and /learn/ render mcp cleanly without game progress attributes", () => {
    const grid = topicGridHtml("../");
    expect(grid).toContain('href="../learn/mcp/"');
    expect(grid).toContain(`--accent:${topicAccent("mcp")}`);
    expect(grid).toContain("Tools, resources, prompts &amp; transports");
    expect(grid).toContain("Coming soon");
    expect(grid).not.toContain('data-dq-card="undefined"');

    const indexHtml = buildLearnIndex([], "../");
    expect(indexHtml).toContain("Model Context Protocol");
    expect(indexHtml).toContain('href="../learn/mcp/"');
  });

  test("buildLearnTopic renders /learn/mcp/ cleanly without a game", () => {
    const html = buildLearnTopic("mcp", [], "../../");
    expect(html).toContain("Learn Model Context Protocol");
    expect(html).toContain("Tools, resources, prompts &amp; transports");
    expect(html).toContain("First MCP lessons are on the way");
    expect(html).not.toContain('id="learn-games"');
    expect(html).not.toContain("undefined");
  });

  test("search index and teachers page handle mcp without a game or quiz", () => {
    const entries = buildSearchIndex([], {});
    const mcp = entries.find((e) => e.url === "/learn/mcp/");
    expect(mcp).toBeDefined();
    expect(mcp!.title).toBe("Learn Model Context Protocol");
    expect(mcp!.sub).toBe("Topic hub: Tools, resources, prompts & transports.");
    expect(mcp!.accent).toBe(topicAccent("mcp"));

    const teachers = buildTeachers("../");
    expect(teachers).toContain('href="../learn/mcp/"');
    expect(teachers).toContain("In progress");
    expect(teachers).not.toContain('href="../quiz/mcp/"');
  });
});
