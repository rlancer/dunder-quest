// Everybody's dating profile, for the home page's speed dating (home.ts) and the
// top of each topic's page (learn.ts). The portraits are characters from the
// games and the video courses, in static/img/dates/: crops of their own sprites,
// never a stranger. A topic with a course gets
// somebody from that course, never from another topic's: hosting is the Meter
// (Hosting Nightmares), mcp is ORBIT-9 (The Switchboard), ai is Max Tokens
// (Token's Eleven), auth is Noah Entry, the guard (Deny), databases is Null, the Lieutenant's dog (Just One More JOIN), javascript is
// Jazz (Peep Scope), blood is Kor the Dumped (What We Do in the Heap), drawn by the
// series' own content/videos/blood/heap/puppets.js. Every joke is true of the
// real thing (docs/decisions/site-design.md), so check a new one before adding it.
// A new topic without a profile fails the build.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
import { SITE } from "../lib.ts";

export type Profile = {
  /** The colour behind the portrait, and the lighter circle in it. */
  wall: string; glow: string;
  bio: string; likes: string; flag: string;
  /** What follows the topic's name in the lonely hearts column. */
  ad: string;
  /** What they say once you've matched. */
  hello: string;
  /** How tall the portrait stands in its 330px photo, where it isn't a bust. */
  tall?: number;
};

export const DATES = {
  python: {
    wall: "#4d7cff", glow: "#cfe0ff",
    bio: "A simple soul with excellent posture. Everything lined up just so, four spaces from the wall.",
    likes: "Readable people", flag: "Will end the evening over one stray tab.",
    ad: "seeks someone tidy. Starts counting at 0.",
    hello: "Splendid! I’ll meet you at table 0. No, that’s the first one. We’ve been over this.",
  },
  javascript: {
    wall: "#29a35a", glow: "#c9f7c0",
    bio: "Will go along with anything. You add a number to a word, he just smiles and gives you a longer word.",
    likes: "Promises", flag: "Some of them are still pending.",
    ad: "seeks anything. Will convert.",
    hello: "I promise I’ll call you back. That’s how I do pretty much everything.",
  },
  rust: {
    wall: "#e0a11b", glow: "#fff0ae", tall: 290,
    bio: "Will lend you his pen. Will watch you hold the pen. Will ask when you’re finished with the pen.",
    likes: "Clear ownership, returned pens", flag: "Checks everything you say before he’ll let the evening start.",
    ad: "seeks borrower. Must give things back.",
    hello: "All right. But if you’re the one changing the order, nobody else is even looking at the menu.",
  },
  git: {
    wall: "#7a5cff", glow: "#d9d0ff",
    bio: "Remembers everything. Every word you said, when you said it, and what you said before you changed it.",
    likes: "Commitment, obviously", flag: "Already seeing several branches.",
    ad: "seeks commitment. Has history. Will show you it.",
    hello: "I’ve committed this moment. If it all goes wrong we can come back to exactly here.",
  },
  sql: {
    wall: "#2d8fa8", glow: "#c2ecf5",
    bio: "Turns up in a crumpled mac, asks about your tables, leaves. Comes back. Has another question.",
    likes: "Joining tables", flag: "Can’t tell if you’re NULL. Nothing equals NULL.",
    ad: "seeks someone with two tables and a common key.",
    hello: "I took the liberty of joining our two tables. It turns out we both know the waiter.",
  },
  regex: {
    wall: "#ff6a3d", glow: "#ffd9a0",
    bio: "Looking for a match. Not fussy. That’s actually the problem.",
    likes: "Dots, stars, long walks to the end of the line", flag: "Greedy. Will take the whole string unless you add a question mark.",
    ad: "seeks match. Any character considered.",
    hello: "Oh, you’ll do. Mind you, I say that to every character. Fancy a duel at noon?",
  },
  shell: {
    wall: "#c2410c", glow: "#ffd0a8",
    bio: "Big family. Everyone does one job. Everyone shouts the result at the next person.",
    likes: "Pipes, sandwiches", flag: "If all goes well, he says nothing at all.",
    ad: "seeks someone to pass things along to.",
    hello: "No news is good news! You didn’t hear from me, so it’s going great!",
  },
  http: {
    wall: "#1f9c8a", glow: "#a9f0df",
    bio: "Lovely chat, but has no memory of your last date. Or the one before. Hello! Have you met?",
    likes: "Short, direct requests", flag: "Stateless. Bring a cookie.",
    ad: "seeks someone to introduce themselves every single time.",
    hello: "200 OK! Sorry, who is this? It’s fine, just say it all again from the start.",
  },
  docker: {
    wall: "#ff9d2e", glow: "#ffe6b8",
    bio: "Has his own place. It’s a box. It’s the same box wherever he goes.",
    likes: "Travelling light", flag: "Forgets the lot when he’s replaced, unless you gave him a volume.",
    ad: "seeks someone to share an image with. Own container.",
    hello: "Come round to mine! It’ll look exactly like it does in the picture. That’s sort of my whole thing.",
  },
  css: {
    wall: "#3c9b46", glow: "#cdf2b0",
    bio: "Looks great on paper. Then you change one small thing and he’s on the other side of the room.",
    likes: "Boundaries, margins, planning permission", flag: "Says “it’s not me, it’s your specificity”.",
    ad: "seeks someone to be centred with.",
    hello: "I’ve moved everything four pixels to the left for you. I hope you’re happy.",
  },
  databases: {
    wall: "#8b5a2b", glow: "#f3d8b0", tall: 170,
    bio: "Loyal. Remembers where you put everything. Slow to find it if you never gave him an index.",
    likes: "Fetching", flag: "Might be NULL. Nobody knows. Not even him.",
    ad: "seeks someone to fetch for. Good memory.",
    hello: "Woof. (Rough translation: one row returned.)",
  },
  hosting: {
    wall: "#0f9d9d", glow: "#b8f5ea", tall: 280,
    bio: "Up all night, every night. It’s romantic until the bill comes.",
    likes: "Being available 99.9% of the time", flag: "The other 0.1% is always your launch day.",
    ad: "seeks someone to stay up with. Bills separately.",
    hello: "I’ll keep a light on for you! It’s metered, but I’ll keep it on!",
  },
  auth: {
    wall: "#5b8c3a", glow: "#e2f5b8",
    bio: "Lovely man. Doesn’t know you? No. Knows you? Also no, but he’ll say it by name.",
    likes: "Three redirects before dinner", flag: "Tends to expire in the middle of things.",
    ad: "seeks someone who is who they say they are. Bring a signed note.",
    hello: "Lovely to meet you. Now go back to the door, prove it’s you, and come in again.",
  },
  ai: {
    wall: "#ff5a5f", glow: "#ffd2c2",
    bio: "Speaks fluently on any subject, including several that don’t exist.",
    likes: "Context. All of it. Even the bit from Tuesday.", flag: "Hardly ever says “I don’t know”.",
    ad: "seeks good listener. Has read everything. Makes up the rest.",
    hello: "You’re absolutely the most interesting person here. What did you say your name was?",
  },
  mcp: {
    wall: "#d946a0", glow: "#ffd0ee", tall: 280,
    bio: "Gets on with absolutely everybody. Ask what he can do and he hands you a list.",
    likes: "Being introduced", flag: "Will read your diary if you hand him the key.",
    ad: "seeks anyone with a compatible socket.",
    hello: "Beep. Here is a list of everything I can do. Please choose one. Beep.",
  },
  blood: {
    wall: "#5b2a86", glow: "#f0c9e8",
    bio: "Can’t come in unless you invite him, in writing, in your signature. Once you do, he’s charming.",
    likes: "Being told exactly what you need", flag: "A completely different person every few days. Says he’ll settle down by 1.0.",
    ad: "seeks someone who says what they need up front.",
    hello: "You wrote me into your signature! Most people forget, and then I don’t get past the compiler.",
  },
} satisfies Record<TopicKey, Profile>;

/** Who's sitting at the table when the page opens. Everybody after that comes in a new order each visit (static/dates.ts). */
export const FIRST_DATE: TopicKey = "regex";

const portrait = (key: TopicKey) => `${key}.png`;
for (const key of Object.keys(TOPICS) as TopicKey[]) {
  if (!DATES[key]) throw new Error(`site/pages/dates.ts: "${key}" needs a profile`);
  if (!existsSync(join(SITE, "static", "img", "dates", portrait(key)))) throw new Error(`site/static/img/dates/: no portrait for "${key}"`);
}

/** Where a topic's portrait is served, under the site root at `prefix`. */
export const portraitUrl = (key: TopicKey, prefix: string): string => `${prefix}static/img/dates/${portrait(key)}`;
