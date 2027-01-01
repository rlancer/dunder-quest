// Truth check: every command on this Short's terminal runs in real Git again (content/videos/git/tools/disasters.ts) and
// must print exactly what's shown, and so must the ones in its written lesson that it doesn't have room to show.
import assert from "node:assert/strict";
import { join } from "node:path";
import { asRecorded, disasters } from "../../../videos/git/tools/disasters.ts";

const short = await Bun.file(join(import.meta.dir, "short.json")).json(), real: Record<string, { cmd: string; out: string[] }[]> = asRecorded(disasters());
for (const [name, steps] of Object.entries(short.runs)) assert.deepEqual(steps, real[name], `what Git printed for "${name}" (run content/videos/git/tools/short.ts again)`);
let shown = 0;
for (const beat of short.beats) for (const a of beat.do) if (a.kind === "term") {
  const step = short.runs[a.run][a.i], lines = [step.cmd, ...(a.lines ? a.lines.map((j: number) => step.out[j]) : step.out)];
  assert(lines.some((l: string) => l.includes(a.mark)), `"${a.mark}" isn't on the terminal in "${beat.text}"`);
  shown++;
}
// The lesson: the branch comes back from its number, the reset from the reflog, lease refuses, -n only says, and a deleted key is still there.
const was = real.branch[1].out[0].match(/was (\w+)/)![1], lesson = JSON.stringify(short.lesson);
assert.equal(real.branch[2].cmd, `git branch bridge ${was}`); assert(lesson.includes(`git branch bridge ${was}`));
assert(real.reset[3].cmd === "git reset --hard HEAD@{1}" && real.reset[3].out[0].includes("Build the towers"));
assert(real.reset[4].out.length === 0 && real.reset[0].out[0].includes("M roof"), "the uncommitted edit is gone");
assert(real.force[1].cmd.endsWith("--force-with-lease") && real.force[1].out.some((l) => l.includes("rejected")));
assert(real.clean[0].cmd === "git clean -ndx" && real.clean[0].out.every((l) => l.startsWith("Would remove")));
assert(real.add[3].cmd === "git rm .env" && real.add[6].cmd === "git show HEAD~1:.env" && real.add[6].out[0].startsWith("API_KEY="));
console.log(`prince-worst-git-command verified: ${shown} commands print what's shown`);
