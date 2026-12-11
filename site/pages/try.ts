// The playground on a topic's page (/learn/<topic>/), from
// content/try/<topic>.json: the section's heading, its examples as buttons,
// and the data static/try.ts builds the playground from. Without the script
// the first example's code shows, so the section still says something.
// docs/decisions/playgrounds.md says what runs each kind and why.

import { RUST_EDITION, type Playground, sqlSetup } from "../../content/try/try.ts";
import { GAMES } from "../static/social/games.ts";
import { esc } from "../lib.ts";
import { allShorts, shortUrl } from "./shorts.ts";

/** JSON safe inside a <script> element. */
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** What the page shows before the script runs: the first example's code. */
function firstCode(play: Playground): string {
  const ex = play.examples[0];
  if (play.kind === "javascript") return (ex.code as string[]).map((l) => `> ${l}`).join("\n");
  if (play.kind === "python") return (ex.code as string[]).map((l) => l.split("\n").map((line, i) => `${i ? "..." : ">>>"} ${line}`).join("\n")).join("\n");
  if (play.kind === "regex") return `/${ex.pattern}/${ex.flags ?? ""}\n\n${ex.text}`;
  if (play.kind === "css") return `${ex.code}\n\n${ex.html}`;
  return ex.code as string;
}

export function playgroundSection(play: Playground, prefix: string): string {
  const shorts = new Map(allShorts().map((s) => [s.name, s]));
  const examples = play.examples.map(({ short, ...ex }) => {
    const found = short ? shorts.get(short) : undefined; // a Short that isn't public yet isn't linked
    return found ? { ...ex, short: { url: shortUrl(found, prefix), title: found.title } } : ex;
  });
  const data = { examples, ...(play.kind === "sqlite" ? { setup: sqlSetup(play) } : {}), ...(play.kind === "rust" ? { edition: RUST_EDITION } : {}) };
  const buttons = play.examples.map((ex, i) => `<button type="button" class="try-pick" data-example="${i}" aria-pressed="false" hidden>${esc(ex.title)}</button>`).join("");
  return `
<section class="section try" id="try" aria-labelledby="try-h" data-try="${play.kind}" data-static="${prefix}static/" style="--accent:${GAMES[play.game].accent}">
  <p class="kicker">Try it</p>
  <h2 id="try-h">${esc(play.heading)}</h2>
  <p class="try-intro">${esc(play.intro)}</p>
  <div class="try-picks" role="group" aria-label="Examples">${buttons}</div>
  <p class="try-short" hidden>The one-minute lesson: <a href=""></a></p>
  <div class="try-box"></div>
  <pre class="try-static"><code>${esc(firstCode(play))}</code></pre>
  <noscript><p class="try-note">The playground needs JavaScript turned on.</p></noscript>
  <script type="application/json" class="try-data">${scriptJson(data)}</script>
</section>`;
}
