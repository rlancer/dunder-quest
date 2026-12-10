// Everything the Short shows of Priya's build diary is real Chrome, with real
// classic scrollbars, laid out here before it renders.
//
// Playwright starts Chromium with --hide-scrollbars, so in the renderer's own
// browser (and in any headless Chrome left at its defaults) every scrollbar is
// 0px wide and 100vw never overflows: the trap can't happen there. So this
// launches Chromium without that one flag, which gives it the classic 15px
// scrollbars desktop Chrome has on Windows and Linux, lays the diary page out
// (short.json's `site` and `rules`, the page's only width declarations) with
// each .banner width the Short puts on the card, and demands:
//   the scrollbar is real: innerWidth (the window, which is what 100vw is)
//   minus the page's clientWidth is 15px, and the default launch has none;
//   width: 240px (the start): no sideways overflow, no horizontal scrollbar;
//   width: 100vw (the trap): the banner is 340px, the window's width, the
//   page is 325px (clientWidth), scrollWidth is 340, 15px more, a horizontal
//   scrollbar appears (clientHeight drops by 15px) and the page really
//   scrolls sideways by 15px ("15px wider than the page");
//   width: 100% (the fix): the banner is the page's 325px, scrollWidth is
//   clientWidth, no horizontal scrollbar;
//   a page too short to scroll (no diary entries): no scrollbar, and 100vw
//   and 100% are the same 340px, with no overflow ("with no scrollbar, the
//   two are the same").
// Then it screenshots each state (the window, scrollbars and all, at the
// Short's scale) to out/site_<n>.png and writes the numbers to out/real.js,
// which page.html loads: the Short shows these pictures, and its stamps check
// these numbers, so what's on screen is what real Chrome did.
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const HERE = import.meta.dir;
const OUT = join(HERE, "out");
mkdirSync(OUT, { recursive: true });
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const { site } = short;
const SCALE = 2.4; // the Short draws the window at this scale; the screenshots are taken at it

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

// The card: body { margin: 0 } throughout, and the banner's width, as the beats swap it.
const rules: { sel: string; css: string[] }[] = short.rules;
if (JSON.stringify(rules) !== JSON.stringify([{ sel: "body", css: ["margin: 0"] }, { sel: ".banner", css: ["width: 240px"] }])) throw new Error("the card's rules aren't the lesson's");
const swaps = short.beats.flatMap((b: any) => b.do ?? []).filter((a: any) => a.swap).map((a: any) => [a.swap, a.css, a.to]);
if (JSON.stringify(swaps) !== JSON.stringify([[".banner", "width: 240px", "width: 100vw"], [".banner", "width: 100vw", "width: 100%"]])) throw new Error(`the swaps aren't the lesson's: ${JSON.stringify(swaps)}`);
const lesson = short.lesson[0].code.join("\n");
if (!lesson.includes("margin: 0;") || !lesson.includes("width: 100%;")) throw new Error("the lesson block isn't the card's fix");
const widths = ["width: 240px", "width: 100vw", "width: 100%"];

const font = pathToFileURL(resolve(HERE, "../../../../games/grid/assets/fonts/JosefinSans.ttf")).href;
// The diary page. Paint only, besides the card's declarations: nothing else sets a width or a margin.
const siteHtml = (banner: string, entries: string[]) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: "Josefin"; src: url("${font}"); font-weight: 100 900; }
  html { background: #f5f2e8; }
  body { ${rules[0].css.join("; ")}; font-family: "Josefin", sans-serif; font-weight: 700; color: #141a26; }
  .banner { ${banner}; height: 40px; box-sizing: border-box; padding: 13px 0 0 10px; background: #f58020; color: #141a26; font-size: 15px; white-space: nowrap; overflow: hidden;
    background-image: repeating-linear-gradient(90deg, rgba(0,0,0,.08) 0 2px, transparent 2px 12px); box-shadow: inset 0 -3px 0 #1c3d6e; }
  .entry { padding: 9px 10px 0; font-size: 12px; font-weight: 600; white-space: nowrap; }
  .entry b { color: #1c3d6e; }
</style></head><body><div class="banner">${site.banner}</div>${entries.map((e) => { const [wk, rest] = e.split(": "); return `<div class="entry"><b>${wk}:</b> ${rest}</div>`; }).join("")}</body></html>`;

async function layOut(hidden: boolean, banner: string, entries: string[], shot?: string) {
  const browser = await chromium.launch(hidden ? {} : { ignoreDefaultArgs: ["--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: site.w, height: site.h }, deviceScaleFactor: SCALE });
  const file = join(OUT, "site.html");
  writeFileSync(file, siteHtml(banner, entries));
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => {
    const d = document.documentElement, bn = document.querySelector(".banner")!, b = bn.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(bn); const textRight = rg.getBoundingClientRect().right;
    const before = { iw: innerWidth, ih: innerHeight, cw: d.clientWidth, ch: d.clientHeight, sw: d.scrollWidth, sh: d.scrollHeight,
      banner: { x: b.left, y: b.top, w: b.width, h: b.height, textRight }, mode: document.compatMode, font: document.fonts.check('700 15px "Josefin"') };
    scrollTo(1000, 0);
    const sideways = scrollX;
    scrollTo(0, 0);
    return { ...before, sideways };
  });
  if (shot) await page.screenshot({ path: shot });
  const version = browser.version();
  await browser.close();
  return { ...m, version };
}

const real: any = { scale: SCALE, w: site.w, h: site.h, states: {} };
for (const [i, w] of widths.entries()) {
  const m = await layOut(false, w, site.entries, join(OUT, `site_${i}.png`));
  real.states[w] = { ...m, shot: `out/site_${i}.png` };
  real.version = m.version;
}
const [start, trap, fix] = widths.map((w) => real.states[w]);
need(start.mode === "CSS1Compat" && start.font, `standards mode, with the game's font loaded (${start.mode})`);
const bar = start.iw - start.cw;
need(bar === 15 && start.sh > start.ch, `a classic vertical scrollbar, ${bar}px, on a page ${start.sh}px tall in a ${start.ih}px window`);
real.scrollbar = bar;
need(start.sw === start.cw && start.ch === site.h && start.sideways === 0, `width: 240px: no sideways overflow (scrollWidth ${start.sw}, clientWidth ${start.cw}), no horizontal scrollbar`);
need(trap.banner.w === site.w && trap.banner.w === trap.iw, `width: 100vw: the banner is ${trap.banner.w}px, the window's ${trap.iw}px`);
need(trap.cw === site.w - 15 && trap.sw === site.w && trap.sw - trap.cw === 15, `width: 100vw: scrollWidth ${trap.sw} is 15px more than the page's clientWidth ${trap.cw}`);
need(trap.ch === site.h - 15 && trap.sideways === 15, `width: 100vw: a horizontal scrollbar (clientHeight ${trap.ch} of ${site.h}), and the page scrolls ${trap.sideways}px sideways`);
need(fix.banner.w === fix.cw && fix.cw === site.w - 15 && fix.sw === fix.cw, `width: 100%: the banner is ${fix.banner.w}px, the page's ${fix.cw}px; scrollWidth ${fix.sw}`);
need(fix.ch === site.h && fix.sideways === 0, `width: 100%: no horizontal scrollbar (clientHeight ${fix.ch}), no sideways scroll`);

const shortVw = await layOut(false, "width: 100vw", []), shortPc = await layOut(false, "width: 100%", []);
need(shortVw.iw === shortVw.cw && shortVw.sw === shortVw.cw && shortVw.ch === site.h, `a page too short to scroll: no scrollbar (innerWidth ${shortVw.iw}, clientWidth ${shortVw.cw}), and 100vw doesn't overflow`);
need(shortVw.banner.w === shortPc.banner.w && shortPc.banner.w === site.w, `a page too short to scroll: 100vw and 100% are both ${shortPc.banner.w}px`);

const hidden = await layOut(true, "width: 100vw", site.entries);
need(hidden.iw === hidden.cw && hidden.sw === hidden.cw, `with Playwright's default --hide-scrollbars the scrollbar is ${hidden.iw - hidden.cw}px and there's no trap, hence the launch flag`);

writeFileSync(join(OUT, "real.js"), `// Written by verify.ts: real Chrome's layout of the diary page, with classic scrollbars.\nwindow.REAL = ${JSON.stringify(real)};\n`);
console.log(`(${real.version})`);
if (fails.length) process.exit(1);
