// The cards the site's links preview with (1200x630), in its speed-dating look:
// site/static/img/og/site.png for the home page and every page without a card of
// its own, and og/topics/<topic>.png for each /learn/<topic>/. They're made from
// the dating profiles (site/pages/dates.ts), and committed.
//
//   bun scripts/og_topics.ts            all of them
//   bun scripts/og_topics.ts mcp site   just those
//
// Run it when a portrait or a topic's colours change, or for a new topic. No
// counts on a card: a preview outlives them.

import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { TOPICS, type TopicKey } from "../content/topics.ts";
import { DATES, type Profile, portraitUrl } from "../site/pages/dates.ts";
import { COURSE_TOPICS } from "../site/static/social/bar.ts";

const ROOT = resolve(import.meta.dir, "..");
const OG = join(ROOT, "site", "static", "img", "og");
const uri = (file: string, type: string) => `data:${type};base64,${readFileSync(file).toString("base64")}`;

const portrait = (key: TopicKey) => {
  const file = portraitUrl(key, join(ROOT, "site") + "/");
  return uri(file, file.endsWith(".svg") ? "image/svg+xml" : "image/png");
};

/** Someone's photo from the dating cards, `style` saying where it goes. */
function photo(key: TopicKey, style: string): string {
  const { wall, glow, tall }: Profile = DATES[key];
  return `<div class="card" style="${style}"><div class="photo" style="background:radial-gradient(circle at 50% 60%, ${glow} 0 150px, ${wall} 151px)">
    <img src="${portrait(key)}" style="height:${Math.round((tall ?? 300) * 1.2)}px${key === "blood" ? ";image-rendering:auto" : ""}"></div><b>${TOPICS[key].word}</b></div>`;
}

const html = (body: string) => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;700&family=Shrikhand&display=block">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #ff8fc0; color: #4a0618; font: 34px/1.3 "Atkinson Hyperlegible Next"; }
  .copy { position: absolute; left: 70px; top: 0; width: 640px; height: 630px; padding: 48px 0 46px; display: flex; flex-direction: column; }
  h1 { font: 400 112px/0.96 Shrikhand; color: #b8002f; margin: auto 0 24px; }
  p { max-width: 560px; }
  .play { display: inline-flex; align-items: center; gap: 18px; width: fit-content; margin: 30px 0 auto; padding: 15px 34px; border-radius: 99px; background: #ffe14d; font-weight: 700; }
  .play::before { content: ""; width: 24px; height: 30px; background: currentColor; clip-path: polygon(0 0, 100% 50%, 0 100%); }
  .site { margin-top: 22px; font-weight: 700; font-size: 28px; }
  .card { position: absolute; width: 390px; box-shadow: 0 0 0 7px #ff8fc0; background: #fff; border-radius: 30px; overflow: hidden; }
  .photo { display: flex; align-items: flex-end; justify-content: center; height: 396px; overflow: hidden; }
  .photo img { max-width: 92%; object-fit: contain; object-position: 50% 100%; image-rendering: pixelated; }
  .card b { display: block; padding: 12px 26px 18px; font: 400 52px/1.1 Shrikhand; color: #b8002f; }
  .back { position: absolute; background: #b8002f; border-radius: 30px; }
</style>${body}`;

const topicCard = (key: TopicKey) => html(`
  <div class="copy"><h1 data-fit>Learn ${TOPICS[key].word}</h1><p>${DATES[key].bio}</p>
    <span class="play">${COURSE_TOPICS.has(key) ? "Free video course" : "Free one-minute videos"}</span><span class="site">dunderquest.com</span></div>
  <div class="back" style="right:64px;top:92px;width:390px;height:474px;transform:rotate(8deg)"></div>
  ${photo(key, "right:76px;top:74px;transform:rotate(-3deg)")}`);

const siteCard = () => html(`
  <div class="copy" style="width:540px"><h1 style="font-size:104px">What do you want to learn?</h1>
    <span class="play" style="margin-top:12px">Free programming videos</span><span class="site">dunderquest.com</span></div>
  ${photo("mcp", "right:-180px;top:110px;transform:rotate(13deg)")}
  ${photo("hosting", "right:10px;top:88px;transform:rotate(5deg)")}
  ${photo("python", "right:170px;top:74px;transform:rotate(-5deg)")}`);

const want = process.argv.slice(2);
const cards: [string, () => string][] = [["site", siteCard], ...(Object.keys(TOPICS) as TopicKey[]).map((key): [string, () => string] => [key, () => topicCard(key)])];
const unknown = want.filter((name) => !cards.some(([key]) => key === name));
if (unknown.length) throw new Error(`no such card: ${unknown.join(", ")}`);

const { chromium } = createRequire(join(ROOT, "content", "shorts", "render.ts"))("playwright");
mkdirSync(join(OG, "topics"), { recursive: true });
const browser = await chromium.launch(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, make] of cards) {
  if (want.length && !want.includes(name)) continue;
  await page.setContent(make(), { waitUntil: "networkidle" });
  const ok = await page.evaluate(async () => {
    await document.fonts.ready;
    // A long name comes down in size until it fits beside the photo.
    const h1 = document.querySelector<HTMLElement>("h1[data-fit]");
    for (let size = 112; h1 && h1.scrollWidth > 640 && size > 60; size -= 4) h1.style.fontSize = `${size}px`;
    return document.fonts.check("40px Shrikhand") && [...document.fonts].some((f) => f.family.includes("Shrikhand") && f.status === "loaded");
  });
  if (!ok) throw new Error("Shrikhand didn't load, so the card would be in the wrong face");
  const file = name === "site" ? join(OG, "site.png") : join(OG, "topics", `${name}.png`);
  await page.screenshot({ path: file });
  console.log(`${file.slice(ROOT.length + 1)}  ${Math.round(statSync(file).size / 1024)} KB`);
}
await browser.close();
