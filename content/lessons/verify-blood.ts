// Holds the Blood lessons (content/lessons/blood.json) to the real compiler, the one pinned in
// content/videos/blood/toolchain.json. Blood is pre-alpha and breaks between releases, so everything says which one.
//
//   bun content/lessons/verify-blood.ts             checks everything (CI's check (lessons))
//   bun content/lessons/verify-blood.ts --require   the same, but fails if the WebAssembly can't be built here (CI)
//   bun content/lessons/verify-blood.ts --write     and writes blood/results.json and blood/hearses.wasm first
//
// 1. The cards and quick checks: each is compiled, and refused, run or tested, as blood/cards.ts says it has to be. Every
//    line on a screen has to have come back from the command above it (a screen can show part of a line).
// 2. The Day Shift (blood/jobs.ts): every version of every program, which has to do just what results.json says it did,
//    since that's what the page shows.
// 3. hearses.wasm, the Blood that runs in the page: built again from hearses.blood, it has to give the same answers as the
//    one that's committed. (Compared by what they do, since another Clang writes other bytes.)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pinned from "../videos/blood/toolchain.json";
import { blood } from "../videos/blood/verify.ts";
import { ALSO, HOW, type How } from "./blood/cards.ts";
import { type Did, JOBS, RESULTS, type Results, type Run, fingerprint, results } from "./blood/jobs.ts";
import { versions } from "./blood/versions.ts";
import bank from "./blood.json";

const HERE = join(import.meta.dir, "blood"), WRITE = process.argv.includes("--write"), REQUIRE = process.argv.includes("--require");
const env = { ...process.env, BLOOD_TOOLCHAIN: "local", LC_ALL: "C", NO_COLOR: "1", GCC_COLORS: "" };
const MAIN = "pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {";
const problems: string[] = [];

async function sh(cmd: string, args: string[], cwd: string, shown: string): Promise<Run> {
  const p = Bun.spawn([cmd, ...args], { cwd, env, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  const lines = (out + err).replace(/\n+$/, "").split("\n").map((l) => l.trimEnd()).filter((l) => l);
  // A stack trace is long and has this machine's addresses in it, so it's left out, and a … says so.
  const from = lines.findIndex((l) => /^\s*(stack|backtrace):$/.test(l));
  if (from >= 0) {
    const on = lines.findIndex((l, i) => i > from && /^\s*(listed=|rerun:)/.test(l));
    lines.splice(from, (on < 0 ? lines.length : on) - from, "…");
  }
  return { cmd: shown, out: lines, ok: code === 0 };
}
function project(dir: string, source: string, ffi: string[] = []): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.blood"), `Package {\n    name: "castle"\n    version: "0.1.0"\n    entry: "castle.main"\n${ffi.length ? `    ffi: Ffi { symbols: [${ffi.map((f) => `"${f}"`).join(", ")}] }\n` : ""}}\n`);
  writeFileSync(join(dir, "main.blood"), source);
}
/** Runs them a few at a time. */
async function all<T>(jobs: (() => Promise<T>)[]): Promise<T[]> {
  const out: T[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(2, Math.min(navigator.hardwareConcurrency, 6)) }, async () => { while (next < jobs.length) { const i = next++; out[i] = await jobs[i](); } }));
  return out;
}

/** The whole program a card shows part of. */
function whole(code: string[], how: How): string {
  const top = [...(how.before ?? []), ...(how.main ? [MAIN, ...code.map((l) => `    ${l}`), "}"] : code), ...(how.after ?? [])];
  const text = top.join("\n");
  return `${text.startsWith("namespace ") ? "" : "namespace castle\n\n"}${text}${/^pub fn main\(/m.test(text) ? "" : "\n\npub fn main() {}"}\n`;
}

async function card(name: string, lang: string, code: string[], how: How, bin: string, dir: string, sources: Map<string, string>): Promise<void> {
  const bad = (what: string, r?: Run) => problems.push(`${name}: ${what}${r ? `\n      ${r.out.join("\n      ")}` : ""}`);
  if (how.at) {
    // A screen: each command, then what it's shown saying.
    const source = Array.isArray(how.at) ? how.at.join("\n") + "\n" : sources.get(how.at);
    if (!source) return bad(`there's no program called ${how.at}`);
    const c = source.startsWith("#include");
    if (c) { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, "letter.c"), source); } else project(dir, source);
    let r: Run | undefined, told = true;
    for (const line of [...code, "$"]) {
      if (line.startsWith("$")) {
        if (c && r && !told && r.out.length) bad(`"${r.cmd}" isn't silent, and the screen says it is`, r);
        if (line === "$") break;
        const [what, ...args] = line.slice(2).split(" ");
        r = await sh(what === "blood" ? bin : what, args, dir, line.slice(2));
        told = false;
      } else { told = true; if (!r?.out.some((l) => l.includes(line.trim()))) bad(`"${r?.cmd}" never said "${line}"`, r); }
    }
    return;
  }
  if (how.c) {
    const source = ["#include <stdio.h>", "#include <stdlib.h>", "#include <string.h>", "int main(void) {", ...code, "}", ""].join("\n");
    sources.set(name, source);
    return;
  }
  const source = whole(code, how);
  sources.set(name, source);
  project(dir, source);
  const check = await sh(bin, ["check"], dir, "blood check");
  if (how.refused) {
    const no = refusal(check);
    if (check.ok) return bad(`compiles, and should be refused as ${how.refused[0]}`);
    if (no?.code !== how.refused[0]) bad(`isn't refused as ${how.refused[0]}`, check);
    else if (!source.split("\n")[no.line - 1].includes(how.refused[1])) bad(`is refused at line ${no.line}, and not at "${how.refused[1]}"`, check);
    return;
  }
  if (!check.ok) return bad("is refused", check);
  if (how.prints !== undefined) { const r = await sh(bin, ["run"], dir, "blood run"); if (r.out.join("\n") !== how.prints) bad(`doesn't print ${JSON.stringify(how.prints)}`, r); }
  if (how.test) {
    const r = await sh(bin, ["test"], dir, "blood test");
    if (how.test === "passes" ? !r.ok || !r.out.at(-1)!.includes("passed=1 failed=0") : r.ok || !r.out.some((l) => l.includes((how.test as { fails: string }).fails))) bad(`its test should ${how.test === "passes" ? "pass" : `fail with ${how.test.fails}`}`, r);
  }
}
function refusal(r: Run): Did["refused"] {
  const text = r.out.join("\n"), code = text.match(/ rejected (\w+): /)?.[1], line = Number(text.match(/ at main\.blood:(\d+):\d+/)?.[1]);
  return r.ok ? undefined : code && line ? { code, line } : (problems.push(`a refusal nobody can read:\n${text}`), undefined);
}

const bin = await blood(), work = mkdtempSync(join(tmpdir(), "blood-lessons-"));
// Blood keeps a cache by project, which these fill with hundreds. A folder of our own is thrown away with the rest.
env.XDG_CACHE_HOME = join(work, "cache");
try {
  // 1. The cards.
  const sources = new Map<string, string>(), screens: (() => Promise<void>)[] = [], programs: (() => Promise<void>)[] = [], used = new Set<string>();
  let shown = 0;
  const add = (name: string, lang: string | undefined, code: string[] | undefined) => {
    if (!code || !["Blood", "C", "Shell"].includes(lang!)) return;
    const how = HOW[name];
    used.add(name);
    shown++;
    if (!how) { problems.push(`${name}: blood/cards.ts doesn't say how to run it`); return; }
    (how.at ? screens : programs).push(() => card(name, lang!, code, how, bin, join(work, "cards", name), sources));
  };
  for (const lesson of bank.lessons) {
    for (const c of lesson.cards) add(`${lesson.slug}/${c.id}`, c.lang, c.code);
    lesson.checks.forEach((c, i) => {
      const name = `${lesson.slug}/check-${i + 1}`, { lang, code } = c as { lang?: string; code?: string[] };
      add(name, lang, code);
      // A question about what it prints, or whether it's let in, has to have the answer that's true.
      const how = HOW[name], right = c.options[c.answer];
      if (how?.prints !== undefined && right !== how.prints) problems.push(`${name}: it prints "${how.prints}", and the answer given is "${right}"`);
    });
  }
  for (const name of Object.keys(HOW)) if (!used.has(name)) problems.push(`blood/cards.ts has ${name}, which isn't in blood.json`);
  await all([...programs, ...Object.entries(ALSO).map(([name, a], i) => () => card(name, "Blood", a.code, a, bin, join(work, "also", String(i)), new Map()))]);
  await all(screens);
  // A screen that carries on from another screen's program.
  if (!bank.specNote.includes(`Blood ${pinned.version}`)) problems.push(`blood.json's specNote doesn't say Blood ${pinned.version}`);
  console.log(`the ${shown} cards and checks with code in them, and ${Object.keys(ALSO).length} other things they say`);

  // 2. The Day Shift.
  const made: Results = { blood: pinned.version, jobs: {} }, slugs = Object.keys(JOBS);
  const ran = await all(slugs.flatMap((slug) => versions(JOBS[slug]).map((v, i) => async () => {
    const dir = join(work, "jobs", slug, String(i));
    project(dir, v.source);
    const check = await sh(bin, ["check"], dir, "blood check"), did: Did = { runs: [check] };
    if (!check.ok) did.refused = refusal(check);
    else for (const verb of JOBS[slug].then) did.runs.push(await sh(bin, [verb], dir, `blood ${verb}`));
    return { slug, did };
  })));
  for (const slug of slugs) {
    const did: Did[] = [], which = ran.filter((r) => r.slug === slug).map((r) => {
      const same = did.findIndex((d) => JSON.stringify(d) === JSON.stringify(r.did));
      return same >= 0 ? same : did.push(r.did) - 1;
    });
    made.jobs[slug] = { programs: fingerprint(JOBS[slug]), did, which };
  }
  if (WRITE) writeFileSync(RESULTS, JSON.stringify(made, null, 1) + "\n");
  const kept = results();
  if (kept.blood !== pinned.version) problems.push(`results.json is from Blood ${kept.blood}: write it again with --write`);
  for (const slug of slugs) versions(JOBS[slug]).forEach((_, i) => {
    const now = made.jobs[slug], then = kept.jobs[slug];
    const a = JSON.stringify(now.did[now.which[i]]), b = JSON.stringify(then?.did[then.which[i]]);
    if (a !== b) problems.push(`${slug}, version ${i}: results.json says\n      ${b}\n    and it's really\n      ${a}`);
  });
  console.log(`the Day Shift's ${slugs.length} programs, all ${ran.length} versions of them`);

  // 3. The Blood in the page.
  const names = ["bats", "spare", "kor", "left_behind", "empty"], dir = join(work, "wasm"), at = join(HERE, "hearses.wasm");
  project(dir, await Bun.file(join(HERE, "hearses.blood")).text(), names);
  const canLink = process.env.BLOOD_WASM_LD ?? Bun.which("wasm-ld") ?? [23, 22, 21, 20, 19, 18, 17, 16].map((v) => Bun.which(`wasm-ld-${v}`)).find(Boolean);
  if (!canLink) { if (REQUIRE || WRITE) problems.push("there's no wasm-ld here to build hearses.wasm with"); else console.log("hearses.wasm: not built again, since there's no wasm-ld here"); }
  else {
    env.BLOOD_WASM_LD = canLink;
    const built = await sh(bin, ["build", "castle.main", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--release", "-o", "hearses.wasm"], dir, "blood build");
    if (!built.ok) problems.push(`hearses.blood doesn't build:\n${built.out.join("\n")}`);
    else {
      if (WRITE) await Bun.write(at, Bun.file(join(dir, "hearses.wasm")));
      const load = async (file: string) => { const m = await WebAssembly.compile(await Bun.file(file).arrayBuffer()); return (name: string, ...args: bigint[]) => { const e = new WebAssembly.Instance(m, {}).exports as Record<string, (...a: bigint[]) => bigint | number>; try { return String(BigInt.asUintN(64, BigInt(e[name](...args)))); } catch { return "trap"; } }; };
      const fresh = await load(join(dir, "hearses.wasm")), ours = await load(at), MAX = 2n ** 64n - 1n;
      const sums = [...Array.from({ length: 41 }, (_, i) => BigInt(i)), 535n, 999n, 2n ** 32n - 1n, 2n ** 32n, 2n ** 53n + 1n, 2n ** 63n, MAX - 3n, MAX - 2n, MAX];
      for (const g of sums) for (const name of names) for (const h of ["left_behind", "empty"].includes(name) ? [0n, g / 4n, g / 4n + 1n] : [null]) {
        const args = h === null ? [g] : [g, h];
        if (fresh(name, ...args) !== ours(name, ...args)) problems.push(`hearses.wasm: ${name}(${args}) is ${ours(name, ...args)}, and built again it's ${fresh(name, ...args)}`);
      }
      if (ours("kor", MAX) !== "trap" || ours("kor", MAX - 3n) !== String((MAX - 3n + 3n) / 4n) || ours("spare", MAX) === "trap") problems.push("hearses.wasm: only Kor's sums should overflow, and only from three below the top");
      console.log("hearses.wasm: the same sums as hearses.blood, built again");
    }
  }
} finally { rmSync(work, { recursive: true, force: true }); }
if (problems.length) { console.error(`\n${problems.length} wrong:\n${problems.map((p) => `  ${p}`).join("\n")}`); process.exit(1); }
console.log(`every Blood lesson is true of Blood ${pinned.version}`);
