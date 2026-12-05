# deploy

`cf deploy` puts `build/site` on Cloudflare (`cloudflare.config.ts`): `--mode dev` is dev.dunderquest.com, `--mode production` is dunderquest.com. CI does both (see `.github/workflows/deploy.yml`).

The site is static, except for the paths in `runWorkerFirst` (`/api/*`, `/u/*`, `/c/*`, `/s/*`), which go to the Worker in `src/`: the social layer.

## The social layer

Leaderboards, cloud saves, certificates and screenshot sharing for every game, with no sign-up.

- **Players are anonymous.** The first time someone clears a level, the play page makes a player with a silly name (`POST /api/players`) and keeps its token in localStorage. The server keeps only the token's SHA-256. The `/me/` page renames them, shows a **save key** (a link that signs another browser in as them) and deletes everything.
- **Google sign-in is optional**, and is on once `GOOGLE_CLIENT_ID` in `cloudflare.config.ts` is set (it is; see below). The Worker checks Google's ID token itself (RS256 against Google's keys) and keeps only the account number (`sub`): no email, name or picture. Signing in on a second device merges that device's progress into the account.
- **Saves are each game's own save file.** Each game's `Social` autoload (`core/social.gd`, Dunder Quest's `common/social.gd`) reads its save file once a second and hands it to `window.DQSocial` (`site/static/social/play.ts`), which uploads it. On load it merges in the cloud copy first, so progress follows the player. The server merges too (`site/static/social/games.ts`, shared by both sides): every level cleared anywhere counts, along with the best time, fewest tries and most collectibles.
- **XP:** 100 a level, 400 for finishing a game, 10 a collectible. The overall board ranks by XP; each game's board by levels, then time or tries, then who got there first.
- **Certificates** are issued by the server when a save shows every level cleared. `/c/<id>` is the page (Open Graph image, Add to LinkedIn, download, print), `/c/<id>.png` the image. The Worker draws it itself (`cards.ts`, `png.ts`, with the pixel font in `font.ts` from `tools/make_font.py`) and caches it in D1. Bump `CERT_DESIGN` in `cards.ts` when the design changes.
- **Screenshots:** the camera on every play page (or F9) frames the game in a 1200×630 card with a caption. It can be shared or downloaded as it is, or uploaded for a link (`/s/<id>`) whose preview is the card.
- **Profiles:** `/u/<id>`, with a progress card as its image.
- **Feedback:** the speech bubble on every play page (a dialog over the game, with the game and the level the player is up to filled in) and the `/feedback/` page post to `POST /api/feedback` (`site/static/social/feedback.ts`). Guests can send it. It's a private inbox: players never see each other's feedback, and Rob reads it on the admin area's Feedback page (`stats/`, at `/admin/feedback`), which binds these databases too. The `feedback` table keeps the message, its game (`''` for the site), kind, an optional rating and email, the page's path, a context line, the User-Agent, the player id if there is one, and a `status` (`new`, `done`, `spam`). Spam defence: a hidden `website` box (anything in it is thanked and dropped), the rate limit, and Turnstile once it's set up (below). Deleting a player deletes their feedback. AI triage is a later option (#114): it would add its own status and score columns.

- **The Dunder Club:** an email list for news of new games, a week before everyone else (`src/club.ts`, the form in `site/static/social/club.ts`). Joining (`/club/`, the home page, `/me/`, and a link after a game's certificate) needs no player and isn't tied to one. The Worker keeps the address in `club_members` as `pending` and mails a link to `/club/confirm/?t=<token>`; the button there makes it a `member`. A pending address is deleted after 30 days. Joining again always gets the same answer, so the form can't tell anyone who's a member, and an address isn't mailed more than once in ten minutes. Leaving (`/club/leave/?t=<token>`, or a mail app's one-click unsubscribe, which POSTs to `/api/club/leave?t=<token>`) deletes the row. The newsletter is written and sent from the admin area (`stats/`, `/admin/club`). Mail goes through Resend (`src/mail.ts`), not Cloudflare's Email Service, which is for transactional mail only. Spam defence is the feedback form's: the honeypot, the rate limit and Turnstile.

### API

| | |
| --- | --- |
| `GET /api/config` | Whether Google sign-in is on, and its client ID; the Turnstile site key, if Turnstile is on |
| `POST /api/players` | Make an anonymous player; returns its token |
| `GET /api/me`, `PATCH /api/me`, `DELETE /api/me` | The player with their saves, certificates and screenshots; rename; delete it all |
| `POST /api/auth/google`, `POST /api/auth/logout` | Sign in with a Google ID token; revoke this token |
| `GET /api/saves`, `PUT /api/saves/:game` | Every cloud save; upload one (returns the merged save and any new certificate) |
| `GET /api/leaderboard?game=&limit=` | A board (no `game` for the overall one), with your own place |
| `GET /api/feed` | The latest certificates |
| `PATCH /api/certificates/:id` | Change the name on your certificate |
| `POST /api/shots`, `DELETE /api/shots/:id` | Upload a screenshot (form data: `image`, `game`, `caption`); delete one |
| `POST /api/club`, `POST /api/club/confirm`, `POST /api/club/leave` | Join the Dunder Club (JSON: `email`, `over13`, `source`, `turnstile`, `website`), which mails a confirmation link; confirm with its `token`; leave (`token` in the JSON, or `?t=` for one-click unsubscribe) |
| `POST /api/feedback` | Send feedback, with or without a player (JSON: `game`, `kind`, `message`, `rating`, `contact`, `page`, `context`, `turnstile`, and the honeypot `website`) |

Making players, uploading screenshots, sending feedback and joining the club are rate-limited (`WRITE_LIMITER`, 20 a minute from one address). A player keeps at most 200 screenshots of up to 1.5 MB.

### Storage

D1: `dunderquest-social-dev` and `dunderquest-social`, made by `cf deploy` the first time. The Worker makes its own tables (`src/db.ts`), so there are no migrations to run. A new column needs an `ALTER TABLE` on both databases, since `CREATE TABLE IF NOT EXISTS` won't add it.

### Moderation

Names go through a small blocklist (`src/names.ts`). Anything else is hidden by hand, from the D1 console in the Cloudflare dashboard or `wrangler d1 execute dunderquest-social --remote --command "..."`:

```sql
UPDATE players SET hidden = 1 WHERE id = '...';   -- off every board, profile, certificate and screenshot
UPDATE shots SET hidden = 1 WHERE id = '...';     -- one screenshot
```

### Running it locally

```bash
bun site/build.ts build/site
bun deploy/dev.ts
```

That serves `build/site` and the Worker on http://localhost:8788, with D1 played by bun:sqlite in `build/social-dev.sqlite`. To try a game there, export it to the web first (`bash scripts/export_web.sh`). Set `GOOGLE_CLIENT_ID` in the environment to try sign-in (the client needs `http://localhost:8788` as an authorised origin), and `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET` to try Turnstile (Cloudflare's test keys, `1x00000000000000000000AA` and `1x0000000000000000000000000000000AA`, always pass).

`bun test test` (from this folder) runs the API's tests; CI runs them too.

### Google sign-in

It's on (November 2026). The client lives in Rob's Google Cloud project **Dunder Quest** (ID `dunder-quest`), under Google Auth Platform:

- **Branding:** app name Dunder Quest, home page https://dunderquest.com, privacy policy https://dunderquest.com/privacy/ (`buildPrivacy` in `site/build.ts`; Google won't publish an app without one), authorised domain `dunderquest.com`. No logo, so Google needs no verification.
- **Audience:** External, **In production**, so any Google account can sign in. Only the basic sign-in scopes are used.
- **Client:** "Dunder Quest web", type Web application, JavaScript origins `https://dunderquest.com`, `https://dev.dunderquest.com` and `http://localhost:8788`, no redirect URIs. Its ID (public) is `GOOGLE_CLIENT_ID` at the top of `cloudflare.config.ts`. Its secret isn't used anywhere and was never saved.

A new origin (another preview host, a different local port) goes on the client's list before Google will show the button there. If the privacy page changes what's kept, keep it true: the consent screen points at it.

### Turnstile on the feedback form

On since 27 November 2026: the widget is "Dunder Quest feedback" (Managed, for `dunderquest.com`, `dev.dunderquest.com` and `localhost`), and both Workers have its secret. Without the site key or the secret, the form falls back to the honeypot and the rate limit, so nothing breaks. To set it up again (a new account, or a rotated secret):

1. In the Cloudflare dashboard, open **Turnstile** and **Add widget**: name it "Dunder Quest feedback", add the hostnames `dunderquest.com`, `dev.dunderquest.com` and `localhost`, and choose the **Managed** mode (it only shows a checkbox when it's unsure).
2. Put the **site key** (public) in `TURNSTILE_SITE_KEY` at the top of `cloudflare.config.ts`.
3. Set the **secret key** as a secret on both Workers, from this folder:

   ```bash
   npx wrangler secret put TURNSTILE_SECRET --name ember-trail
   npx wrangler secret put TURNSTILE_SECRET --name ember-trail-dev
   ```

4. Open a PR. Turnstile is on once both are there: `/api/config` hands out the site key only when the Worker also has the secret, and the Worker checks every token with Cloudflare's siteverify endpoint before it keeps anything (a missing or failed token is a 403). The tests stub siteverify.

If the privacy page changes because of it, keep it true (Google's consent screen points at it).

### The Dunder Club's email (Resend)

The club's mail goes out through [Resend](https://resend.com): the confirmation from this Worker, the newsletter from the admin area. Resend allows newsletters to an opted-in list as long as each carries a visible unsubscribe link, the List-Unsubscribe headers and a postal address (`src/mail.ts` adds all three). The free plan sends 100 a day and 3,000 a month; Pro ($20 a month) drops the daily limit. Until the key is set, joining on dunderquest.com and dev.dunderquest.com answers "isn't open quite yet", and locally (`bun deploy/dev.ts`) the confirmation link is printed instead of mailed. To set it up:

1. In Resend, **Domains → Add domain**: `updates.dunderquest.com` (Resend recommends a subdomain, so the club's mail has a reputation of its own). Choose the Cloudflare sign-in to add the DNS records, then **Verify**. The sender is `CLUB_FROM` at the top of `cloudflare.config.ts` (and in `stats/wrangler.jsonc`); change both if the domain differs.
2. Make an API key with **Sending access** and set it as a secret on both Workers, from this folder:

   ```bash
   npx wrangler secret put RESEND_API_KEY --name ember-trail
   npx wrangler secret put RESEND_API_KEY --name ember-trail-dev
   ```

3. Set it on the admin area too, and the postal address the newsletter needs (see `stats/README.md`).

If the privacy page changes because of it, keep it true (Google's consent screen points at it).
