// Runs every line the Short's console shows (the preamble that's on screen
// from the first frame, then every line typed) through one real Node REPL
// session (`node -i`, the same prompt the console shows, so an array comes
// back as [ 1, NaN, NaN ] and a string quoted), in the same order, and
// demands that the REPL prints exactly the answer the Short shows under each.
// The lines and answers are read from short.json, which page.html draws from
// too. Then it checks, each as a node program of its own, the claims the talk
// and the description make that no answer shows on its own:
//   - map calls the function with three arguments: the item, its index, the array;
//   - so form.map(parseInt) is parseInt('1', 0), parseInt('2', 1), parseInt('3', 2);
//   - a radix of 0 means work it out (1), base 1 is NaN, '3' isn't a binary digit;
//   - ['10', '10', '10'] ends on parseInt('10', 2), which is 2;
//   - Number takes just the one argument (it ignores the index);
//   - the description's fix, function (s) { return parseInt(s, 10) };
//   - the caveat: Number('12px') is NaN, parseInt('12px', 10) is 12, Number('') is 0;
// and that every line of the /shorts/ lesson prints the answer its comment says.
//
//   bun content/shorts/javascript/flatmates-map-parseint/verify.ts   (render.ts runs it)

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const typed: { code: string; out: string }[] = [
  ...(short.preamble ?? []),
  ...short.beats.flatMap((b: any) => (b.do ?? []).filter((a: any) => a.kind === "type")),
];
if (typed.length < 5) throw new Error("nothing typed");

// One REPL session, lines in order; with its input piped it prints "> " and the answer.
function repl(lines: string[]): string[] {
  const r = spawnSync("node", ["-i"], {
    input: lines.join("\n") + "\n.exit\n",
    encoding: "utf8",
    env: { ...process.env, NODE_DISABLE_COLORS: "1", NODE_REPL_HISTORY: "" },
  });
  if (r.status !== 0) throw new Error(`node -i failed: ${r.stderr}`);
  return r.stdout.split("\n").filter((l) => l.startsWith("> ") && l.length > 2).map((l) => l.slice(2));
}

const version = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim();
const fails: string[] = [];
const answers = repl(typed.map((x) => x.code));
if (answers.length !== typed.length) fails.push(`the REPL gave ${answers.length} answers for ${typed.length} lines`);
typed.forEach((x, i) => {
  const ok = answers[i] === x.out;
  console.log(`  ${ok ? "ok  " : "FAIL"} > ${x.code}  ->  ${answers[i]}${ok ? "" : `  (the Short shows ${x.out})`}`);
  if (!ok) fails.push(`> ${x.code}: node says ${answers[i]}, the Short shows ${x.out}`);
});

// The claims, each its own program, printed with console.log and held to Node's exact text.
const claims: [string, string, string][] = [
  ["const seen = []; ['1', '2', '3'].map(function () { seen.push([...arguments].length); }); console.log(seen)", "[ 3, 3, 3 ]", "map passes three arguments"],
  ["const a = ['1', '2', '3']; const got = []; a.map((s, i, arr) => got.push(s, i, arr === a)); console.log(got.join(' '))", "1 0 true 2 1 true 3 2 true", "the item, its index, and the array"],
  ["console.log([parseInt('1', 0), parseInt('2', 1), parseInt('3', 2)])", "[ 1, NaN, NaN ]", "it's parseInt('1', 0), ('2', 1), ('3', 2)"],
  ["console.log(parseInt('1', 0) === parseInt('1'), parseInt('2', 1), parseInt('1', 1), parseInt('3', 2), parseInt('1', 2))", "true NaN NaN NaN 1", "0 means work it out, base 1 is never allowed, 3 isn't binary"],
  ["console.log(['1', '2', '3'].map(parseInt))", "[ 1, NaN, NaN ]", "the title's code"],
  ["console.log(['10', '10', '10'].map(parseInt), parseInt('10', 2))", "[ 10, NaN, 2 ] 2", "ten, ten, ten; and 10 in binary is two"],
  ["console.log(Number('2', 1), Number('3', 2), Number.length)", "2 3 1", "Number takes just the one"],
  ["console.log(['1', '2', '3'].map(function (s) { return parseInt(s, 10) }), ['1', '2', '3'].map(Number))", "[ 1, 2, 3 ] [ 1, 2, 3 ]", "the description's fixes"],
  ["console.log(Number('12px'), parseInt('12px', 10), Number(''))", "NaN 12 0", "the description's caveat"],
];
for (const [code, want, what] of claims) {
  const r = spawnSync("node", ["-e", code], { encoding: "utf8", env: { ...process.env, NODE_DISABLE_COLORS: "1" } });
  const got = r.stdout.trim();
  console.log(`  ${got === want ? "ok  " : "FAIL"} ${what}: ${got}`);
  if (got !== want) fails.push(`${what}: node prints ${got}, the Short says ${want}`);
}

// The description: no < or >, and the numbers it quotes are the ones above.
const desc: string = short.youtube.description;
if (/[<>]/.test(desc + short.youtube.title)) fails.push("a < or > in the YouTube title or description");
for (const needle of ['map(parseInt) gives [1, NaN, NaN]', 'parseInt("1", 0), which is 1', 'parseInt("2", 1), which is NaN', 'parseInt("3", 2), which is NaN',
  '[10, NaN, 2]', '.map(Number) gives [1, 2, 3]', 'function (s) { return parseInt(s, 10) }', 'Number("12px") is NaN where parseInt("12px", 10) is 12', 'Number("") is 0'])
  if (!desc.includes(needle)) fails.push(`the description no longer says ${needle}`);

// The lesson on /shorts/: every line, run in the REPL, prints what its comment says (up to a colon).
for (const block of short.lesson) {
  const rows = block.code.map((l: string) => { const [code, said] = l.split("//"); return { code: code.trim(), said: said.trim().split(":")[0] }; });
  const got = repl(rows.map((r: any) => r.code));
  rows.forEach((r: any, i: number) => {
    const ok = got[i] === r.said;
    console.log(`  ${ok ? "ok  " : "FAIL"} lesson: ${r.code}  ->  ${got[i]}`);
    if (!ok) fails.push(`lesson ${r.code}: node says ${got[i]}, the lesson says ${r.said}`);
  });
}

if (fails.length) {
  console.error(`verify: the Short disagrees with Node ${version}:\n` + fails.join("\n"));
  process.exit(1);
}
console.log(`verify: all ${typed.length} lines answer as Node ${version}'s REPL does, and its claims hold`);
