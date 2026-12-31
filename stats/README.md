# Dunder Quest admin

The admin area at `dunderquest.com/admin`: anonymous play stats from the games, the feedback inbox, and the dev notes (debug shortcuts, the save file, test scenes, builds). Only the owner can open it. The brand kit (logo, colors, trailer and social cards) is public, at `dunderquest.com/brand/`. The ops Exuvia hub sits at `exuvia.dunderquest.com` behind the same Cloudflare Access login.

- **The other games' side:** each one's `Social` autoload (`core/social.gd`) tells its page when a level is started, cleared (with the tries, where the game counts them) or left, and `site/static/social/stats.ts` sends those to `/api/events` with the game's key and the time spent in the level. Closing the tab mid-level counts as leaving it; starting the level over doesn't. Only the live site reports: not dev.dunderquest.com, localhost or an automated browser. Players switch it off in the panel behind their name in the toolbar, once for all of these games. The random id is its own, never the player's, and Dunder Quest's is separate again, so someone who plays both counts once in each.
- **Dunder Quest's side:** `common/telemetry.gd` queues events (stage start, clear, quit, deaths, scrolls read, duel answers and hints) and posts them in batches to `/api/events`. A player is a random install id and nothing else. Players can switch stats off on the title screen. Only exported release builds report; editor and debug runs stay quiet unless `EMBER_TELEMETRY_URL` is set.
- **Server side:** one Cloudflare Worker, built with TanStack Start (Router, Query, Table, Charts) and backed by D1.
  - `dunderquest.com/admin` reaches it through a path route, which takes precedence over the game site on the same host. The app is built with `base: "/admin/"`.
  - `stats.dunderquest.com` is kept for `/api/events`, which shipped game builds post to. Anything else there redirects to `/admin`.
  - `src/server.ts` lets `/api/events` through and requires a Cloudflare Access sign-in for everything else.

Every event has a `game`; a batch that doesn't name one is Dunder Quest's (its desktop builds are already out there). The Overview compares the games, and shows the one picked level by level. The stage pages and Duel questions are Dunder Quest's alone. `bun test test` (CI runs it) takes events from the page's code through the endpoint to what the Overview shows.

## Feedback

`/admin/feedback` is Rob's inbox for what players send from the speech bubble in every game and from `/feedback/` (see `deploy/README.md`). It's private: nothing on the public site shows feedback.

- It reads the site Worker's social databases, not this app's: `SOCIAL_DB` (`dunderquest-social`, the live site) and `SOCIAL_DB_DEV` (`dunderquest-social-dev`), switched with the Live site / dev.dunderquest.com toggle.
- `cf deploy` made those databases by name, so their ids aren't in `wrangler.jsonc`, only the placeholders `SOCIAL_DB_ID` and `SOCIAL_DB_DEV_ID`. CI's "Deploy stats" step looks the ids up with `wrangler d1 list --json`, swaps them in and builds again before `wrangler deploy`. So the API token needs to be able to list D1 databases (D1: Edit covers it).
- Tiles for new items, this week, open bugs and the average rating; New / Done / Spam / All tabs; game and kind filters; and on each card the context (the level the player was up to), the page, the player (linked to their public profile), the browser, a Reply link when they left an email, and Mark done / Spam. The nav shows how many are new on the live site.
- Spam older than 30 days is deleted whenever the page loads. A database with no `feedback` table yet (a fresh local one) shows a note instead.
- Locally, the placeholders are empty local databases. To try the page with data, make the table in one (`bunx wrangler d1 execute dunderquest-social --local --command "..."`, with the `feedback` and `players` schema from `deploy/src/db.ts`).

## Run it locally

```sh
cd stats
bun install
cp .dev.vars.example .dev.vars   # skips the Access check on localhost only
bun run db:migrate:local
bun run dev                      # http://localhost:5173/admin/
```

To send real events from the game to it, run Godot with `EMBER_TELEMETRY_URL=http://localhost:5173/api/events`.

## One-time setup

1. **Create the database.** Run `bunx wrangler d1 create ember-trail-stats` and paste the printed `database_id` into `wrangler.jsonc`. CI skips the stats deploy until this is done.
2. **Check the API token.** The `CLOUDFLARE_API_TOKEN` secret used by CI needs **D1: Edit** on top of the Workers permissions it already has.
3. **Turn on Zero Trust** in the Cloudflare dashboard and pick a team name. That gives you a team domain such as `yourteam.cloudflareaccess.com`. The free plan covers up to 50 users.
4. **Add a login method** under Zero Trust → Settings → Authentication:
   - **GitHub:** create an OAuth app at github.com/settings/developers.
   - **Google:** create an OAuth client in Google Cloud Console.
   - For both, the callback URL is `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback`.
   - One-time PIN (a code sent by email) is on by default and needs no setup, if you'd rather skip OAuth.
5. **Protect the admin area.** In Access → Applications, add a self-hosted application with these destinations: `dunderquest.com/admin` and `stats.dunderquest.com` (with `eager_redirect_cookie_setting: false`):
   - Policy action: **Allow**.
   - Include: **Emails** `robert.lancer@gmail.com`.
   - Copy the application's **Audience (AUD) tag** for step 7.
6. **Leave the game's endpoint open.** Add a second self-hosted application for `stats.dunderquest.com/api/events`:
   - Policy action: **Bypass**.
   - Include: **Everyone**.
   - Access picks the most specific path, so the game can post while the rest stays locked.
7. **Tell the Worker.** In `wrangler.jsonc`, set `ACCESS_TEAM_DOMAIN` (for example `yourteam.cloudflareaccess.com`) and `ACCESS_AUD`. Until both are set, the admin area answers 503. The Worker checks the Access token itself as well, so the admin area stays shut even if the Access policy is ever removed.
8. **Check the API token.** The `/admin` path route needs **Workers Routes: Edit** on the `dunderquest.com` zone.
9. Push to `main`. CI applies the migrations and deploys.

To let someone else view the stats, add their email both to the Access policy and to `ALLOWED_EMAILS`.

## Exuvia hub (`exuvia.dunderquest.com`)

The Dunder Quest Exuvia hub (`dunder-quest-ops`, view `/?app=shorts_ops`) runs on GCP (`dunder-quest-exuvia` / `exuvia-hub`, `us-east1-b`, `/opt/exuvia`) behind the `dunder-quest-exuvia` Cloudflare Tunnel. Public ports 80 and 443 are disabled (`allow-exuvia-web`), so traffic only reaches the hub through Cloudflare.

- **Browser sign-in:** `exuvia.dunderquest.com` has its own single-domain Cloudflare Access application (`Dunder Quest Exuvia`, `eager_redirect_cookie_setting: false`) under the same Zero Trust org and IdP (`single-phase-capital-web-pages.cloudflareaccess.com`), so it shares the same login session as `/admin` without multi-domain cookie redirect chaining. Origin-side JWT verification is enabled on the tunnel's catch-all ingress rule (`audTag` set to `Dunder Quest Exuvia`'s AUD). The hub runs with `EXUVIA_AUTH=headers`, `EXUVIA_AUTH_USER_HEADER=Cf-Access-Authenticated-User-Email`, `EXUVIA_AUTH_EMAIL_HEADER=Cf-Access-Authenticated-User-Email`, `EXUVIA_ADMINS=robert.lancer@gmail.com`, and `EXUVIA_HOME_URL=https://dunderquest.com/admin/`.
- **CLI, MCP and Data API:** A sibling Bypass Access application (`Dunder Quest Exuvia API bypass`) lets `/healthz`, `/mcp`, `/p/*/mcp`, `/api/guide`, `/p/*/api/guide`, `/api/tools/*`, `/p/*/api/tools/*` and `/api/data/*` through without browser login so `uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops`, MCP clients and Data API keys work. Internal Caddy (`/opt/exuvia/Caddyfile`) strips `Cf-Access-Authenticated-User-Email` and `Cf-Access-Jwt-Assertion` on those paths before proxying to `hub:7420`, so callers there must present `EXUVIA_API_TOKEN`, an `exv_...` agent token or a data key.
- **Cloud & local agent MCP:** `.mcp.json` (auto-enabled by `.claude/settings.json`) connects Claude Code local and cloud sessions to the whole hub at `https://exuvia.dunderquest.com/mcp` using `EXUVIA_API_TOKEN` from the session environment; its project tools take a `project` (`dunder-quest-ops`). `.agents/mcp_config.json` registers that project's own endpoint, `https://exuvia.dunderquest.com/p/dunder-quest-ops/mcp`, for local Antigravity workspaces (App/CLI/IDE; add the `Authorization: Bearer <token>` header in `~/.gemini/config/mcp_config.json`). Antigravity Remote Agents do not load workspace `.agents/mcp_config.json` servers and instead auto-load `.agents/skills/exuvia/SKILL.md` (generated via `uvx exuvia@latest setup antigravity --cloud --url https://exuvia.dunderquest.com/p/dunder-quest-ops`) to use the `uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops` CLI fallback backed by a **Network secret** (`EXUVIA_API_TOKEN`, allowed host `exuvia.dunderquest.com`, `Bearer` injection) in Antigravity's Environment settings.

## Limits worth knowing

- `/api/events` accepts at most 30 requests a minute per IP (`EVENT_LIMITER`). It also rejects any body over 32 KB, any batch over 50 events, and anything that doesn't match the schema in `src/server/events.ts`.
- Each event is one D1 row. A player sends a batch every 10 seconds at most while playing, which is well inside the D1 free tier for a small game.
- Adding a new event type means updating three places: `EVENT_TYPES` in `src/server/events.ts`, the call in the game, and a query in `src/server/stats.server.ts`.
