// The general claims the Short makes, checked in a real headless Chrome before
// it renders (the Short's own kitchen is checked frame by frame by its stamps):
//   in a flex row, justify-self: flex-end (or end) on one item moves nothing,
//   though Chrome keeps the value; justify-content: space-between puts the
//   last item at the end but moves the middle one too; margin-left: auto on
//   the last item puts it on the far wall and leaves the others packed at the
//   start, at every width the Short shows; and in a grid, justify-self: end
//   does move an item (Hugh's "In a grid, it works").
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const { w, h, css: roomCss } = short.room;
const unitCss: string = short.item.css.join(";");
const doorCss: string = short.others[0].css.join(";");
const widths: number[] = [w, ...short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.resize).map((a: any) => a.resize[0]))];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<style>*{margin:0;padding:0;box-sizing:content-box}</style><div id=r></div>`);
type Box = { x: number; y: number; w: number; h: number };
const lay = (width: number, room: string[], unit: string[], door: string[], self = "") =>
  page.evaluate(({ css, u, d }) => {
    const r = document.getElementById("r")!;
    r.style.cssText = css;
    r.innerHTML = `<div style="${u}">OVEN</div><div style="${u}">SINK</div><div id=d style="${d}"></div>`;
    const o = r.getBoundingClientRect();
    const boxes = [...r.children].map((c) => { const b = c.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; });
    return { boxes, justifySelf: getComputedStyle(document.getElementById("d")!).justifySelf };
  }, { css: `position:absolute;left:0;top:0;width:${width}px;height:${h}px;` + [...roomCss, ...room].join(";"),
       u: [unitCss, ...unit].join(";"), d: [doorCss, ...door].join(";") });
const same = (a: Box[], b: Box[]) => a.every((x, i) => (["x", "y", "w", "h"] as const).every((k) => Math.abs(x[k] - b[i][k]) < 1 / 32));
const packedAt = (b: Box[]) => b[0].x === 0 && b[1].x === b[0].x + b[0].w;
const atEnd = (b: Box[], width: number) => Math.abs(b[2].x + b[2].w - width) < 1 / 32;

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

const plain = await lay(w, [], [], []);
need(packedAt(plain.boxes) && plain.boxes[2].x === 120, "display: flex: oven, sink, door packed at the start");
for (const v of ["flex-end", "end", "right"]) {
  const s = await lay(w, [], [], [`justify-self: ${v}`]);
  need(!["auto", "normal", ""].includes(s.justifySelf) && same(s.boxes, plain.boxes), `flex row + justify-self: ${v} on the door: computed as ${s.justifySelf}, and nothing moves`);
}
const sb = await lay(w, ["justify-content: space-between"], [], []);
need(atEnd(sb.boxes, w) && !packedAt(sb.boxes) && sb.boxes[1].x > 60, `space-between: door at the end, but the sink moves off the oven (sink at ${sb.boxes[1].x}px)`);
for (const width of widths) {
  const m = await lay(width, [], [], ["margin-left: auto"]);
  need(packedAt(m.boxes) && atEnd(m.boxes, width) && m.boxes[2].w === 36, `margin-left: auto on the door at ${width}px: oven and sink packed, door on the far wall`);
}
// And in a grid, justify-self does move an item within its cell.
const grid = await page.evaluate(() => {
  const r = document.getElementById("r")!;
  r.style.cssText = "position:absolute;left:0;top:0;width:240px;height:60px;display:grid;grid-template-columns:1fr";
  r.innerHTML = `<div style="width:36px"></div>`;
  const before = (r.firstChild as HTMLElement).getBoundingClientRect().left;
  (r.firstChild as HTMLElement).style.justifySelf = "end";
  return { before, after: (r.firstChild as HTMLElement).getBoundingClientRect().right };
});
need(grid.before === 0 && grid.after === 240, "grid + justify-self: end: the item moves to the end of its cell");
console.log(`(${await browser.version()})`);
await browser.close();
if (fails.length) process.exit(1);
