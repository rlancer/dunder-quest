// The subjects the games teach, keyed the way people search for them: the
// key is each quiz's address (/quiz/<topic>/). Each game's game.json names its
// topic; a blog post names the topics it discusses (`topics:` in its front
// matter). A topic can have more than one game, or none yet.
// docs/decisions/content-by-topic.md says why content is grouped this way.

import TOPIC_FILE from "./topics.json";

export type Topic = {
  /** The subject as a sentence names it: "regular expressions", "the Unix shell". */
  name: string;
  /** The subject in a word, for /quiz/'s card and compact navigation labels: "Regex". */
  word: string;
  /** A short plain-English summary of what you learn: "SELECT, JOINs, GROUP BY & NULLs". */
  tagline: string;
  /** Accent colour for topics that do not have a game yet (games provide their own accent). */
  accent?: string;
};

export type TopicKey = keyof typeof TOPIC_FILE;

/** Every topic: topics with a game first in release order, then topics without a game yet. */
export const TOPICS = TOPIC_FILE as Record<TopicKey, Topic>;

export const isTopic = (key: string): key is TopicKey => Object.hasOwn(TOPICS, key);

/** "Regular expressions", "The Unix shell": a topic's name at the start of a heading. */
export const topicTitle = (key: TopicKey) => TOPICS[key].name.replace(/^./, (c) => c.toUpperCase());
