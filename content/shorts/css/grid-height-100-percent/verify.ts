// The general claims the Short makes, checked in a real headless Chrome before
// it renders (the Short's own study is checked frame by frame by its stamps).
// The study and its bookcase are built as the Short's page builds them (same
// widths, the same 36px of books as the bookcase's content), in standards
// mode, and Chrome's laid-out heights are compared:
//   the bookcase on its own is as tall as its books (36px);
//   with the study at min-height: 120px, height: 100% on the bookcase leaves
//   it at 36px (Chrome's computed height is 36px), though the study is 120px
//   tall: "min-height doesn't change that";
//   with no height on the study at all (the classic case), height: 100% leaves
//   the bookcase at 36px and the study hugs it;
//   height: 120px on the study (the fix) makes the bookcase 120px, top to
//   bottom of the study, and so does height: 100vh (the viewport's height);
//   "make the study flex, drop the 100%, and stretch fills it": display: flex
//   with the min-height: 120px, and no height on the bookcase, makes it 120px
//   (align-items computes to normal, which stretches), and with the height:
//   100% left on, it stays at 36px, so the 100% has to go.
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const { room, item, page: pg } = short;
const acts = short.beats.flatMap((b: any) => b.do ?? []);
const shelfAdds: string[] = acts.filter((a: any) => a.add === `.${item.name}`).map((a: any) => a.css);
const studySwaps = acts.filter((a: any) => a.swap === `.${room.name}`).map((a: any) => [a.css, a.to]);

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

if (JSON.stringify(room.css) !== JSON.stringify(["min-height: 120px"])) throw new Error(`the study's declarations aren't the lesson's: ${room.css}`);
if (JSON.stringify(item.css) !== JSON.stringify([])) throw new Error(`the bookcase's declarations aren't the lesson's: ${item.css}`);
if (JSON.stringify(shelfAdds) !== JSON.stringify(["height: 100%"])) throw new Error(`the bookcase's added declarations aren't the lesson's: ${shelfAdds}`);
if (JSON.stringify(studySwaps) !== JSON.stringify([["min-height: 120px", "height: 120px"]])) throw new Error(`the study's fix isn't the lesson's: ${studySwaps}`);
if (item.books !== 36) throw new Error(`the books are ${item.books}px, not the 36px these checks expect`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: pg.w, height: pg.h } });
await page.setContent("<!DOCTYPE html><html><head></head><body></body></html>");
type Got = { mode: string; study: number; shelf: number; top: number; computed: string; align: string };
async function lay(studyCss: string[], shelfCss: string[]): Promise<Got> {
  return page.evaluate(({ body, st, sh, books }) => {
    document.documentElement.style.overflow = "hidden";
    document.body.style.cssText = `margin:0;padding:${body}`;
    document.body.innerHTML = `<div id=study style="${st}"><div id=shelf style="${sh}"><div style="height:${books}px"></div></div></div>`;
    const s = document.getElementById("study")!, b = document.getElementById("shelf")!;
    const sr = s.getBoundingClientRect(), br = b.getBoundingClientRect();
    return { mode: document.compatMode, study: sr.height, shelf: br.height, top: br.top - sr.top, computed: getComputedStyle(b).height, align: getComputedStyle(s).alignItems };
  }, { body: pg.padding.map((p: number) => p + "px").join(" "),
       st: [`width:${room.w}px`, ...studyCss].join(";"),
       sh: [`width:${item.w}px`, `margin-left:${item.left}px`, ...shelfCss].join(";"), books: item.books });
}
const fixedCss = room.css.map((c: string) => (c === studySwaps[0][0] ? studySwaps[0][1] : c));

const before = await lay(room.css, item.css);
need(before.mode === "CSS1Compat", `the page is in standards mode (${before.mode})`);
need(before.shelf === 36 && before.study === 120, `before: the bookcase is as tall as its books, ${before.shelf}px, in a ${before.study}px study`);
const trap = await lay(room.css, shelfAdds);
need(trap.shelf === 36 && trap.computed === "36px" && trap.study === 120, `study min-height: 120px, bookcase height: 100%: the bookcase is still ${trap.shelf}px (computed ${trap.computed}) in a ${trap.study}px study`);
const bare = await lay([], shelfAdds);
need(bare.shelf === 36 && bare.study === 36, `no height on the study: height: 100% leaves the bookcase at ${bare.shelf}px and the study hugs it at ${bare.study}px`);
const fixed = await lay(fixedCss, shelfAdds);
need(fixed.shelf === 120 && fixed.study === 120 && fixed.top === 0, `study ${fixedCss.join("; ")}: the bookcase is ${fixed.shelf}px, top to bottom of the ${fixed.study}px study`);
const vh = await lay(["height: 100vh"], shelfAdds);
need(vh.shelf === pg.h && vh.study === pg.h, `study height: 100vh: the bookcase is ${vh.shelf}px, the viewport's ${pg.h}px`);
const flex = await lay(["display: flex", ...room.css], []);
need(flex.shelf === 120 && flex.study === 120 && flex.top === 0, `study display: flex; min-height: 120px, no height on the bookcase: stretch makes it ${flex.shelf}px (align-items: ${flex.align})`);
need(flex.align === "normal", `align-items is the default, normal, which stretches a flex item (${flex.align})`);
const flexKept = await lay(["display: flex", ...room.css], shelfAdds);
need(flexKept.shelf === 36, `the same flex study with height: 100% left on the bookcase: ${flexKept.shelf}px, so the 100% has to go`);
console.log(`(${await browser.version()})`);
await browser.close();
if (fails.length) process.exit(1);
