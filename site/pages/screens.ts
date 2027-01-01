// Each topic's painting, for its card on /learn/ (learn.ts). The
// paintings are the games' and the video courses' own backgrounds, copied to
// static/img/screens/ by site/build.ts (auth's and MCP's are there already, at a
// size for the web: MCP's original is in content/videos/, and auth's is drawn by
// content/videos/auth/deny/tools/site.ts). A new
// topic without a painting fails the build.

import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import { TOPICS, type TopicKey } from "../../content/topics.ts";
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
  blood: "content/videos/blood/heap/art/parlour.jpg",
} satisfies Record<TopicKey, string>;

for (const key of Object.keys(TOPICS) as TopicKey[]) {
  if (!SCREENS[key] || !existsSync(join(ROOT, SCREENS[key]))) throw new Error(`site/pages/screens.ts: no painting for "${key}"`);
}

/** Where a topic's painting is served, under the site root at `prefix`. */
export const screenUrl = (key: TopicKey, prefix: string): string => `${prefix}static/img/screens/${key}${extname(SCREENS[key])}`;
