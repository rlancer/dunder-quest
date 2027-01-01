// Checks every game has everything the site and CI need, so a new game can't
// be half wired in (docs/playbooks/new-game.md is the list in words).
//
//   bun scripts/check_games.ts
//
// A game is a folder in games/ with a project.godot. Each one needs:
//   - games/<game>/game.json, in the shape of GameFile (site/static/social/games.ts),
//     imported there, with its key in ORDER and RELEASED, and a "topic" that's
//     in content/topics.json
//   - its notes, games/<game>/AGENTS.md and a CLAUDE.md that loads them, and
//     its rows in the root AGENTS.md and README.md
//   - its checks, games/<game>/tests/check.sh (CI's `check (<game>)`)
//   - a quiz on its topic, content/quiz/<topic>.json
//   - its page's code, site/pages/<game>/page.ts, and (for all but Dunder
//     Quest, whose page is the site's own) its place in GAME_PAGES in
//     site/build.ts, its stylesheet and playthings beside the page
//     (style.css, fun.ts), and its pictures in site/static/img/<game>/, with
//     the portraits its home-page cameo names and its trailer's thumbnail
// And every Short is in content/shorts/<topic>/<short>/, under the topic it
// teaches, with a name that starts with the "shorts" prefix of the game whose
// cast acts it (its short.json's "game"), a "level" ("beginner", "intermediate",
// or "advanced"), and its "numbers" (content/shorts/README.md) in shape if it has them.
// Exits 1 and says what's missing.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { GAMES, ORDER, RELEASED } from "../site/static/social/games.ts";
import { isTopic } from "../content/topics.ts";
import { SHORT_LEVELS, isShortLevel } from "../content/shorts/levels.ts";
import { allTopicVideos } from "../content/videos/videos.ts";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");
const problems: string[] = [];
const say = (game: string, problem: string) => problems.push(`${game}: ${problem}`);
const has = (path: string) => existsSync(join(ROOT, path));
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const HEX = /^#[0-9a-f]{6}$/;
const str = (value: unknown) => typeof value === "string" && value.length > 0;

/** What's wrong with a game.json's contents, field by field. */
export function shapeProblems(json: any): string[] {
  const out: string[] = [];
  const need = (ok: boolean, field: string) => ok || out.push(`"${field}" is missing or the wrong type`);
  for (const field of ["name", "short", "lang", "page", "play", "og", "ogAlt", "tag", "kind", "shorts"]) need(str(json[field]), field);
  need(HEX.test(json.accent ?? ""), "accent");
  need(HEX.test(json.ink ?? ""), "ink");
  need(Array.isArray(json.unit) && json.unit.length === 2 && json.unit.every(str), "unit");
  need(json.best === "time" || json.best === "tries", "best");
  if (json.collectible !== undefined) need(Array.isArray(json.collectible) && json.collectible.length === 2 && json.collectible.every(str), "collectible");
  need(Array.isArray(json.levels) && json.levels.length > 0, "levels");
  (json.levels ?? []).forEach((level: any, i: number) => {
    need(level.id === i + 1, `levels[${i}].id`);
    need(str(level.name) && str(level.lesson), `levels[${i}]`);
    if (level.max !== undefined) need(Number.isInteger(level.max) && level.max > 0, `levels[${i}].max`);
  });
  need(str(json.topic) && isTopic(json.topic), "topic");
  need(json.home && str(json.home.more) && str(json.home.hook) && typeof json.home.cameo === "object", "home");
  const trailer = json.trailer ?? {};
  need(typeof trailer.youtube === "string" && ["thumb", "thumbAlt", "download", "playlist", "master"].every((k) => str(trailer[k])), "trailer");
  const cert = json.certificate ?? {};
  need(["bg", "panel", "ink", "title", "muted", "accent", "seal", "sealInk"].every((k) => HEX.test(cert[k] ?? "")), "certificate");
  return out;
}

/** What's wrong with a Short's "numbers", its first look at YouTube Studio's figures (content/shorts/README.md). */
export function numbersProblems(numbers: any): string[] {
  if (numbers === undefined) return [];
  const out: string[] = [];
  if (!/^\d{4}-\d\d-\d\d$/.test(numbers?.on ?? "")) out.push(`needs "on", the day they were read, YYYY-MM-DD`);
  if (!Number.isInteger(numbers?.views) || numbers.views < 0) out.push(`needs "views", a whole number`);
  if (numbers?.viewedPct !== undefined && !(typeof numbers.viewedPct === "number" && numbers.viewedPct >= 0 && numbers.viewedPct <= 100)) out.push(`"viewedPct" is a percentage`);
  if (numbers?.avgSeconds !== undefined && !(typeof numbers.avgSeconds === "number" && numbers.avgSeconds >= 0)) out.push(`"avgSeconds" is a number of seconds`);
  return out;
}

export function check(): string[] {
  const folders = readdirSync(join(ROOT, "games")).filter((name) => has(`games/${name}/project.godot`)).sort();
  const agents = read("AGENTS.md");
  const readme = read("README.md");
  const build = read("site/build.ts");

  for (const game of folders) {
    const dir = `games/${game}`;
    if (!has(`${dir}/game.json`)) { say(game, `no ${dir}/game.json`); continue; }
    let json: any;
    try { json = JSON.parse(read(`${dir}/game.json`)); } catch (error) { say(game, `${dir}/game.json doesn't parse: ${error}`); continue; }
    for (const problem of shapeProblems(json)) say(game, `${dir}/game.json: ${problem}`);
    if (!(game in GAMES)) say(game, "its game.json isn't imported in site/static/social/games.ts");
    if (!ORDER.includes(game as never)) say(game, "its key isn't in ORDER (site/static/social/games.ts)");
    if (!RELEASED.includes(game as never)) say(game, "its key isn't in RELEASED (site/static/social/games.ts)");

    if (!has(`${dir}/tests/check.sh`)) say(game, `no ${dir}/tests/check.sh, so CI has no check for it`);
    if (!has(`${dir}/AGENTS.md`)) say(game, `no ${dir}/AGENTS.md, its notes`);
    if (!has(`${dir}/CLAUDE.md`) || !read(`${dir}/CLAUDE.md`).includes("@AGENTS.md")) say(game, `no ${dir}/CLAUDE.md that loads @AGENTS.md`);
    if (!agents.includes(`games/${game}/AGENTS.md`)) say(game, "no row in the root AGENTS.md's table of games");
    if (!readme.includes(`games/${game}/`)) say(game, "no row in README.md's table of folders");

    if (!has(`content/quiz/${json.topic}.json`)) say(game, `no quiz on its topic, content/quiz/${json.topic}.json`);

    const page = `site/pages/${game}`;
    if (!has(`${page}/page.ts`)) say(game, `no page, ${page}/page.ts`);
    if (game === "dunder-quest") continue; // its page is the site's own
    if (json.page !== `/${game}/` || json.play !== `/${game}/play/`) say(game, `its page should be /${game}/ and its game /${game}/play/`);
    if (!new RegExp(`^  "?${game}"?: \\{ build: `, "m").test(build)) say(game, "its page isn't in GAME_PAGES in site/build.ts");
    if (!has(`${page}/style.css`)) say(game, `no stylesheet, ${page}/style.css`);
    if (!has(`${page}/fun.ts`)) say(game, `no playthings, ${page}/fun.ts`);
    const img = `site/static/img/${game}`;
    if (!has(img)) say(game, `no pictures, ${img}/`);
    const cameo = json.home?.cameo ?? {};
    for (const file of [...(cameo.peek ?? []), ...(cameo.trundle ? [cameo.trundle] : [])]) {
      if (!has(`${img}/${file}`)) say(game, `its cameo's ${file} isn't in ${img}/`);
    }
    if (json.trailer?.thumb && !has(`site/static/img/${json.trailer.thumb}`)) say(game, `its trailer thumbnail site/static/img/${json.trailer.thumb} is missing`);
  }

  for (const key of Object.keys(GAMES)) {
    if (!folders.includes(key)) say(key, `site/static/social/games.ts imports it, but games/${key}/ has no project.godot`);
  }

  const shorts = "content/shorts";
  // node_modules/ is Playwright, installed with Bun for the renderer (content/shorts/package.json).
  for (const topic of readdirSync(join(ROOT, shorts), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "node_modules").map((d) => d.name)) {
    if (!isTopic(topic)) { say(topic, `${shorts}/${topic}/ isn't a topic in content/topics.json`); continue; }
    for (const name of readdirSync(join(ROOT, shorts, topic))) {
      const where = `${shorts}/${topic}/${name}`;
      if (!has(`${where}/short.json`)) { say(topic, `${where}/ has no short.json`); continue; }
      let json: any;
      try { json = JSON.parse(read(`${where}/short.json`)); } catch (error) { say(topic, `${where}/short.json doesn't parse: ${error}`); continue; }
      if (json.game !== undefined) {
        if (!(json.game in GAMES)) { say(topic, `${where}/short.json: "game" ${json.game} isn't a game's key`); continue; }
        const prefix = (GAMES as any)[json.game].shorts;
        if (!name.startsWith(`${prefix}-`)) say(topic, `${where}: a ${json.game} Short's name starts with "${prefix}-"`);
      } else {
        if (!str(json.series)) say(topic, `${where}/short.json: needs either "game" or a "series" name`);
        if (!name.startsWith(`${topic}-`)) say(topic, `${where}: a topic-native ${topic} Short's name starts with "${topic}-"`);
      }
      if (!isShortLevel(json.level)) say(topic, `${where}/short.json: "level" must be one of ${SHORT_LEVELS.join(", ")}`);
      for (const problem of numbersProblems(json.numbers)) say(topic, `${where}/short.json: "numbers" ${problem}`);
    }
  }
  // Collect voices already used by games and Shorts so long-form video lessons
  // never reuse a voice belonging to another character (docs/decisions/assets-and-music.md).
  const usedVoices = new Map<string, string>();
  // Returning game/Shorts casts keep their own voices in long-form videos of the same series.
  const returningCast = new Map<string, string>();
  const detectives = JSON.parse(read("games/lieutenant/data/cases.json")).cast;
  for (const game of folders) {
    const voicePy = `games/${game}/tools/voice.py`;
    if (!has(voicePy)) continue;
    const block = read(voicePy).match(/VOICES\s*=\s*\{([^}]+)\}/s)?.[1] ?? "";
    for (const m of block.matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g)) {
      const voice = m[2].toLowerCase();
      if (game === "lieutenant" && detectives[m[1]]) {
        returningCast.set(`Just One More JOIN:${m[1]}`, `${detectives[m[1]].name}:${voice}`);
      }
      if (!usedVoices.has(voice)) usedVoices.set(voice, `${game}.${m[1]}`);
    }
  }
  for (const topic of readdirSync(join(ROOT, shorts), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "node_modules").map((d) => d.name)) {
    if (!isTopic(topic)) continue;
    for (const name of readdirSync(join(ROOT, shorts, topic))) {
      const where = `${shorts}/${topic}/${name}/short.json`;
      if (!has(where)) continue;
      try {
        const json = JSON.parse(read(where));
        for (const [who, info] of Object.entries<any>(json.cast ?? {})) {
          if (typeof info?.voice === "string" && info.voice) {
            const voice = info.voice.toLowerCase();
            if (topic === "javascript" && json.game === "flatmates") {
              returningCast.set(`Peep Scope:${who}`, `${info.name}:${voice}`);
            }
            if (topic === "rust" && name === "curb-rewrite-python-index" && json.game === "curb") {
              returningCast.set(`Curb Your Oxidation:${who}`, `${info.name}:${voice}`);
            }
            if (topic === "git" && json.game === "prince" && who !== "narrator") {
              returningCast.set(`Prince of Versions:${who}`, `${info.name}:${voice}`);
            }
            if (["hosting Hosting Nightmares", "blood What We Do in the Heap"].includes(`${topic} ${json.series}`) && !usedVoices.has(voice)) {
              returningCast.set(`${json.series}:${who}`, `${info.name}:${voice}`);
            }
            if (!usedVoices.has(voice)) usedVoices.set(voice, `${topic}/${name}.${who}`);
          }
        }
      } catch { /* reported above */ }
    }
  }

  try {
    const videoVoices = new Map<string, string>();
    for (const video of allTopicVideos()) {
      if (!has(`site/static/img/${video.thumbnail}`)) {
        say(video.slug, `thumbnail site/static/img/${video.thumbnail} is missing`);
      }
      for (const [who, info] of Object.entries(video.cast)) {
        const voice = info.voice.toLowerCase();
        const charKey = `${video.series}:${who}`;
        const existingOther = usedVoices.get(voice);
        const returning = returningCast.get(charKey) === `${info.name}:${voice}`;
        if (existingOther && !returning) {
          say(video.slug, `cast.${who} (${info.name}) reuses voice "${info.voice}" already used by ${existingOther}`);
        }
        const existingVideo = videoVoices.get(voice);
        // These casts shared stock voices in the games and Shorts before the
        // rule, and only the original characters can return.
        const grandfathered = [
          ["Just One More JOIN:brandt", "Peep Scope:jazz"],
          ["Curb Your Oxidation:sharon", "Just One More JOIN:bannister"],
          ["Prince of Versions:vizier", "Peep Scope:jazz"],
          ["Prince of Versions:princess", "Just One More JOIN:harrow"],
        ];
        const returningPair = returning && existingVideo && returningCast.has(existingVideo)
          && grandfathered.some((g) => g.includes(existingVideo) && g.includes(charKey));
        if (existingVideo && existingVideo !== charKey && !returningPair) {
          say(video.slug, `cast.${who} (${info.name}) reuses voice "${info.voice}" already used by ${existingVideo}`);
        }
        videoVoices.set(voice, charKey);
      }
    }
  } catch (error) {
    say("videos", String(error));
  }
  return problems;
}

if (import.meta.main) {
  const found = check();
  if (found.length) {
    console.error(`${found.length} thing(s) missing (docs/playbooks/new-game.md has the list):\n${found.map((p) => `  ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`every game has what it needs (${Object.keys(GAMES).length} games)`);
}
