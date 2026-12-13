// Verifies Episode 4 voices and TypeScript SDK v2 snippets.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const video = JSON.parse(readFileSync(join(DIR, "video.json"), "utf8"));
const fail = (msg: string): never => { throw new Error(`mcp-transports-clients-testing verify failed: ${msg}`); };

const EXPECTED = { toby: "charlie", bea: "bella", orbit: "river" };
for (const [who, voice] of Object.entries(EXPECTED)) {
  if (video.cast?.[who]?.voice !== voice) fail(`cast.${who}.voice must be ${voice}`);
}

const transpiler = new Bun.Transpiler({ loader: "ts" });
for (const key of ["transportsDual", "clientCode", "zeroSocketTest"]) {
  transpiler.transformSync(video.snippets[key].lines.join("\n"));
}

for (const beat of video.beats) {
  if (!video.cast[beat.who]) fail(`unknown cast ${beat.who}`);
  for (const a of beat.do ?? []) {
    if (a.art && !video.art[a.art]) fail(`unknown art ${a.art}`);
    if (a.snippet && !video.snippets[a.snippet]) fail(`unknown snippet ${a.snippet}`);
  }
}
console.log("mcp-transports-clients-testing verify OK");
