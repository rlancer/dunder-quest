// The day shift, at the top of every Blood lesson (/learn/blood/<slug>/): a program the bats have left on your desk. You
// say whether Blood will let it in, see what it said, and put it right by changing the pieces that can be changed. The
// programs are content/lessons/blood/jobs.ts, and everything a screen shows was said by the real compiler, ahead of time
// (content/lessons/blood/results.json, which CI holds to it), because Blood's compiler can't run in a web page. So it
// isn't a playground, and it says so (docs/decisions/playgrounds.md). static/shift.ts makes it work. Without a script,
// there's the program, and what Blood said about it.
//
// The last lesson also has Blood that really does run in the page: content/lessons/blood/hearses.blood, compiled to
// WebAssembly.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Did, type Who, play, results } from "../../content/lessons/blood/jobs.ts";
import { ROOT, esc } from "../lib.ts";

export const NAMES: Record<Who, string> = { kor: "Kor the Dumped", malloca: "Countess Malloca", freeman: "Baron Freeman", warren: "Warren Inge", doug: "Doug Bugg", helga: "Helga" };
const WASM = join(ROOT, "content", "lessons", "blood", "hearses.wasm");

/** A face for each of the cast, cut from the series' own puppets, and the files the page loads. */
export function shiftFiles(): Record<string, string | Uint8Array> {
  const js = readFileSync(join(ROOT, "content", "videos", "blood", "heap", "puppets.js"), "utf8");
  const { PUPPETS, CLOTH, bat } = new Function(`${js}\nreturn { PUPPETS, CLOTH, bat };`)() as { PUPPETS: Record<Who, (pose: object) => string>; CLOTH: string; bat: (pose: object) => string };
  // How far up each one's chin is: they're all different heights.
  const top: Record<Who, number> = { kor: -622, malloca: -640, freeman: -600, warren: -566, doug: -530, helga: -552 };
  const svg = (box: string, inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><defs>${CLOTH}</defs>${inner}</svg>\n`;
  return {
    ...Object.fromEntries((Object.keys(NAMES) as Who[]).map((who) => [`img/blood/${who}.svg`, svg(`-140 ${top[who]} 280 280`, PUPPETS[who]({ mouth: 1, look: -0.4 }))])),
    "img/blood/bat.svg": svg("-90 -10 180 180", bat({})),
    "vendor/blood/hearses.wasm": new Uint8Array(readFileSync(WASM)),
  };
}

const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** What a terminal showed, as text. */
const screen = (did: Did) => did.runs.map((r) => [`$ ${r.cmd}`, ...r.out].join("\n")).join("\n");

export function deskSection(slug: string, prefix: string): string {
  const job = play(slug);
  if (!job) return "";
  const first = job.all[0], cut = job.did.some((d) => d.runs.some((r) => r.out.includes("…")));
  const data = {
    code: job.code, slots: job.slots, moves: job.moves, which: job.which, did: job.did,
    won: job.all.map((v) => Number(v.won)), says: job.all.map((v) => v.says), names: NAMES,
  };
  const says = ([who, line]: [Who, string]) => `<figure class="shift-says"><img src="${prefix}static/img/blood/${who}.svg" alt="" width="72" height="72"><blockquote><p>${esc(line)}</p><footer>${NAMES[who]}</footer></blockquote></figure>`;
  return `
  <section class="section shift" id="desk" aria-labelledby="desk-h" data-shift data-static="${prefix}static/">
    <p class="kicker">On your desk this morning</p>
    <h2 id="desk-h">${esc(job.title)}</h2>
    <figure class="shift-note">
      <img src="${prefix}static/img/blood/bat.svg" alt="" width="64" height="64">
      <blockquote><p>${esc(job.note)}</p><footer>The bats, night shift</footer></blockquote>
    </figure>
    <div class="shift-bench">
      <figure class="code shift-paper">
        <figcaption class="code-bar"><span>main.blood</span></figcaption>
        <pre tabindex="0" aria-label="The program"><code>${first.version.lines.map((l, i) => `<span class="shift-line${i + 1 === first.did.refused?.line ? " is-refused" : ""}"><i aria-hidden="true">${i + 1}</i><span>${esc(l)}</span></span>`).join("")}</code></pre>
        <p class="shift-how" data-shift-how hidden>Press anything with a dashed edge to change it${job.moves ? ", and use the arrows to move a line" : ""}.</p>
      </figure>
      <div class="shift-side">
        <div class="shift-ask" data-shift-ask hidden>
          <h3>Will <code>blood check</code> let it in?</h3>
          <div class="shift-stamps"><button type="button" class="btn" data-stamp="in">Let it in</button><button type="button" class="btn" data-stamp="back">Send it back</button></div>
        </div>
        <div data-shift-told hidden>
          <p class="shift-called" data-shift-called></p>
          <div class="shift-goal" data-shift-goal><h3>Now put it right</h3><p>${esc(job.goal)}</p><p class="shift-signed" data-shift-signed hidden>Signed off</p></div>
          <pre class="shift-screen" data-shift-screen tabindex="0" aria-label="What Blood said"></pre>
          <div data-shift-says role="status"></div>
          <p class="shift-foot"><button type="button" class="btn btn-small btn-ghost" data-shift-again>Put it back how the bats left it</button></p>
        </div>
        <details class="shift-plain" data-shift-plain><summary>What did Blood say?</summary>
          <pre class="shift-screen">${esc(screen(first.did))}</pre>
          ${says(first.says)}
          <p>${esc(job.goal)}</p>
        </details>
      </div>
    </div>
    <p class="fine">This isn’t a live compiler, since Blood’s doesn’t run in a web page. All ${job.all.length} versions of this program were run ahead of time in Blood ${esc(results().blood)}, and this is what it said${cut ? " (with stack traces cut to a …)" : ""}.</p>
    <script type="application/json" data-shift-data>${scriptJson(data)}</script>
  </section>`;
}

/** The last lesson's hearses, worked out by Blood itself. */
export function hearsesSection(prefix: string): string {
  const row = (name: string, who: string, sum: string) => `<tr data-sum="${name}"><th scope="row">${who} <code>${sum}</code></th><td data-hearses></td><td data-verdict></td></tr>`;
  const pick = (n: string, label = n) => `<button type="button" class="btn btn-small btn-ghost" data-guests="${n}">${label}</button>`;
  return `
  <section class="section hearses" id="hearses" aria-labelledby="hearses-h" data-hearses-box data-static="${prefix}static/" hidden>
    <h2 id="hearses-h">Now you pick the guests</h2>
    <p class="lede">This part is live. It’s the three sums above, written in Blood and compiled to 4 KB of WebAssembly, and it’s running in your browser. Find a party that breaks each one. Yes, Kor’s as well.</p>
    <div class="hearses-pick"><label for="guests">Guests</label><input id="guests" type="text" inputmode="numeric" autocomplete="off" value="8" maxlength="20">
      ${pick("5")}${pick("535")}${pick("0")}${pick("18446744073709551615", "The most a u64 can hold")}</div>
    <div class="table-wrap"><table class="hearses-table">
      <thead><tr><th scope="col">Whose sums</th><th scope="col">Hearses</th><th scope="col">How it went</th></tr></thead>
      <tbody aria-live="polite">${row("bats", "The bats’", "guests / 4")}${row("spare", "One to spare", "guests / 4 + 1")}${row("kor", "Kor’s", "(guests + 3) / 4")}</tbody>
    </table></div>
    <p class="fine"><a href="https://github.com/rlancer/dunder-quest/blob/main/content/lessons/blood/hearses.blood">The Blood it’s made from ↗</a></p>
  </section>`;
}
