import assert from "node:assert/strict";
import { verify } from "../verify.ts";
import video from "./video.json";

await verify(import.meta.dir);

// The native library runs in CPython, outside the course's WebAssembly runtime.
const bench = await Bun.file(new URL("bench.py", import.meta.url)).text();
for (const beat of video.beats) {
  for (const action of beat.do) {
    if ("example" in action) {
      for (const line of action.example) assert(bench.includes(line), line);
    }
  }
}
for (const { at, title } of video.chapters) {
  assert(video.youtube.description.split("\n").includes(`${at} ${title}`));
}
