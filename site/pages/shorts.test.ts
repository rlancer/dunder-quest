// bun test site/pages/shorts.test.ts
import { expect, test } from "bun:test";
import { loadShorts, parseExuviaYoutubeStats, resolveLiveShorts } from "./shorts.ts";

test("parseExuviaYoutubeStats keeps the newest partition date per video_id", () => {
  const payload = {
    columns: [
      { name: "date", type: "VARCHAR" },
      { name: "video_id", type: "VARCHAR" },
      { name: "privacy_status", type: "VARCHAR" },
      { name: "yt_published_at", type: "VARCHAR" },
      { name: "scheduled_publish_at", type: "VARCHAR" },
    ],
    rows: [
      ["2026-12-12", "Er0wGkAVHzE", "private", "2026-12-12T02:58:09Z", "2026-12-13T14:00:00Z"],
      ["2026-12-13", "Er0wGkAVHzE", "public", "2026-12-13T14:00:04Z", ""],
      ["2026-12-11", "Er0wGkAVHzE", "private", "2026-12-11T01:00:00Z", "2026-12-13T14:00:00Z"],
      ["2026-12-13", "LYO3YgUpIas", "private", "2026-12-12T02:59:00Z", "2026-12-14T14:00:00Z"],
      ["2026-12-13", "UNLISTED123", "unlisted", "2026-12-12T03:00:00Z", ""],
    ],
  };
  const parsed = parseExuviaYoutubeStats(payload);
  expect(parsed.get("Er0wGkAVHzE")).toEqual({
    date: "2026-12-13",
    privacyStatus: "public",
    publishedDate: "2026-12-13",
    scheduledDate: "",
  });
  expect(parsed.get("LYO3YgUpIas")?.privacyStatus).toBe("private");
  expect(parsed.get("LYO3YgUpIas")?.scheduledDate).toBe("2026-12-14");
  expect(parsed.get("UNLISTED123")?.privacyStatus).toBe("unlisted");
});

test("resolveLiveShorts uses Exuvia Data API, falls back to oEmbed for post-snapshot go-live, and skips unlisted", async () => {
  const seenUrls: string[] = [];
  const fakeFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    seenUrls.push(url);
    if (url.includes("/nodes/youtube_stats")) {
      return new Response(
        JSON.stringify({
          columns: [
            { name: "date" },
            { name: "video_id" },
            { name: "privacy_status" },
            { name: "yt_published_at" },
            { name: "scheduled_publish_at" },
          ],
          rows: [
            // Already public in Exuvia snapshot
            ["2026-12-14", "PUB_IN_EXUVIA", "public", "2026-12-13T14:00:05Z", ""],
            // Still private in 13:05Z snapshot, scheduled for 2026-12-14T14:00:00Z -> goes public at 14:00Z
            ["2026-12-14", "FLIPPED_AT_14Z", "private", "2026-12-12T02:59:00Z", "2026-12-14T14:00:00Z"],
            // Still private on YouTube (scheduled tomorrow)
            ["2026-12-14", "STILL_PRIVATE", "private", "2026-12-12T02:59:39Z", "2026-12-15T14:00:00Z"],
            // Unlisted: must NOT be treated as public even though oEmbed returns 200
            ["2026-12-14", "UNLISTED_VID", "unlisted", "2026-12-12T03:00:00Z", ""],
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    if (url.includes("oembed") && url.includes("FLIPPED_AT_14Z")) {
      return new Response(JSON.stringify({ title: "Live Short" }), { status: 200 });
    }
    if (url.includes("oembed") && url.includes("STILL_PRIVATE")) {
      return new Response("Forbidden", { status: 403 });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  }) as unknown as typeof fetch;

  const live = await resolveLiveShorts(
    ["PUB_IN_EXUVIA", "FLIPPED_AT_14Z", "STILL_PRIVATE", "UNLISTED_VID"],
    { exuviaKey: "exd_test", today: "2026-12-14", skipLive: false, fetchFn: fakeFetch },
  );

  expect(live.get("PUB_IN_EXUVIA")).toBe("2026-12-13");
  expect(live.get("FLIPPED_AT_14Z")).toBe("2026-12-14");
  expect(live.has("STILL_PRIVATE")).toBe(false);
  expect(live.has("UNLISTED_VID")).toBe(false);
  expect(seenUrls.some((u) => u.includes("UNLISTED_VID"))).toBe(false);
});

test("resolveLiveShorts falls back to oEmbed when no Exuvia key is set and degrades cleanly offline", async () => {
  const oembedOnlyFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("LIVE_OEMBED")) return new Response("{}", { status: 200 });
    return new Response("Forbidden", { status: 403 });
  }) as unknown as typeof fetch;

  const live = await resolveLiveShorts(["LIVE_OEMBED", "PRIVATE_OEMBED"], {
    exuviaKey: "",
    today: "2026-12-15",
    skipLive: false,
    fetchFn: oembedOnlyFetch,
  });
  expect(live.get("LIVE_OEMBED")).toBe("2026-12-15");
  expect(live.has("PRIVATE_OEMBED")).toBe(false);

  // Offline / network errors return empty map without throwing
  const offlineFetch = (async () => {
    throw new Error("ECONNREFUSED");
  }) as unknown as typeof fetch;
  const offline = await resolveLiveShorts(["LIVE_OEMBED"], {
    exuviaKey: "exd_test",
    today: "2026-12-15",
    skipLive: false,
    fetchFn: offlineFetch,
  });
  expect(offline.size).toBe(0);

  // skipLive short-circuits without any fetch
  let called = false;
  const skipped = await resolveLiveShorts(["LIVE_OEMBED"], {
    exuviaKey: "exd_test",
    today: "2026-12-15",
    skipLive: true,
    fetchFn: (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch,
  });
  expect(skipped.size).toBe(0);
  expect(called).toBe(false);
});

test("loadShorts includes a Short with video ID and blank short.json published when livePublished provides a date", () => {
  const base = loadShorts();
  expect(base.some((s) => s.name === "greedy-split-capture-group")).toBe(false);

  const withLive = loadShorts(new Map([["Er0wGkAVHzE", "2026-12-13"]]));
  expect(withLive.length).toBe(base.length + 1);
  const added = withLive.find((s) => s.name === "greedy-split-capture-group");
  expect(added?.video).toBe("Er0wGkAVHzE");
  expect(added?.published).toBe("2026-12-13");
});

test("topic-native Shorts without a Godot game load and render cleanly once live-published", async () => {
  const { buildShorts, buildShortsTopic } = await import("./shorts.ts");
  const withMcp = loadShorts(new Map([["m8OoK5r2gRQ", "2026-12-14"]]));
  const mcpShort = withMcp.find((s) => s.name === "mcp-stdio-console-log");
  expect(mcpShort).toBeDefined();
  expect(mcpShort?.topic).toBe("mcp");
  expect(mcpShort?.game).toBeUndefined();
  expect(mcpShort?.series).toBe("The Switchboard");

  const indexHtml = buildShorts(withMcp, "../");
  expect(indexHtml).toContain("Model Context Protocol");
  expect(indexHtml).toContain("The Switchboard");
  expect(indexHtml).toContain("mcp-stdio-console-log");

  const topicHtml = buildShortsTopic("mcp", withMcp, "../../");
  expect(topicHtml).toContain("Why console.log() breaks your MCP server");
  expect(topicHtml).toContain("The Switchboard");
  expect(topicHtml).toContain('href="../../learn/mcp/"');
  expect(topicHtml).not.toContain("undefined");
});
