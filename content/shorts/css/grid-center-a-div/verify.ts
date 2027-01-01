// What the Short says about centering, checked in a real headless Chrome: the
// margins Al measures put the rug in the middle of the first barn and not of
// the one with the wall knocked through; justify-content and align-items put
// it there at every size the Short shows, and so do grid's two lines.
// Run with bun content/shorts/css/grid-center-a-div/verify.ts (render.ts does).
import { chromium } from "playwright";
import short from "./short.json";

const { room, item } = short;
const does = short.beats.flatMap((b: any) => b.do ?? []) as any[];
const sizes: number[][] = [[room.w, room.h], ...does.filter((a) => a.resize).map((a) => a.resize)];
const margins: string[] = does.filter((a) => a.add === `.${item.name}`).map((a) => a.css);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><style>*{margin:0;padding:0;box-sizing:border-box}</style><div id=r><div id=i></div></div>");
/** Is the rug dead in the middle, to a 32nd of a pixel? */
const centred = ([w, h]: number[], roomCss: string[], itemCss: string[] = []) =>
  page.evaluate(({ r, i }) => {
    const [room, item] = ["r", "i"].map((id) => document.getElementById(id)!);
    room.style.cssText = r;
    item.style.cssText = i;
    const a = room.getBoundingClientRect(), b = item.getBoundingClientRect();
    return Math.abs(b.left + b.right - a.left - a.right) <= 1 / 16 && Math.abs(b.top + b.bottom - a.top - a.bottom) <= 1 / 16;
  }, { r: [`width:${w}px;height:${h}px`, ...roomCss].join(";"), i: [`width:${item.w}px;height:${item.h}px`, ...itemCss].join(";") });

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

need(margins.length === 2 && await centred(sizes[0], room.css, margins), `${margins.join("; ")}: in the middle of the first barn`);
need(!await centred(sizes[1], room.css, margins), `the same margins at ${sizes[1].join(" x ")}: not in the middle`);
need(!await centred(sizes[0], room.css), "display: flex alone: not in the middle");
for (const { label, code } of short.lesson) {
  const css = code.slice(1, -1).map((line) => line.trim().replace(/;$/, ""));
  for (const size of sizes) need(await centred(size, css), `${label} at ${size.join(" x ")}: in the middle`);
}
await browser.close();
if (fails.length) process.exit(1);
