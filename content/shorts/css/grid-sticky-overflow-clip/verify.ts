// What the Short says about position: sticky, checked in a real headless
// Chrome by scrolling a page: with overflow: hidden on the house the banner
// scrolls away, because that makes the house a scroll container; with
// overflow: clip it sticks at 0 px, the overhang is still trimmed, and the
// house can't be scrolled.
// Run with bun content/shorts/css/grid-sticky-overflow-clip/verify.ts (render.ts does).
import { chromium } from "playwright";
import short from "./short.json";

const { room, item } = short;
const does = short.beats.flatMap((b: any) => b.do ?? []) as any[];
const stops: number[] = [...new Set(does.filter((a) => a.kind === "scroll" && a.to > 0).map((a) => a.to as number))];
const { css: before, to: after } = does.find((a) => a.swap) as { css: string; to: string };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: short.page.w, height: short.page.h } });
const lay = async (house: string, scroll: number) => {
  await page.setContent(`<!doctype html><style>*{margin:0;padding:0;box-sizing:border-box}</style>
    <div id=h style="position:relative;width:${room.w}px;${house}">
      <div style="height:10px;width:${room.w + 36}px"></div>
      <div id=b style="height:22px;${item.css.join(";")}"></div>
      <div style="height:400px"></div>
    </div><div style="height:400px"></div>`);
  return page.evaluate((y) => {
    window.scrollTo(0, y);
    const h = document.getElementById("h")!;
    const top = document.getElementById("b")!.getBoundingClientRect().top;
    const trimmed = document.elementFromPoint(h.getBoundingClientRect().right + 10, 5)?.closest("#h") === null;
    h.scrollLeft = 20;
    return { y: window.scrollY, top, trimmed, scrolls: h.scrollLeft > 0 };
  }, scroll);
};

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

need(before === room.css[0] && before === "overflow: hidden" && after === "overflow: clip", `the swap is ${before} for ${after}`);
need(stops.length > 0, `the page scrolls to ${stops.join(" and ")}px`);
need(!(await lay("overflow: visible", 0)).trimmed, "without either, the overhang shows");
for (const y of stops) {
  const hidden = await lay(before, y), clip = await lay(after, y);
  need(hidden.y === y && hidden.top === 10 - y, `${before}, scrolled ${y}px: the banner is at ${hidden.top}px, gone`);
  need(clip.y === y && clip.top === 0, `${after}, scrolled ${y}px: the banner sticks at ${clip.top}px`);
}
const hidden = await lay(before, 0), clip = await lay(after, 0);
need(hidden.scrolls && !clip.scrolls, "hidden makes the house a scroll container, and clip doesn't");
need(hidden.trimmed && clip.trimmed, "both trim the overhang");
await browser.close();
if (fails.length) process.exit(1);
