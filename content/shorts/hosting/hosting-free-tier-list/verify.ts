// This is an editorial ranking. Plan terms are checked against the provider
// sources in short.json. Re-run the hosting lesson's static hosting checks
// and ensure the board, description, and lesson all give the same verdicts.
import assert from "node:assert/strict";
import { join } from "node:path";
import short from "./short.json";
import course from "../../../lessons/hosting.json";

const hosts = short.providers;
assert.equal(hosts.length, 5);
assert.equal(new Set(hosts.map(h => h.name)).size, 5);
assert.deepEqual(hosts.map(h => h.grade), ["F","F","B","A","S"]);
for (const [i, host] of hosts.entries()) {
  const row = [host.grade,host.name].join(" · ")+" — "+host.reason;
  assert.equal(short.lesson[0].code[i],row);
  assert(short.youtube.description.includes(row));
  assert(host.sources.length);
  for (const url of host.sources) {
    assert.equal(new URL(url).protocol, "https:");
    assert(short.youtube.description.includes(url));
  }
}
assert.doesNotMatch(JSON.stringify(short),/Kitchen Nightmares|Gordon|Ramsay/i);
const text = JSON.stringify(course);
assert.match(text,/Static asset requests free and unlimited/);
assert.match(text,/Netlify.{0,130}credits/i);
const check = Bun.spawnSync(["bun","test",join(import.meta.dir,"../../../lessons/hosting.test.ts")],
  {cwd: join(import.meta.dir,"../../../.."), stderr:"pipe"});
assert.equal(check.exitCode,0,check.stderr.toString());
console.log("Five provider rows agree across the board, description and lesson. Hosting tests passed.");
