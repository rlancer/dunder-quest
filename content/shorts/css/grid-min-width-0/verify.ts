// What the Short says about min-width, checked in a real headless Chrome: a
// flex: 1 board whose text is one long word won't go narrower than that word,
// so it squashes the door and goes out through the wall; min-width: 0 lets it
// shrink, with the word still hanging out of it; and overflow: hidden with
// text-overflow: ellipsis keeps it in, at every width the Short shows.
// Run with bun content/shorts/css/grid-min-width-0/verify.ts (render.ts does).
import { chromium } from "playwright";
import short from "./short.json";

const { room, item } = short;
const door = short.others[0];
const does = short.beats.flatMap((b: any) => b.do ?? []) as any[];
const widths: number[] = does.filter((a) => a.resize).map((a) => a.resize[0]);
const fixes: string[] = does.filter((a) => a.add === `.${item.name}`).map((a) => a.css);
const DOOR = parseFloat(door.css[0].split(":")[1]);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><style>*{margin:0;padding:0;box-sizing:border-box}</style><div id=r><div id=b></div><div id=d></div></div>");
const lay = (w: number, board: string[]) =>
  page.evaluate(({ r, b, d, text }) => {
    const [room, board, door] = ["r", "b", "d"].map((id) => document.getElementById(id)!);
    room.style.cssText = r;
    board.style.cssText = b;
    door.style.cssText = d;
    board.textContent = text;
    const words = document.createRange();
    words.selectNodeContents(board);
    return {
      board: board.getBoundingClientRect().width, door: door.getBoundingClientRect().width, end: door.getBoundingClientRect().right,
      word: words.getBoundingClientRect().width, scroll: board.scrollWidth, minWidth: getComputedStyle(board).minWidth,
      overflow: getComputedStyle(board).overflowX, dots: getComputedStyle(board).textOverflow,
    };
  }, { r: [`width:${w}px;height:${room.h}px;font:16px monospace`, ...room.css].join(";"), b: [...item.css, ...board].join(";"), d: door.css.join(";"), text: item.text });

const fails: string[] = [];
const need = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

need(JSON.stringify(fixes) === JSON.stringify(["min-width: 0", "overflow: hidden", "text-overflow: ellipsis"]), `the fixes are ${fixes.join(", ")}`);
const wide = await lay(600, []);
need(wide.minWidth === "auto" && near(wide.board, 600 - DOOR) && near(wide.door, DOOR), "with room to spare: min-width is auto, the board fills the wall and the door is whole");
const stuck = await lay(widths[0], []);
need(near(stuck.board, stuck.word) && stuck.board > widths[0], `at ${widths[0]}px the board stays as wide as its word (${stuck.board}px), past the wall`);
need(stuck.door < DOOR, `and the door is squashed (${stuck.door}px of ${DOOR}px)`);
const shrunk = await lay(widths[0], fixes.slice(0, 1));
need(near(shrunk.board, widths[0] - DOOR) && near(shrunk.door, DOOR) && near(shrunk.end, widths[0]), "min-width: 0: the board fits and the door is whole");
need(shrunk.word > shrunk.board && shrunk.overflow === "visible", "and the word still hangs out of the board");
for (const w of widths) {
  const cut = await lay(w, fixes);
  need(near(cut.door, DOOR) && near(cut.end, w) && cut.overflow === "hidden" && cut.dots === "ellipsis", `all three at ${w}px: inside the wall, door whole, word ${cut.scroll > cut.board ? "cut with dots" : "fits"}`);
}
await browser.close();
if (fails.length) process.exit(1);
