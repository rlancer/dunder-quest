// What's on each channel of the site's guide (site/pages/home.ts, learn.ts):
// the painting its screen shows, and what its programme is a parody of. The
// paintings are the games' and the video courses' own backgrounds, copied to
// static/img/screens/ by site/build.ts (auth's and MCP's are there already, at a
// size for the web: the originals are theirs in content/videos/). A new
// topic without a screen, or a game without its capture and parody, fails the build.

import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
import { GAMES, RELEASED, type GameKey } from "../static/social/games.ts";
import { topicVideos } from "../../content/videos/videos.ts";
import { orderedTopics } from "../static/social/bar.ts";
import { ROOT } from "../lib.ts";

/** Each topic's painting, from the repo's root: a background with no text or menu in it, 16:9. */
export const SCREENS = {
  python: "games/dunder-quest/assets/backgrounds/title_art.png",
  javascript: "games/flatmates/assets/backgrounds/title.png",
  rust: "games/curb/assets/backgrounds/title.png",
  git: "games/prince/assets/backgrounds/title.png",
  sql: "games/lieutenant/assets/backgrounds/hotel.png",
  regex: "games/greedy/assets/backgrounds/street.png",
  shell: "games/shell/assets/backgrounds/kitchen.png",
  http: "games/nothing/assets/backgrounds/street.png",
  docker: "games/who/assets/backgrounds/title.png",
  css: "games/grid/assets/backgrounds/title.png",
  databases: "games/lieutenant/assets/backgrounds/gala.png",
  hosting: "content/videos/hosting/hosting-deploy-your-app/art/street.png",
  auth: "site/static/img/screens/auth.jpg",
  ai: "content/videos/ai/ai-first-tool-call/art/van.png",
  mcp: "site/static/img/screens/mcp.jpg",
} satisfies Record<TopicKey, string>;

/** What each game is a parody of (docs/decisions/parodies.md: name it). */
export const PARODY_OF = {
  "dunder-quest": "Monty Python and the Holy Grail",
  flatmates: "Peep Show",
  curb: "Curb Your Enthusiasm",
  prince: "Prince of Persia",
  lieutenant: "Columbo",
  greedy: "the spaghetti western",
  shell: "The Bear",
  nothing: "Seinfeld",
  who: "Doctor Who",
  grid: "Grand Designs",
} satisfies Record<GameKey, string>;

/** What playing each game looks like: a capture with its code on screen, under static/img/. */
export const IN_PLAY = {
  "dunder-quest": "shots/tour_amber_slice.png",
  flatmates: "flatmates/stage3_editor.png",
  curb: "curb/03_run.png",
  prince: "prince/commit.png",
  lieutenant: "lieutenant/query.png",
  greedy: "greedy/street.png",
  shell: "shell/pass.png",
  nothing: "nothing/order.png",
  who: "who/fleet.png",
  grid: "grid/glassbox.png",
} satisfies Record<GameKey, string>;

for (const key of Object.keys(TOPICS) as TopicKey[]) {
  if (!SCREENS[key] || !existsSync(join(ROOT, SCREENS[key]))) throw new Error(`site/pages/screens.ts: no screen for "${key}"`);
}
for (const game of RELEASED) {
  if (!IN_PLAY[game] || !PARODY_OF[game]) throw new Error(`site/pages/screens.ts: "${game}" needs its IN_PLAY and PARODY_OF`);
}

/** Where a topic's painting is served, under the site root at `prefix`. */
export const screenUrl = (key: TopicKey, prefix: string): string => `${prefix}static/img/screens/${key}${extname(SCREENS[key])}`;

/** A topic's channel number: its place in the guide, so a new game's topic takes the next one. */
export const channel = (key: TopicKey): number => orderedTopics().indexOf(key) + 1;

/** The game that teaches a topic, if there is one yet. */
export const topicGame = (key: TopicKey): GameKey | undefined => RELEASED.find((game) => GAMES[game].topic === key);

/** What's showing on a topic's channel: its game, or its video course. */
export const programme = (key: TopicKey): string => {
  const game = topicGame(key);
  return game ? GAMES[game].name : topicVideos(key)[0]?.series ?? "Coming soon";
};

/** What a topic's channel has besides its programme, as the guide lists it: "Game, 6 stages", "13 lessons". */
export function onChannel(key: TopicKey, has: { videos: number; lessons: number; play: boolean; quiz: boolean; shorts: number }): string[] {
  const game = topicGame(key);
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  return [
    game ? `Game, ${GAMES[game].levels.length} ${GAMES[game].unit[1]}` : "",
    has.videos ? n(has.videos, "video", "videos") : "",
    has.lessons ? n(has.lessons, "lesson", "lessons") : "",
    has.play ? "Live editor" : "",
    has.quiz ? "Quiz" : "",
    has.shorts ? n(has.shorts, "Short", "Shorts") : "",
  ].filter(Boolean);
}
