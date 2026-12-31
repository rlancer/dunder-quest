// Paints art/<name>.jpg from backs.js: the backdrops, with wobbly ink and paper grain.
//   bun content/videos/git/tools/backs.ts [stage dark ...]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../../shorts/node_modules/playwright/index.mjs";

const HERE = join(import.meta.dir, "..");
mkdirSync(join(HERE, "art"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1980, height: 1140 } });
page.on("pageerror", (e) => { throw e; });
await page.goto(pathToFileURL(join(HERE, "tools/blank.html")).href);
await page.evaluate("document.fonts.load('40px Limelight')");
const all: string[] = await page.evaluate("Object.keys(BACKS)");
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : all) {
  await page.evaluate(`document.body.innerHTML = '<svg width="1980" height="1140">' + \`<defs>
    <filter id="ink" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="6"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .03  0 0 0 0 .12  .5 .3 0 0 -.3"/></filter></defs>\`
    + '<g filter="url(#ink)">' + BACKS[${JSON.stringify(name)}]() + '</g><rect width="100%" height="100%" filter="url(#grain)"/></svg>'`);
  await page.screenshot({ path: join(HERE, `art/${name}.jpg`), type: "jpeg", quality: 84 });
  console.log("painted", name);
}
await browser.close();
