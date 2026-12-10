// Holds the Short to real regex: every pattern the poster shows, run over every
// address on the mailing list, through JavaScript's own RegExp (bun's), and the
// answer demanded byte for byte from short.json's "shows" table, which is what
// the page lights up. (The page checks Chromium's RegExp against the same table
// on every frame it draws, so the two engines are held to each other too.)
//
//   bun content/shorts/greedy/greedy-email-regex/verify.ts           # check (render.ts runs this)
//   bun content/shorts/greedy/greedy-email-regex/verify.ts --write   # write "shows" from RegExp, then check
//
// It also checks what the lines claim: the strict poster catches the plain
// address and turns away exactly the four real ones the Sheriff counts (with a
// plus sign, a subdomain, an apostrophe and a long ending), the loose one
// catches every real one and frees both typos, both posters catch the .cm typo
// (no regex can tell), every stamp is what the poster really did, and every
// line of code in the YouTube description and the lesson prints what its
// comment says.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FILE = join(import.meta.dir, "short.json");
const raw = readFileSync(FILE, "utf8");
const short = JSON.parse(raw);
const problems: string[] = [];
const fail = (s: string) => problems.push(s);

type Found = [number, string] | null;
const run = (pattern: string, text: string): Found => {
  const m = new RegExp(pattern).exec(text);
  return m ? [m.index, m[0]] : null;
};
const caught = (p: string, text: string) => new RegExp(p).test(text);

const STRICT = "^[a-zA-Z0-9._]+@[a-zA-Z]+\\.[a-zA-Z]{2,3}$";
const LOOSE = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";

// Every state the poster goes through, in the order the beats list them.
type State = { lineup: string; chips: string[] };
const pattern = (s: State) => s.chips.join("");
const states: { s: State; stamp?: any }[] = [];
const s: State = { lineup: short.start.lineup, chips: [...short.start.chips] };
states.push({ s: structuredClone(s) });
const order: string[] = [];
for (const beat of short.beats) {
  for (const a of beat.do ?? []) {
    if (a.kind === "chip") s.chips.splice(a.index ?? s.chips.length, 0, a.chip);
    else if (a.kind === "set") s.chips[a.index] = a.chip;
    else if (a.stamp) { states.push({ s: structuredClone(s), stamp: a }); order.push(`stamp ${a.stamp}`); continue; }
    else continue;
    order.push(`${a.kind} ${a.index ?? ""} ${a.chip}`);
    states.push({ s: structuredClone(s) });
  }
}

// The table, from the real RegExp.
const table: Record<string, Record<string, Found[]>> = {};
for (const { s } of states) {
  const p = pattern(s);
  if (!p) continue;
  (table[s.lineup] ??= {})[p] = short.lineups[s.lineup].lines.map((l: any) => run(p, l.text));
}
if (process.argv.includes("--write")) {
  short.shows = table;
  const json = JSON.stringify(short.shows);
  writeFileSync(FILE, raw.replace(/"shows": \{[\s\S]*?\},\n  "beats"/, () => `"shows": ${json},\n  "beats"`));
  console.log("wrote shows");
  short.shows = JSON.parse(json);
}
if (JSON.stringify(short.shows) !== JSON.stringify(table))
  fail(`short.json's "shows" isn't what RegExp says: run with --write.\n  has  ${JSON.stringify(short.shows)}\n  real ${JSON.stringify(table)}`);

// The two finished posters are the ones the Short teaches.
const finished = states.filter((x) => x.s.chips.at(-1) === "$").map((x) => pattern(x.s));
if (!finished.includes(STRICT)) fail(`the strict poster never appears: ${finished.join(" | ")}`);
if (finished.at(-1) !== LOOSE) fail(`the last poster isn't the loose one: ${finished.at(-1)}`);

// What the lines claim, address by address.
const lines = short.lineups.mail.lines;
const want = (l: any) => l.want;
const real = lines.filter((l: any) => want(l) === "catch");
const typos = lines.filter((l: any) => want(l) === "free");
const unknown = lines.filter((l: any) => want(l) === "unknown");
const turnedAway = real.filter((l: any) => !caught(STRICT, l.text)).map((l: any) => l.text);
if (turnedAway.length !== 4) fail(`the Sheriff says four real addresses are turned away; it's ${turnedAway.length}: ${turnedAway}`);
if (!caught(STRICT, real[0].text)) fail(`the strict poster should catch the plain ${real[0].text}`);
const kinds: [RegExp, string][] = [[/\+/, "plus sign"], [/@[^@]*\..*\..*\./, "subdomain"], [/'/, "apostrophe"], [/\.[a-z]{4,}$/, "long ending"]];
for (const [re, what] of kinds) if (!turnedAway.some((t: string) => re.test(t))) fail(`no turned-away address has a ${what}`);
for (const l of typos) {
  if (caught(STRICT, l.text)) fail(`strict catches the typo ${l.text}`);
  if (caught(LOOSE, l.text)) fail(`loose catches the typo ${l.text}`);
}
for (const l of real) if (!caught(LOOSE, l.text)) fail(`loose turns away the real ${l.text}`);
if (unknown.length !== 1 || unknown[0].text !== "dot@example.cm") fail("the unknown row should be dot@example.cm");
for (const l of unknown) for (const p of [STRICT, LOOSE]) if (!caught(p, l.text)) fail(`/${p}/ doesn't catch ${l.text}, so it isn't "no regex can tell"`);
// Every real address is one an address can be: a plus, an apostrophe, a dot in
// the local part are all atext in RFC 5322; .studio and .co.uk are real endings.
// And every one sits at an example domain.
for (const l of lines) if (!/@(?:[a-z]+\.)?example(?:\.|$)/.test(l.text)) fail(`${l.text} isn't at an example domain`);

// Every stamp: "right" means every catch is caught and every free is freed
// (the unknown row aside); "fooled" means the poster catches the unknown row.
const verdicts = (p: string) => ({
  right: p.endsWith("$") && lines.every((l: any) => l.want === "unknown" || caught(p, l.text) === (l.want === "catch")),
  fooled: p.endsWith("$") && unknown.every((l: any) => caught(p, l.text)),
});
for (const { s, stamp } of states) {
  if (!stamp) continue;
  const v: any = verdicts(pattern(s));
  if (!(stamp.check in v)) fail(`stamp ${stamp.stamp} checks ${stamp.check}`);
  else if (v[stamp.check] !== stamp.ok) fail(`stamp "${stamp.stamp}" says ${stamp.check}=${stamp.ok}, but /${pattern(s)}/ makes it ${v[stamp.check]}`);
}

// The timeline (when render.ts has written one) happens in the order checked here.
try {
  const tl = JSON.parse(readFileSync(join(import.meta.dir, "out", "timeline.json"), "utf8"));
  const got = tl.actions.filter((a: any) => ["chip", "set", "stamp"].includes(a.kind))
    .map((a: any) => a.kind === "stamp" ? `stamp ${a.text}` : `${a.kind} ${a.index ?? ""} ${a.chip}`);
  if (JSON.stringify(got) !== JSON.stringify(order)) fail(`the timeline's order isn't the beats' order:\n  ${got.join(" | ")}\n  ${order.join(" | ")}`);
} catch (e: any) { if (e.code !== "ENOENT") throw e; }

// The description's and the lesson's code, run.
const code = [...short.youtube.description.split("\n"), ...short.lesson.flatMap((b: any) => b.code)].filter((l: string) => l.includes(".test("));
if (code.length < 6) fail("the description has too little code");
for (const line of code) {
  const m = /^\/(.*)\/\.test\("(.*)"\)\s+\/\/ (true|false)\b/.exec(line);
  if (!m) { fail(`can't read: ${line}`); continue; }
  if (m[1] !== STRICT && m[1] !== LOOSE) fail(`${line}: not one of the Short's two posters`);
  if (!lines.some((l: any) => l.text === m[2])) fail(`${line}: an address the Short doesn't show`);
  const got = new RegExp(m[1]).test(m[2]);
  if (String(got) !== m[3]) fail(`${line}\n  really gives ${got}`);
}
// YouTube refuses < and > in a title or description; and a phone cuts a title at 70.
for (const k of ["title", "description"]) if (/[<>]/.test(short.youtube[k])) fail(`YouTube won't take < or > in the ${k}`);
if (short.youtube.title.length > 70) fail(`title is ${short.youtube.title.length} characters`);

if (problems.length) { console.error("verify.ts:\n" + problems.join("\n")); process.exit(1); }
const n = Object.values(table).reduce((k, t) => k + Object.keys(t).length, 0);
console.log(`verify.ts: ${n} patterns on the poster over ${lines.length} addresses, every match JavaScript's RegExp's; ${code.length} lines of code run`);
