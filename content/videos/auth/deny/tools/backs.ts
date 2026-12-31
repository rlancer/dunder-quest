// Paints art/<name>.jpg from backs.js: the backdrops, with film grain.
//   bun content/videos/auth/deny/tools/backs.ts [gate dunes ...]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../../../shorts/node_modules/playwright/index.mjs";

const HERE = join(import.meta.dir, "..");
mkdirSync(join(HERE, "art"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1980, height: 1140 } });
page.on("pageerror", (e) => { throw e; });
await page.goto(pathToFileURL(join(HERE, "tools/blank.html")).href);
await page.evaluate("document.fonts.load('40px Krona')");
const all: string[] = await page.evaluate("Object.keys(BACKS)");
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : all) {
  await page.evaluate(`document.body.innerHTML = '<svg width="1980" height="1140">' + \`<defs>
    <filter id="ink" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .08  0 0 0 0 .04  0 0 0 0 .03  .7 .4 0 0 -.38"/></filter></defs>\`
    + '<g filter="url(#ink)">' + BACKS[${JSON.stringify(name)}]() + '</g><rect width="100%" height="100%" filter="url(#grain)"/></svg>'`);
  await page.screenshot({ path: join(HERE, `art/${name}.jpg`), type: "jpeg", quality: 84 });
  console.log("painted", name);
}
await browser.close();
