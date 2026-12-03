/**
 * Holds the game's CSS to a real browser.
 *
 * The game lays out its rooms with css/css.gd, CSS layout written in
 * GDScript. tests/replay.gd writes every layout the game can show to
 * tests/out/layouts.json: every card every room's chips can make, every one
 * of Hugh's demonstrations, and a set of probes, each with the stylesheet as
 * the game writes it and where the game puts every piece of furniture. This
 * puts every one of those stylesheets into a page, opens it in headless
 * Chrome, and demands that the browser puts every box in the same place at
 * the same size, to within a tenth of a pixel (Chrome lays out in 64ths of a
 * pixel, so its numbers come out a hair from exact thirds).
 *
 *     godot --headless --path . --script res://tests/replay.gd
 *     bun tests/verify_css.ts                 # or a file of entries
 *
 * It finds Chrome in $CHROME, else google-chrome, chromium or Playwright's.
 */

import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Item = { name: string };
type Entry = { id: string; room: { name: string; w: number; h: number }; items: Item[]; chips: string[]; css: string; rects: number[][] };

const here = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] ?? join(here, "out", "layouts.json");
const entries: Entry[] = JSON.parse(readFileSync(file, "utf8"));
const TOLERANCE = 0.1;

function chrome(): string {
  const found = [process.env.CHROME, Bun.which("google-chrome"), Bun.which("google-chrome-stable"), Bun.which("chromium"), Bun.which("chromium-browser")];
  for (const dir of existsSync("/opt/pw-browsers") ? readdirSync("/opt/pw-browsers") : []) {
    if (dir.startsWith("chromium-")) found.push(join("/opt/pw-browsers", dir, "chrome-linux64", "chrome"), join("/opt/pw-browsers", dir, "chrome-linux", "chrome"));
  }
  for (const path of found) if (path && existsSync(path)) return path;
  throw new Error("No Chrome found: set CHROME");
}

/** Every stylesheet in one page, each scoped to its own case. */
function page(list: Entry[]): string {
  const cases = list.map((e, k) => {
    const css = e.css.replace(/^\.(\S+) \{/gm, `#c${k} .$1 {`);
    const kids = e.items.map((i) => `<div class="${i.name}"></div>`).join("");
    return `<div id="c${k}"><style>${css}</style><div class="${e.room.name}">${kids}</div></div>`;
  }).join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">
${cases}
<pre id="out"></pre>
<script>
const all = [];
for (let k = 0; ; k++) {
  const box = document.getElementById("c" + k);
  if (!box) break;
  const room = box.lastElementChild.getBoundingClientRect();
  all.push([...box.lastElementChild.children].map((el) => { const r = el.getBoundingClientRect(); return [r.x - room.x, r.y - room.y, r.width, r.height]; }));
}
document.getElementById("out").textContent = JSON.stringify(all);
</script></body></html>`;
}

const binary = chrome();
const dir = mkdtempSync(join(tmpdir(), "grid-verify-"));
const problems: string[] = [];
const CHUNK = 4000;
let version = "";
for (let from = 0; from < entries.length; from += CHUNK) {
  const list = entries.slice(from, from + CHUNK);
  const html = join(dir, `page${from}.html`);
  writeFileSync(html, page(list));
  const run = Bun.spawnSync([binary, "--headless=new", "--no-sandbox", "--disable-gpu", "--dump-dom", `file://${html}`], { stdout: "pipe", stderr: "pipe" });
  const dom = run.stdout.toString();
  const match = dom.match(/<pre id="out">(.*?)<\/pre>/s);
  if (!match) throw new Error(`Chrome gave no layout:\n${run.stderr.toString().slice(-2000)}`);
  const real: number[][][] = JSON.parse(match[1]);
  list.forEach((e, k) => {
    const got = real[k];
    const off = e.rects.some((r, i) => r.some((v, j) => Math.abs(v - got[i][j]) > TOLERANCE));
    if (off) {
      const show = (rs: number[][]) => rs.map((r) => `[${r.map((v) => +v.toFixed(3)).join(" ")}]`).join(" ");
      problems.push(`${e.id}: ${e.chips.join(" | ")}\n  game:   ${show(e.rects)}\n  chrome: ${show(got)}\n${e.css.split("\n").map((l) => "    " + l).join("\n")}`);
    }
  });
}
version = Bun.spawnSync([binary, "--version"]).stdout.toString().trim();
for (const p of problems.slice(0, 40)) console.log(`PROBLEM ${p}`);
if (problems.length > 40) console.log(`... and ${problems.length - 40} more`);
console.log(`VERIFY result=${problems.length ? `FAIL ${problems.length}` : "ok"} layouts=${entries.length} browser=${version}`);
process.exit(problems.length ? 1 : 0);
