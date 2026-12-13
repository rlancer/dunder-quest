# Content by topic

Decisions made with Rob, with when they were made and what asked for them. Keep them true, and add new ones here in a PR like any other change.

## What's published is grouped by the topic it teaches, not by game

(10 December 2026; Rob asked to look at reorganising the content around topic, and chose from three options.) A **topic** is the subject a piece teaches: `python`, `javascript`, `rust`, `git`, `sql`, `regex`, `shell`, `http`, `docker`, `css`. The topics are listed in `content/topics.json`, each with its name as a sentence says it (the names in the root `AGENTS.md`'s table: "regular expressions", "the Unix shell", "HTTP and REST", "CSS layout") and the one word /quiz/'s card uses. The key is what people search for, and it's each quiz's address (`/quiz/sql/`), so no public address changes.

- **A game names its topic**: `topic` in its `game.json`. That replaced `quiz.slug` and `quiz.name`.
- **A blog post names the topics it discusses** beyond its game's: `topics: rust, git` in its front matter (`deploy/src/post.ts`). A post about a game gets that game's topic without listing it. A general post lists every topic it actually discusses, and one that discusses none ("the blog is the newsletter") lists none. The blog itself stays one folder in date order, because it's also the newsletter.
- **Why not one folder per topic** (`content/sql/{quiz.json,shorts/}`): each kind has its own tools (`verify.ts` for quizzes, `render.ts` and `voice.py` for Shorts) and its own CI job, and a blog post can span topics. So it's by kind first, then by topic.
- **What this is for**: a second game on a topic, a topic with no game yet, and a Short that teaches something beside a game's curriculum all have a place, without being filed under a game they don't belong to.

The steps, one PR each, each proved safe by building the site before and after and comparing the output byte for byte (and, for the Shorts, rendering every Short's stills before and after):

1. The topic key and the blog's tags (this file).
2. The quizzes and the Shorts move into folders by topic: `content/quiz/<topic>.json`, `content/shorts/<topic>/<short>/`. Shorts keep their names, since those are the anchors on /shorts/ and YouTube links to them.
3. A page per topic at `/learn/<topic>/` (`site/pages/learn.ts`), gathering its games, its quiz, its public Shorts and the posts that discuss it, and `/learn/` listing every topic in `content/topics.json` (topics with a released game first in release order, then topics with no game yet); every page's footer links "Learn by topic". Nothing on them is written by hand, so a new game, Short or post appears on its topic's page by itself.

(13 December 2026; Rob asked to add `mcp` — Model Context Protocol — as a learning topic right alongside the other topics before it has a game, and then asked to fill out its written lessons.) A topic without a game yet sits in `content/topics.json` with an optional `accent` colour and its logo at `site/static/img/topics/<topic>.svg`. `orderedTopics()` (`site/static/social/bar.ts`) lists every topic in `content/topics.json` — game-backed topics first in `RELEASED` order, then game-less topics in file order — so `/`, `/learn/`, the `Topics` dropdown, `/search/` and `/teachers/` pick it up automatically. Written lessons for any topic live in `content/lessons/<topic>.json` (`content/lessons/lessons.ts` validates their structure plus every JSON and TypeScript snippet), render as a syllabus on `/learn/<topic>/` and one page per lesson at `/learn/<topic>/<slug>/` (`site/pages/lessons.ts`, with interactive quick checks enhanced by `site/static/lesson-check.ts`), and are indexed in `/search/` and `sitemap.xml`. When a topic has no game, written lessons, playground, quiz or Shorts yet, `/learn/<topic>/` falls back to a "Coming soon" starter card.

## The Shorts page is split by topic

(10 December 2026; Rob found the one page of every Short far too long, 80 lessons with their code and words, and asked for it to be reorganised around topics.) `/shorts/` is now an index: a row of each topic's four newest Shorts as cards, with a link to all of them. Each topic's full lessons, with the player, the code and every word said, and the search engines' video data, are on `/shorts/<topic>/`, at the same anchors as before (`/shorts/sql/#join-not-in-null`). Links shared before the split (`/shorts/#join-not-in-null`) still work: `/shorts/` sends a known anchor on to the Short's topic page, and without a script the anchor lands on the Short's card or link. The site links to a Short at its topic's page (`shortUrl` in `site/pages/shorts.ts`). The YouTube descriptions never linked a Short's anchor, so nothing there changes.

(11 December 2026; Rob found the open "What's said" list under every Short too wordy.) A Short's words are folded into a closed **Transcript** toggle under its code, not shown open under a heading. They stay in the page, for people who can't hear the video and for search engines (the video data's `transcript` too).

## Shorts are organized and filtered by skill level

(11 December 2026; once 80 Shorts were live across all 10 topics, sorting a topic's lessons only by publish date mixed Day-1 fundamentals with intermediate gotchas and deep edge cases.) Every Short's `short.json` now carries `"level": "beginner" | "intermediate" | "advanced"` (defined in `content/shorts/levels.ts`, validated by `scripts/check_games.ts` and `site/pages/shorts.ts`, and summarized across all 10 topics in `scripts/status.ts`'s topic × skill level coverage matrix).

- **Topic pages progress from basics to deep cuts**: `/shorts/<topic>/` (`buildShortsTopic`) groups lessons into **Beginner**, **Intermediate**, and **Advanced** tiers, and `/learn/<topic>/` (`buildLearnTopic`) sorts its topic's cards in the same progression instead of reverse publish date.
- **Level badges and pure-CSS filters**: Every Short card and lesson entry displays its skill-level badge, and both `/shorts/<topic>/` and `/learn/<topic>/` provide radio filter chips (`All`, `Beginner`, `Intermediate`, `Advanced` with counts) using CSS `:has()` (matching `/blog/` and `/` without JavaScript, while keeping every anchor visible on load).
- **Index surfaces stay newest-first**: The home page's "Learn something in a minute" strip and the `/shorts/` index keep showing the newest Shorts first (with level badges on their cards) so newly published lessons stay visible at the top level.
