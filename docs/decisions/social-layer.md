# The social layer: players, progress, leaderboards and feedback

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## Every game shares one social layer

(November 2026; Rob asked for leaderboards, shareable certificates, saved progress and captioned screenshots, without email-code sign-in). No sign-up: the first cleared level makes an anonymous player with a silly name, and Google sign-in is optional, keeping only the account number. Each game's `Social` autoload (`core/social.gd`, Dunder Quest's `common/social.gd`) syncs its own save file through `site/static/social/play.ts`; the Worker in `deploy/src/` keeps players, saves, boards, certificates and screenshots in D1 and draws the certificate and profile images itself. A new game needs its `games/<game>/game.json` (levels, best time or tries), imported in `site/static/social/games.ts` with its key in `ORDER` and on the end of `RELEASED`, a `social.gd` first among its autoloads, and its `tagGamePage` call given the game's key. Details, moderation and the Google setup are in [deploy/README.md](../../deploy/README.md). Google sign-in is on: its OAuth client is in Rob's Google Cloud project "Dunder Quest" (`dunder-quest`), and its ID is `GOOGLE_CLIENT_ID` in `deploy/cloudflare.config.ts`. Google's consent screen links to /privacy/ (`buildPrivacy`), so keep that page true to what the Worker keeps.

## The social layer has three places with fixed names

(see `docs/social-ia.md`): **Your progress** (`/me/`, private; every "me" link goes there), the **public profile** (`/u/<id>`) and **Leaderboards** (in the site bar). Never call `/me/` "Your profile". A player's face is the pixel avatar from their id (`site/static/social/avatar.ts`), never Google's picture, which isn't stored. No sign-up, ever: before the first clear the play chip says "Guest", not "Sign in".

## Players can send feedback, to a private inbox

(November 2026, Rob's design canvas). The speech bubble in every play page's toolbar opens the form over the game, with the game and the level the player is up to filled in; `/feedback/` has it too, and every page's footer links there. No sign-up: guests can send it. Players never see each other's: Rob reads it at `/admin/feedback` in the stats app, which binds the social D1 databases. Spam defence is the honeypot, the per-IP `WRITE_LIMITER` and Cloudflare Turnstile (optional until its widget is set up; see `deploy/README.md`). No AI moderation yet: AI triage is deferred to issue #114, which would add status and score columns. Keep /privacy/ true to what the `feedback` table keeps.

## Every game sends anonymous play stats

(December 2026; Rob asked for them after a review found only Dunder Quest reported where players stop.) They answer one question: where does each game lose people? So the nine web games send only a level started, cleared or left, with the time and the tries, under a random id that's never tied to the player, the save or a Google account. On by default like Dunder Quest's, with a switch in the toolbar's "you" panel. Only the live site reports, so reviewing on dev.dunderquest.com doesn't muddy the numbers. How it works is in [stats/README.md](../../stats/README.md); keep /privacy/ true to what's sent.
