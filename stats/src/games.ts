// The games the stats cover, from each one's game.json (by way of the social layer's list).

import { GAMES, RELEASED } from "../../site/static/social/games.ts";

/** Game keys, oldest first. */
export const GAME_KEYS = RELEASED;
export type GameKey = (typeof GAME_KEYS)[number];
/** The one that sends its own, fuller events: deaths, scrolls and duels. */
export const DUNDER_QUEST = "dunder-quest" satisfies GameKey;

export const gameName = (key: GameKey): string => GAMES[key].name;
/** What the game calls its levels: ["shift", "shifts"]. */
export const gameUnit = (key: GameKey): [string, string] => GAMES[key].unit;
export const gameLevels = (key: GameKey) => GAMES[key].levels;
