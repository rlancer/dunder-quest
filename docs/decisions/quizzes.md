# Quizzes

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## Daily code review

In December 2026 Rob asked for daily practice for engineers who use AI. At `/daily/` the reader reviews an AI's proposed change. The same month he asked for it to be vastly improved, so each review is now a round of three questions, whether or not the suggestion has a bug:

1. **Check**: which of three examples does the AI's code get wrong, or does it get them all right?
2. **Choose**: which of three versions gets them all right?
3. **Predict**: what will the correct version return for a new input?

Rob found wording like "which test fails" confusing, so the page speaks plainly: *examples* the code gets *right* or *wrong*, what it *should return*, the *correct version*. Avoid "test case", "patch" and "merge", and say what to do in each question's hint.

Add cases in `content/daily/reviews.ts`, whose header explains the fields. `bun test site/pages/daily.test.ts` runs every version, right and wrong, in Bun, Python and SQLite, and holds the page to what they return. Choose an extra input that teaches something new, not one the explanation has already given away.

Rob also asked for dated reviews, sharing and access to previous days only. The Worker (`deploy/src/daily.ts`) releases a review at midnight Eastern time, starting December 20, 2026 (review #1). It checks dates before rendering a page or image. Keep the bank out of static assets. `/daily/archive/` links to published dates at `/daily/YYYY-MM-DD/`. The 30 cases repeat in order. Keep previous dates stable if expanding the rotation, and don't change a review's `id`: it also fixes the order of its options, which saved answers refer to.

Answers stay on the device (`site/static/lessons/daily.ts`), and nothing is sent. A round can be left and taken up again. A streak counts days whose review was started on the day itself; catching up from the archive counts as played but not towards a streak. A shared link ends in how the three questions went (`/daily/2026-12-20/101/`), never what was chosen, and lets friends play the same review. Links from before there were three questions (`solved/`, `missed/`) must keep working, and so must answers saved then, which resume at the second question.

**The reminder is a calendar event** (December 2026; Rob asked for a way to be reminded of the daily review, ideally through YouTube). The end of a round offers a daily event at a time the player picks, through Google Calendar or an `.ics` file (`content/daily/reminder.ts`), so it needs no sign-up. YouTube can't do it daily: a channel gets one post notification every 3 days, and its posts API (a pilot for selected partners in December 2026) can't make quiz posts. So YouTube brings people in, and the panel only links to the channel, for the lessons. The site has no email list ([the blog](blog.md)), so no daily emails.

## The quizzes are at /quiz/, and every answer is run

(December 2026; Rob asked for fun quizzes people could test their skills with and share the results). One quiz per topic, `content/quiz/<topic>.json` (a key of `content/topics.json`), ten questions each, asked by one of the characters of a game that teaches it (its `game`), mostly about the traps that catch people out; the address is the topic (`/quiz/python/`, `/quiz/rust/`). `site/build.ts` draws `/quiz/`, each quiz, and `/quiz/<slug>/<score>/` for every score, which is where a shared score links: its own preview card (drawn at build time with the Worker's `Pixels`, `static/img/og/quiz/`) shows the score and the rank, and it's kept out of search. `site/static/quiz.ts` plays a quiz one question at a time, then shows the score, the rank, a row of 🟩🟥 and the share buttons; without a script the page is the list with each answer behind a `<details>`. The best score stays on the player's device (localStorage); nothing is sent, so /privacy/ needn't change. **Never mark a wrong answer right**: `content/quiz/verify.ts` runs every question's code in the real tool (python3, node, rustc, git, SQLite, bash, Bun's server and fetch, a pinned Docker in a container of its own, Chrome) and fails unless it prints the right choice (its header says exactly how); CI runs it as `check (quiz)` when `content/quiz/` changes and on every push. Questions avoid output that changes between tool versions (error wording, hashes, dates), since CI's versions aren't this container's. Same homage limits as the games: homage names only, no lines from any show or film. Each game's own page links to its topic's quiz from its hero (`quizLink` in `site/pages/quiz.ts`), and the home page's subject chips lead to the quizzes. To add a topic's quiz, add its JSON, named for the topic; its address and one-word name come from `content/topics.json`. A second game on a topic shares its quiz.
