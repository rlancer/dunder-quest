// The general claims the Short makes, checked in a real headless Chrome before
// it renders (the Short's own larder is checked frame by frame by its stamps):
//   with flex-wrap: wrap and two rows in a tall box, align-content: normal
//   stretches the rows (the second row starts halfway down), align-items:
//   flex-start leaves it there, align-content: flex-start packs it under the
//   first, and with it on, align-items: flex-start changes nothing; with
//   flex-wrap: nowrap, align-content: flex-start changes nothing at all, and
//   align-items: flex-start puts the items at the top.
// Run with NODE_PATH=$(npm root -g) bun content/shorts/<topic>/<short>/verify.ts (render.ts does).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const short = JSON.parse(readFileSync(join(import.meta.dir, "short.json"), "utf8"));
const { w, h, css: roomCss } = short.room;
const labels: string[] = short.item.labels;
const itemCss = short.item.css.join(";");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<style>*{margin:0;padding:0;box-sizing:content-box}.c{line-height:30px;font-size:13px;white-space:nowrap}</style><div id=r></div>`);
const lay = (extra: string[]) => page.evaluate(({ css, labels, itemCss }) => {
  const r = document.getElementById("r")!;
  r.style.cssText = css;
  r.innerHTML = labels.map((l) => `<div class=c style="${itemCss}">${l}</div>`).join("");
  const o = r.getBoundingClientRect();
  return [...r.children].map((c) => { const b = c.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; });
}, { css: `position:absolute;left:0;top:0;width:${w}px;height:${h}px;` + [...roomCss, ...extra].join(";"), labels, itemCss });
const same = (a: any[], b: any[]) => a.every((x, i) => ["x", "y", "w", "h"].every((k) => Math.abs(x[k] - b[i][k]) < 1 / 32));
const tops = (a: any[]) => [...new Set(a.map((b) => b.y))].sort((p, q) => p - q);

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };

const plain = await lay([]);
const items = await lay(["align-items: flex-start"]);
const content = await lay(["align-content: flex-start"]);
const both = await lay(["align-items: flex-start", "align-content: flex-start"]);
need(tops(plain).length === 2 && tops(plain)[1] === h / 2 && plain.every((b) => b.h === h / 2), `wrap: two rows, stretched to ${h / 2}px each (align-content: normal)`);
need(same(items, plain.map((b) => ({ ...b, h: 30 }))), "wrap + align-items: flex-start: crates 30px, second row still halfway down");
need(tops(content).join() === "0,30" && content.every((b) => b.h === 30), "wrap + align-content: flex-start: rows packed at 0 and 30");
need(same(both, content), "with align-content: flex-start on, align-items: flex-start changes nothing");

const nowrap = ["flex-wrap: nowrap"];
const nw = await lay([...nowrap, "align-content: flex-start"]);
const nwPlain = await lay(nowrap);
need(tops(nw).join() === "0" && nw.every((b) => b.h === h), "nowrap + align-content: flex-start: one row, stretched full height");
need(same(nw, nwPlain), "nowrap: align-content: flex-start changes nothing");
const nwItems = await lay([...nowrap, "align-content: flex-start", "align-items: flex-start"]);
need(nwItems.every((b) => b.y === 0 && b.h === 30), "nowrap + align-items: flex-start: every crate at the top, 30px");
console.log(`(${await browser.version()})`);
await browser.close();
if (fails.length) process.exit(1);
