// Long-form video lessons grouped by topic: content/videos/<topic>/<slug>/video.json.
// Validated on load and rendered on /learn/<topic>/ (with click-to-play YouTube
// embeds, chapter breakdowns, and VideoObject JSON-LD), /search/, and sitemap.xml.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SHORT_LEVELS, type ShortLevel, isShortLevel } from "../shorts/levels.ts";
import { type TopicKey, isTopic } from "../topics.ts";

export const VIDEOS_DIR = dirname(Bun.fileURLToPath(import.meta.url));

export type VideoChapter = {
  /** Timestamp label as shown in YouTube chapters, e.g. "0:00", "1:18". */
  at: string;
  /** Short chapter title. */
  title: string;
};

export type VideoCastMember = {
  name: string;
  voice: string;
};

export type VideoYoutube = {
  title: string;
  description: string;
  tags: string[];
  playlists: string[];
  video: string;
  published?: string;
  category?: string;
};

export type TopicVideo = {
  /** Folder slug under content/videos/<topic>/<slug>/. */
  slug: string;
  /** Topic key matching content/topics.json. */
  topic: TopicKey;
  /** Optional course ordering (1, 2, 3...) so episodes appear in sequence. */
  episode?: number;
  /** Series name, e.g. "The Switchboard". */
  series: string;
  /** Display title on the site. */
  title: string;
  /** One-sentence summary for topic hubs and search. */
  summary: string;
  /** Skill level badge. */
  level: ShortLevel;
  /** Human-readable duration label, e.g. "6 min". */
  duration: string;
  /** ISO-8601 duration for Schema.org VideoObject, e.g. "PT6M12S". */
  durationIso: string;
  /** Relative path under site/static/img/, e.g. "videos/mcp-complete-guide.png". */
  thumbnail: string;
  /** Alt text for the video thumbnail. */
  thumbnailAlt: string;
  /** Ordered chapter markers shown under the player. */
  chapters: VideoChapter[];
  /** Cast voices used in this video (checked for uniqueness across characters). */
  cast: Record<string, VideoCastMember>;
  youtube: VideoYoutube;
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CHAPTER_TIME_RE = /^\d+:\d{2}$/;
const ISO_DUR_RE = /^PT(?:\d+H)?(?:\d+M)?(?:\d+S)?$/;

/** Validates one long-form video metadata file. */
export function checkTopicVideo(raw: any, topic: TopicKey, slug: string): TopicVideo {
  const where = `content/videos/${topic}/${slug}/video.json`;
  const fail = (why: string): never => {
    throw new Error(`${where}: ${why}`);
  };
  if (!SLUG_RE.test(slug)) fail(`invalid folder slug "${slug}"`);
  if (!slug.startsWith(`${topic}-`)) fail(`video folder name should start with "${topic}-"`);
  if (raw.episode !== undefined && (!Number.isInteger(raw.episode) || raw.episode < 1)) {
    fail(`"episode" must be a positive integer`);
  }
  if (!raw.series || typeof raw.series !== "string") fail(`needs a "series" string`);
  if (!raw.title || typeof raw.title !== "string") fail(`needs a "title" string`);
  if (!raw.summary || typeof raw.summary !== "string") fail(`needs a "summary" string`);
  if (!isShortLevel(raw.level)) fail(`"level" must be one of ${SHORT_LEVELS.join(", ")}`);
  if (!raw.duration || typeof raw.duration !== "string") fail(`needs a "duration" label (e.g. "6 min")`);
  if (!ISO_DUR_RE.test(raw.durationIso ?? "") || raw.durationIso === "PT") fail(`"durationIso" must be ISO-8601 like "PT6M10S"`);
  if (!raw.thumbnail || typeof raw.thumbnail !== "string") fail(`needs a "thumbnail" path under site/static/img/`);
  if (!raw.thumbnailAlt || typeof raw.thumbnailAlt !== "string") fail(`needs "thumbnailAlt"`);
  if (!Array.isArray(raw.chapters) || raw.chapters.length < 3) fail(`needs at least 3 chapters`);
  if (raw.chapters[0]?.at !== "0:00") fail(`first chapter must start at "0:00"`);
  for (const [i, ch] of raw.chapters.entries()) {
    if (!CHAPTER_TIME_RE.test(ch?.at ?? "") || !ch?.title) fail(`chapter ${i + 1} needs "at" (M:SS) and "title"`);
  }
  const cast = raw.cast ?? {};
  const castEntries = Object.entries(cast) as [string, VideoCastMember][];
  if (castEntries.length === 0) fail(`needs at least one cast member`);
  const seenVoices = new Map<string, string>();
  for (const [who, info] of castEntries) {
    if (!info?.name || !info?.voice) fail(`cast.${who} needs "name" and "voice"`);
    const v = info.voice.toLowerCase();
    if (seenVoices.has(v)) fail(`cast.${who} reuses voice "${info.voice}" already assigned to cast.${seenVoices.get(v)}`);
    seenVoices.set(v, who);
  }
  const yt = raw.youtube;
  if (!yt || !yt.title || !yt.description || !Array.isArray(yt.tags) || !Array.isArray(yt.playlists)) {
    fail(`needs a "youtube" block with title, description, tags, and playlists`);
  }
  return {
    slug,
    topic,
    ...(raw.episode !== undefined ? { episode: raw.episode } : {}),
    series: raw.series,
    title: raw.title,
    summary: raw.summary,
    level: raw.level,
    duration: raw.duration,
    durationIso: raw.durationIso,
    thumbnail: raw.thumbnail,
    thumbnailAlt: raw.thumbnailAlt,
    chapters: raw.chapters,
    cast,
    youtube: {
      title: yt.title,
      description: yt.description,
      tags: yt.tags,
      playlists: yt.playlists,
      video: String(yt.video ?? ""),
      published: yt.published ? String(yt.published) : "",
      category: yt.category ? String(yt.category) : undefined,
    },
  };
}

let cached: TopicVideo[] | undefined;

/** Every long-form video lesson in content/videos/<topic>/<slug>/video.json, ordered by episode then slug. */
export function allTopicVideos(): TopicVideo[] {
  if (cached) return cached;
  const out: TopicVideo[] = [];
  if (!existsSync(VIDEOS_DIR)) return (cached = out);
  for (const entry of readdirSync(VIDEOS_DIR, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name === "node_modules" || entry.name === "__pycache__" || entry.name.startsWith(".")) continue;
    const topic = entry.name;
    if (!isTopic(topic)) throw new Error(`content/videos/${topic}/ is not a topic in content/topics.json`);
    const topicDir = join(VIDEOS_DIR, topic);
    for (const child of readdirSync(topicDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!child.isDirectory()) continue;
      const meta = join(topicDir, child.name, "video.json");
      if (!existsSync(meta)) continue;
      const parsed = JSON.parse(readFileSync(meta, "utf8"));
      out.push(checkTopicVideo(parsed, topic, child.name));
    }
  }
  out.sort((a, b) => (a.episode ?? 999) - (b.episode ?? 999) || a.slug.localeCompare(b.slug));
  return (cached = out);
}

/** Public (published on YouTube) long-form video lessons for one topic. */
export function topicVideos(key: TopicKey): TopicVideo[] {
  return allTopicVideos().filter((v) => v.topic === key && Boolean(v.youtube.video) && Boolean(v.youtube.published));
}
