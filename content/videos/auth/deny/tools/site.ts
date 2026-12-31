// Draws the two pictures the site borrows from Deny, with the show's own puppets and sets:
//   site/static/img/dates/auth.png     Noah Entry, for Auth's dating profile (site/pages/dates.ts): small, so he's in pixels like the rest
//   site/static/img/screens/auth.jpg   the wall, for Auth's card on /learn/ (site/pages/screens.ts)
//   bun content/videos/auth/deny/tools/site.ts
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../../../shorts/node_modules/playwright/index.mjs";

const HERE = join(import.meta.dir, ".."), IMG = join(HERE, "../../../../site/static/img");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.on("pageerror", (e) => { throw e; });
await page.goto(pathToFileURL(join(HERE, "tools/blank.html")).href);

// Noah, from the waist up: 192 across.
const W = 192, H = 176;
await page.setViewportSize({ width: W, height: H });
await page.evaluate(`document.body.style.background = 'transparent'; document.body.innerHTML = '<svg width="${W}" height="${H}" viewBox="-210 -592 424 388.7" shape-rendering="crispEdges">' + noah({ la: [-14, 14], ra: [16, 20], brow: 3, smile: .5, look: .1 }) + '</svg>'`);
await page.screenshot({ path: join(IMG, "dates/auth.png"), omitBackground: true });

// The wall, the door, Noah in front of it, and somebody who only came in for a glass of water.
await page.setViewportSize({ width: 960, height: 540 });
const back = `data:image/jpeg;base64,${readFileSync(join(HERE, "art/gatewide.jpg")).toString("base64")}`;
await page.evaluate(`document.body.innerHTML = '<svg width="960" height="540" viewBox="620 480 853.3 480"><image href="${back}" x="-30" y="-30" width="1980" height="1140"/>' + at(990, 922, otto({ la: [-14, -8], ra: [14, 8], head: -15, lookY: -1, eye: 'wide', brow: 12 }), 0, .2) + at(1112, 922, noah({ la: [-14, 14], ra: [86, 74], look: .8 }), 0, -.2, .2) + '</svg>'`);
await page.waitForTimeout(200);
const png = join(IMG, "screens/auth-raw.png");
await page.screenshot({ path: png });
await browser.close();
const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-q:v", "3", join(IMG, "screens/auth.jpg")], { encoding: "utf8" });
rmSync(png);
if (r.status !== 0) throw new Error(r.stderr);
console.log("drew dates/auth.png and screens/auth.jpg");
