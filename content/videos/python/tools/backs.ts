// Paints art/<name>.jpg from backs.js: the miniatures' backgrounds and the bare page, with wobbly ink and paper grain.
//   bun content/videos/python/tools/backs.ts [hills bridge ...]
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../../shorts/node_modules/playwright/index.mjs";

const HERE = join(import.meta.dir, "..");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1980, height: 1080 } });
page.on("pageerror", (e) => { throw e; });
await page.goto(pathToFileURL(join(HERE, "tools/blank.html")).href);
const all: string[] = await page.evaluate("[...Object.keys(BACKS), 'page']");
const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const name of names) {
  const [w, h] = name === "page" ? [1920, 1080] : [1980, 960];
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(`document.body.innerHTML = '<svg width="${w}" height="${h}">' + DEFS + \`<defs>
    <filter id="ink" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="7"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75 .7" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .24  0 0 0 0 .13  0 0 0 0 .05  .55 .3 0 0 -.27"/></filter>
    <filter id="blot" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0045" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .27  0 0 0 0 .1  .85 0 0 0 -.36"/></filter></defs>\`
    + '<g filter="url(#ink)">' + (${JSON.stringify(name)} === 'page' ? PAGE() : BACKS[${JSON.stringify(name)}]()) + '</g><rect width="100%" height="100%" filter="url(#blot)"/><rect width="100%" height="100%" filter="url(#grain)"/></svg>'`);
  await page.screenshot({ path: join(HERE, `art/${name}.jpg`), type: "jpeg", quality: 84 });
  console.log("painted", name);
}
await browser.close();
