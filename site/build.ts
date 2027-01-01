/**
 * Build the Dunder Quest website into a static folder.
 *
 * This file only puts the pages where they go: each page is made by its own
 * module in site/pages/, and what they all share (the page frame, escaping,
 * the social layer's tags) is in site/lib.ts.
 *
 *   pages/home.ts            the site root: speed dating, the videos, every topic
 *   pages/<game>/page.ts     each game's page at /<game>/, its play page's tags,
 *                            its trailer's facts and upload copy; beside it its
 *                            style.css (static/<game>.css) and its playthings,
 *                            fun.ts (static/fun/<game>.js). Dunder Quest's is
 *                            /dunder-quest/, with its lessons and guide.
 *   pages/watch.ts           /videos/, and how every page shows a video
 *   pages/blog.ts, quiz.ts, shorts.ts, learn.ts, social.ts, legal.ts, not-found.ts
 *   pages/try.ts             the playground on a topic's page (content/try/), run by
 *                            static/try.ts and its workers in static/worker/
 *   pages/brand/             the brand kit, the trailers and the YouTube forms
 *   pages/shared/            what the playthings share (browser code)
 *
 * The web export of each game goes in its `play/` (`scripts/export_web.sh`
 * puts it there and runs this with the game's flag to tag the page).
 *
 *     bun site/build.ts build/site
 *     bun site/build.ts --play build/site/play/index.html
 *     bun site/build.ts --<game> build/site/<game>/play/index.html
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { SKY_ART } from "./sky.ts";
import { TOPICS, type TopicKey } from "../content/topics.ts";
import { QUESTIONS } from "../content/quiz/quiz.ts";
import { GAMES, RELEASED, type GameKey } from "./static/social/games.ts";
import { CURB, FLATMATES, GREEDY, GRID, LIEUTENANT, NOTHING, PRINCE, QUEST, QUEST_PAGE, ROOT, SHELL, SITE, SITE_URL, WHO, read, write } from "./lib.ts";
import { FONTS, IMAGES, SHOTS, STAGES, buildGuide, buildHome, buildLesson, buildLessonsIndex, tagPlayPage } from "./pages/dunder-quest/page.ts";
import { CAMEO_SCENES, CAMEO_SHEETS, buildSplash } from "./pages/home.ts";
import { SCREENS } from "./pages/screens.ts";
import { buildAbout } from "./pages/about.ts";
import { buildSearch, buildSearchIndex } from "./pages/search.ts";
import { buildTeachers } from "./pages/teachers.ts";
import { buildFeedback, buildLeaderboards, buildMe } from "./pages/social.ts";
import { buildBlogFeed, buildBlogIndex, buildBlogPost, checkPostLinks, loadPosts } from "./pages/blog.ts";
import { buildPrivacy, buildTerms } from "./pages/legal.ts";
import { allTopicLessons } from "../content/lessons/lessons.ts";
import { allShorts, buildShorts, buildShortsTopic, initLiveShorts, shortTopics } from "./pages/shorts.ts";
import { buildLearnIndex, buildLearnTopic, learnTopics, topicAccent } from "./pages/learn.ts";
import { buildVideos } from "./pages/watch.ts";
import { buildTopicLesson } from "./pages/lessons.ts";
import { shiftFiles } from "./pages/shift.ts";
import { allQuizzes, buildQuiz, buildQuizIndex, buildQuizScore, quizIndexPng, quizPng, quizSlug } from "./pages/quiz.ts";
import { buildBrand, buildBrandArt, buildBrandIdentity, buildBrandLaunch } from "./pages/brand/kit.ts";
import { buildPrince, tagPrincePage } from "./pages/prince/page.ts";
import { buildFlatmates, tagFlatmatesPage } from "./pages/flatmates/page.ts";
import { buildCurb, tagCurbPage } from "./pages/curb/page.ts";
import { buildLieutenant, tagLieutenantPage } from "./pages/lieutenant/page.ts";
import { buildGreedy, tagGreedyPage } from "./pages/greedy/page.ts";
import { buildShell, tagShellPage } from "./pages/shell/page.ts";
import { buildNothing, tagNothingPage } from "./pages/nothing/page.ts";
import { buildWho, tagWhoPage } from "./pages/who/page.ts";
import { buildGrid, tagGridPage } from "./pages/grid/page.ts";
import { buildBrandCurb, buildBrandFlatmates, buildBrandPrince } from "./pages/brand/games.ts";
import { UPLOADS, buildBrandTrailers, buildBrandYoutube } from "./pages/brand/youtube.ts";
import { build404 } from "./pages/not-found.ts";

// Lesson pages renamed in the Holy Grail rework: old slug -> new slug. Their
// old addresses were already shared, so `_redirects` keeps them working.
const OLD_SLUGS: Record<string, string> = {
  "amber-hollow": "shrubbery-wood",
  "cinder-span": "cheese-shoppe",
  "kiln-mouth": "cave-of-the-bunny",
  "smelters-fork": "ministry-of-walks",
  "bellows-bridge": "bridge-of-peril",
  "crucible-crown": "castle-aargh",
};


/** Every game's page but Dunder Quest's, by its key: what builds site/pages/<game>/page.ts's page at
 * /<game>/, and what tags its export's play page (`--<game>`, run by scripts/export_web.sh). */
const GAME_PAGES: Record<Exclude<GameKey, "dunder-quest">, { build: (prefix: string) => string; tag: (index: string) => void }> = {
  flatmates: { build: buildFlatmates, tag: tagFlatmatesPage },
  curb: { build: buildCurb, tag: tagCurbPage },
  prince: { build: buildPrince, tag: tagPrincePage },
  lieutenant: { build: buildLieutenant, tag: tagLieutenantPage },
  greedy: { build: buildGreedy, tag: tagGreedyPage },
  shell: { build: buildShell, tag: tagShellPage },
  nothing: { build: buildNothing, tag: tagNothingPage },
  who: { build: buildWho, tag: tagWhoPage },
  grid: { build: buildGrid, tag: tagGridPage },
};

/** What Pyodide loads to start Python with its standard library, from the `pyodide` package. */
const PYODIDE_FILES = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

async function buildScripts(statics: string): Promise<void> {
  // The SQL and Python playgrounds use SQLite's and Pyodide's packages (site/package.json).
  if (!existsSync(join(SITE, "node_modules", "@sqlite.org", "sqlite-wasm")) || !existsSync(join(SITE, "node_modules", "pyodide"))) {
    const installed = Bun.spawnSync(["bun", "install", "--frozen-lockfile"], { cwd: SITE, stdout: "inherit", stderr: "inherit" });
    if (!installed.success) throw new Error("Couldn't install the site's packages: run `bun install` in site/");
  }
  const dir = join(SITE, "static");
  const ts = (sub: string) => readdirSync(join(dir, sub)).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts")).map((f) => join(dir, sub, f));
  const builds = [
    Bun.build({
      entrypoints: ts("social"), root: dir, outdir: statics, target: "browser", format: "esm", splitting: true,
      naming: { entry: "[dir]/[name].[ext]", chunk: "social/chunk-[hash].[ext]" },
    }),
    Bun.build({ entrypoints: ts("."), root: dir, outdir: statics, target: "browser", format: "iife", naming: "[dir]/[name].[ext]" }),
    // Each game page's playthings (pages/<game>/fun.ts) are a page script too,
    // served as static/fun/<game>.js; what they share is in pages/shared/.
    ...Object.keys(GAME_PAGES).map((game) => Bun.build({
      entrypoints: [join(SITE, "pages", game, "fun.ts")], outdir: join(statics, "fun"), target: "browser", format: "iife", naming: `${game}.[ext]`,
    })),
    // The playgrounds' workers (static/try.ts starts them): the JavaScript and
    // regex one a classic worker, which a REPL needs for importScripts; the
    // SQLite and Python ones module workers, as their WebAssembly packages are modules.
    Bun.build({ entrypoints: [join(dir, "worker", "js.ts")], outdir: join(statics, "worker"), target: "browser", format: "iife", naming: "[name].[ext]" }),
    Bun.build({ entrypoints: [join(dir, "worker", "sqlite.ts"), join(dir, "worker", "python.ts")], outdir: join(statics, "worker"), target: "browser", format: "esm", naming: "[name].[ext]" }),
  ];
  for (const result of await Promise.all(builds)) {
    if (!result.success) throw new AggregateError(result.logs, "Couldn't compile the browser code in site/static");
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const tag: Record<string, (index: string) => void> = {
    "--play": tagPlayPage,
    ...Object.fromEntries(Object.entries(GAME_PAGES).map(([game, { tag }]) => [`--${game}`, tag])),
  };
  if (args[0] in tag) {
    tag[args[0]](args[1]);
    return;
  }
  const out = resolve(args[0] ?? join(ROOT, "build", "site"));
  mkdirSync(out, { recursive: true });
  const bank = JSON.parse(read(join(QUEST, "data", "lessons.json")));

  const statics = join(out, "static");
  if (existsSync(statics)) rmSync(statics, { recursive: true });
  // Everything but the TypeScript is copied as it is; buildScripts compiles that.
  cpSync(join(SITE, "static"), statics, { recursive: true, filter: (src) => !src.endsWith(".ts") });
  for (const key of Object.keys(TOPICS) as TopicKey[]) {
    if (!existsSync(join(statics, "img", "topics", `${key}.svg`))) {
      throw new Error(`Missing topic logo: site/static/img/topics/${key}.svg`);
    }
  }
  // Each game page's stylesheet lives beside its page code and is served as static/<game>.css.
  for (const game of Object.keys(GAME_PAGES)) copyFileSync(join(SITE, "pages", game, "style.css"), join(statics, `${game}.css`));
  await buildScripts(statics);
  // SQLite compiled to WebAssembly, for the SQL playground's worker (static/worker/sqlite.ts).
  mkdirSync(join(statics, "vendor"), { recursive: true });
  copyFileSync(join(SITE, "node_modules", "@sqlite.org", "sqlite-wasm", "dist", "sqlite3.wasm"), join(statics, "vendor", "sqlite3.wasm"));
  // CPython compiled to WebAssembly (Pyodide), for the Python playground's worker (static/worker/python.ts):
  // only what loading it and the standard library need, so nothing is fetched from anywhere else.
  mkdirSync(join(statics, "vendor", "pyodide"), { recursive: true });
  for (const file of PYODIDE_FILES) copyFileSync(join(SITE, "node_modules", "pyodide", file), join(statics, "vendor", "pyodide", file));
  // The Blood lessons' day shift: the cast's faces, and a Blood program compiled to WebAssembly (pages/shift.ts).
  for (const [name, data] of Object.entries(shiftFiles())) {
    mkdirSync(dirname(join(statics, name)), { recursive: true });
    writeFileSync(join(statics, name), data);
  }
  copyFileSync(join(SITE, "favicon.ico"), join(out, "favicon.ico")); // painted by tools/make_og.py
  for (const [name, src] of Object.entries(IMAGES)) copyFileSync(join(QUEST, src), join(statics, "img", name));
  mkdirSync(join(statics, "img", "cameo"), { recursive: true }); // the home page's characters
  for (const [game, name] of CAMEO_SHEETS) copyFileSync(join(game, "assets", "sprites", `${name}.png`), join(statics, "img", "cameo", `${name}.png`));
  for (const name of CAMEO_SCENES) for (const layer of ["far", "mid", "near"]) {
    copyFileSync(join(QUEST, "assets", "backgrounds", `${name}_${layer}.png`), join(statics, "img", "cameo", `${name}_${layer}.png`));
  }
  mkdirSync(join(statics, "img", "screens"), { recursive: true }); // each topic's painting (site/pages/screens.ts)
  for (const [key, src] of Object.entries(SCREENS)) copyFileSync(join(ROOT, src), join(statics, "img", "screens", `${key}${extname(src)}`));
  mkdirSync(join(statics, "img", "sky"), { recursive: true }); // the coins, the cursor and the sky (site/sky.ts)
  for (const [name, svg] of Object.entries(SKY_ART)) write(join(statics, "img", "sky", name), svg);
  mkdirSync(join(statics, "img", "shots"), { recursive: true });
  for (const name of [...SHOTS, ...STAGES.map((s) => s.shot)]) {
    copyFileSync(join(QUEST, "tests", "shots", name), join(statics, "img", "shots", name));
  }
  mkdirSync(join(statics, "fonts"), { recursive: true });
  for (const [name, src] of Object.entries(FONTS)) copyFileSync(join(QUEST, src), join(statics, "fonts", name));
  copyFileSync(join(CURB, "assets", "fonts", "LibreFranklin.ttf"), join(statics, "fonts", "LibreFranklin.ttf"));
  for (const font of ["Rye", "VT323", "PixelifySans"]) { // the regex game's faces, for greedy.css
    copyFileSync(join(GREEDY, "assets", "fonts", `${font}.ttf`), join(statics, "fonts", `${font}.ttf`));
  }
  copyFileSync(join(SHELL, "assets", "fonts", "BebasNeue.ttf"), join(statics, "fonts", "BebasNeue.ttf")); // the shell game's titles, for shell.css
  copyFileSync(join(NOTHING, "assets", "fonts", "Righteous.ttf"), join(statics, "fonts", "Righteous.ttf")); // the HTTP game's titles, for nothing.css
  copyFileSync(join(WHO, "assets", "fonts", "Audiowide.ttf"), join(statics, "fonts", "Audiowide.ttf")); // the Docker game's titles, for who.css
  copyFileSync(join(GRID, "assets", "fonts", "JosefinSans.ttf"), join(statics, "fonts", "JosefinSans.ttf")); // the CSS game's titles, for grid.css
  for (const [game, folder] of [[CURB, "curb"], [FLATMATES, "flatmates"], [PRINCE, "prince"], [LIEUTENANT, "lieutenant"], [GREEDY, "greedy"], [SHELL, "shell"], [NOTHING, "nothing"], [WHO, "who"], [GRID, "grid"]]) { // their icons, for the brand kit and the tab
    copyFileSync(join(game, "icon.svg"), join(statics, "img", folder, "icon.svg"));
  }

  await initLiveShorts();
  const posts = loadPosts();
  write(join(out, "index.html"), buildSplash(posts, ""));
  write(join(out, QUEST_PAGE, "index.html"), buildHome(bank, "../"));
  write(join(out, "lessons", "index.html"), buildLessonsIndex(bank, "../"));
  for (const stage of STAGES) {
    write(join(out, "lessons", stage.slug, "index.html"), buildLesson(stage, bank[String(stage.id)], "../../"));
  }
  write(join(out, "guide", "index.html"), buildGuide("../"));
  write(join(out, "brand", "index.html"), buildBrand("../"));
  const brand: [string, (prefix: string) => string][] = [["identity", buildBrandIdentity], ["art", buildBrandArt],
    ["curb", buildBrandCurb], ["flatmates", buildBrandFlatmates], ["prince", buildBrandPrince],
    ["trailers", buildBrandTrailers],
    ["youtube", buildBrandYoutube], ["launch", buildBrandLaunch]];
  for (const [slug, build] of brand) write(join(out, "brand", slug, "index.html"), build("../../"));
  write(join(out, "brand", "youtube", "uploads.json"), JSON.stringify(Object.fromEntries(UPLOADS.map((u) => [u.game, {
    name: u.name, video: u.video, title: u.title, description: u.description,
    tags: u.tags.split(", "), playlist: u.playlist, master: u.master,
    thumbnail: u.master.replace(/[^/]+$/, u.download) }])), null, 2) + "\n");
  for (const [game, { build }] of Object.entries(GAME_PAGES)) write(join(out, game, "index.html"), build("../"));
  write(join(out, "leaderboards", "index.html"), buildLeaderboards("../"));
  write(join(out, "me", "index.html"), buildMe("../"));
  write(join(out, "privacy", "index.html"), buildPrivacy("../"));
  write(join(out, "terms", "index.html"), buildTerms("../"));
  // Each Short's picture is a frame of it (render.ts --cover), or until it has one, the art its first frame is drawn on.
  mkdirSync(join(statics, "img", "shorts"), { recursive: true });
  for (const short of allShorts()) copyFileSync(join(ROOT, short.cover ?? short.background), join(statics, "img", "shorts", `${short.name}.${short.cover ? "webp" : "png"}`));
  write(join(out, "videos", "index.html"), buildVideos("../"));
  write(join(out, "shorts", "index.html"), buildShorts(allShorts(), "../"));
  for (const key of shortTopics(allShorts())) write(join(out, "shorts", key, "index.html"), buildShortsTopic(key, allShorts(), "../../"));
  write(join(out, "learn", "index.html"), buildLearnIndex(posts, "../"));
  for (const key of learnTopics()) write(join(out, "learn", key, "index.html"), buildLearnTopic(key, posts, "../../"));
  const topicLessonBanks = allTopicLessons();
  for (const [key, lessonBank] of topicLessonBanks) {
    const accent = topicAccent(key);
    lessonBank.lessons.forEach((lesson, i) => {
      write(join(out, "learn", key, lesson.slug, "index.html"), buildTopicLesson(key, lessonBank, i, accent, "../../../"));
    });
  }
  const quizzes = allQuizzes();
  mkdirSync(join(statics, "img", "og", "quiz"), { recursive: true });
  writeFileSync(join(statics, "img", "og", "quiz", "index.png"), await quizIndexPng(quizzes));
  write(join(out, "quiz", "index.html"), buildQuizIndex(quizzes, "../"));
  // /daily/ is rendered by the Worker. Never copy unreleased reviews to assets.
  for (const quiz of quizzes) {
    const slug = quizSlug(quiz);
    write(join(out, "quiz", slug, "index.html"), buildQuiz(quiz, quizzes, "../../"));
    writeFileSync(join(statics, "img", "og", "quiz", `${slug}.png`), await quizPng(quiz, null));
    for (let score = 0; score <= QUESTIONS; score++) {
      write(join(out, "quiz", slug, String(score), "index.html"), buildQuizScore(quiz, score, "../../../"));
      writeFileSync(join(statics, "img", "og", "quiz", `${slug}-${score}.png`), await quizPng(quiz, score));
    }
  }
  write(join(out, "feedback", "index.html"), buildFeedback("../"));
  write(join(out, "about", "index.html"), buildAbout("../"));
  write(join(out, "teachers", "index.html"), buildTeachers("../"));
  const searchEntries = buildSearchIndex(posts);
  write(join(statics, "search-index.json"), JSON.stringify(searchEntries));
  write(join(out, "search", "index.html"), buildSearch(searchEntries.length, "../"));
  write(join(out, "blog", "index.html"), buildBlogIndex(posts, "../"));
  for (const post of posts) write(join(out, "blog", post.slug, "index.html"), buildBlogPost(post, posts, "../../"));
  write(join(out, "blog", "feed.xml"), buildBlogFeed(posts));
  checkPostLinks(posts, out);
  write(join(out, "404.html"), build404("/"));
  const sitemapPaths = [
    "",
    "learn/",
    "videos/",
    ...learnTopics().map((key) => `learn/${key}/`),
    ...[...topicLessonBanks.entries()].flatMap(([key, lessonBank]) =>
      lessonBank.lessons.map((lesson) => `learn/${key}/${lesson.slug}/`),
    ),
    "quiz/",
    "daily/",
    ...quizzes.map((q) => `quiz/${quizSlug(q)}/`),
    "shorts/",
    ...shortTopics(allShorts()).map((key) => `shorts/${key}/`),
    ...RELEASED.flatMap((key) => [GAMES[key].page.slice(1), GAMES[key].play.slice(1)]),
    "lessons/",
    ...STAGES.map((stage) => `lessons/${stage.slug}/`),
    "guide/",
    "leaderboards/",
    "blog/",
    ...posts.map((post) => `blog/${post.slug}/`),
    "about/",
    "teachers/",
    "search/",
    "feedback/",
    "privacy/",
    "terms/",
  ];
  const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  write(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths.map((p) => `  <url><loc>${xmlEsc(`${SITE_URL}${p}`)}</loc></url>`).join("\n")}\n</urlset>\n`);
  write(join(out, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /brand/\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  write(join(out, "_redirects"), Object.entries(OLD_SLUGS).map(([old, slug]) =>
    `/lessons/${old}/ /lessons/${slug}/ 301\n/lessons/${old} /lessons/${slug}/ 301\n`).join("")
    // A post that was taken down: its address was in the feed.
    + "/blog/why-a-learning-game/ /blog/ 301\n/blog/why-a-learning-game /blog/ 301\n"
    // The Dunder Club, an email list, closed in December 2026.
    + "/club /blog/ 301\n/club/* /blog/ 301\n");
  console.log(`site built into ${out}`);
}

await main();
