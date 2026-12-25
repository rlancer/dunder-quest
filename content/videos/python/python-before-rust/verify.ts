import assert from "node:assert/strict";
import { verify } from "../verify.ts";
import video from "./video.json";

await verify(import.meta.dir);

// The native library runs in CPython, outside the course's WebAssembly runtime, so its lines are held to bench.py,
// and every time on screen to the run in the README.
const bench = await Bun.file(new URL("bench.py", import.meta.url)).text();
const readme = await Bun.file(new URL("README.md", import.meta.url)).text();
for (const s of Object.values<any>(video.snippets)) if (s.lang === "bench") for (const line of s.code) assert(bench.includes(line), line);
let times = 0;
for (const beat of video.beats as any[]) for (const shot of beat.do ?? []) for (const [name, ms] of shot.args?.rows ?? []) { assert(readme.includes(`| ${ms} ms |`), `${name}: ${ms} ms`); times++; }
assert(times >= 6, "the times are on screen");
assert.equal(Math.round(46.105 / 0.882), 52);
assert(989.024 / 46.105 > 20);
