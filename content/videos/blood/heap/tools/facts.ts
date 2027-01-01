// Everything on screen in What We Do in the Heap, from the real tools: the C in gcc, the Blood in the compiler pinned in
// ../../toolchain.json. `code` is what's shown; `run` is what was typed and what came back. A screen may show part of a
// line that came back, never one that didn't. Run it to see them all:  bun content/videos/blood/heap/tools/facts.ts
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { blood } from "../../verify.ts";

export type Run = { cmd: string; out: string[] };
export type Fact = { title: string; lang: "c" | "blood"; code: string[]; runs: Run[]; top?: boolean; rest?: string[] };

/** What a letter read back after it's freed looks like: one real run's bytes, as a terminal shows them. They're different every time. */
export const GARBAGE = "\ufffd\ufffd8e";
const LETTER = "Dear Helga. I want my axe.";
const C = { before: ["#include <stdio.h>", "#include <stdlib.h>", "#include <string.h>", "int main(void) {"], after: ["}"] };
const MAIN = "pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {";
// `print` and `give` are ours, and this is all they do: print borrows what it's given, and give takes it.
const B = { before: ["namespace castle", "", "fn print(text: str) needs { std.sys.Stdio } fails { std.sys.IoError } {", "    std.sys.Stdio.write_out(text)?", "}", "fn give(move thing: str) {}", "fn send(move thing: str) {}", 'fn admire(thing: str) -> view str { thing }', 'fn paint(mut thing: str) { thing.push(" (green)") }', "", MAIN], after: ["}"] };

const c = (title: string, code: string[]): Fact => ({ title, lang: "c", code, runs: [] });
const b = (title: string, code: string[]): Fact => ({ title, lang: "blood", code, runs: [] });
/** A program of whole functions, with `rest` after it that isn't shown. */
const whole = (title: string, code: string[], rest: string[] = []): Fact => ({ ...b(title, code), top: true, rest });
const READ = '    std.sys.Fs.read_text("sorry.txt") ?? ""', INVITED = "fn visit() -> str needs { std.sys.Fs } {";
// What the Countess does with a network: looks at whose it is.
const COUNTESS = ["fn countess() needs { std.sys.Net } {", "    let _ = std.sys.Net.local_addrs() catch { _ => return }", "}"];
const AXE = `let axe = "Helga's axe"`;
const SPOON = ["linear struct Spoon { id: u64 }"], TAKE = ["fn take() -> Spoon { Spoon { id: 12 } }"], GIVE = ["fn give_back(move spoon: Spoon) { let Spoon { id } = move spoon }"];
const HEARSES = ["fn hearses(guests: u64) -> u64 {", "    guests / 4", "}"], ENOUGH = ["fn hearses(guests: u64) -> u64 {", "    (guests + 3) / 4", "}"];
const SEATS = ['test "a seat each" (', "    seed: u64, mut random: std.Tape,", ") {", "    let guests = random.pick(1000)", "    assert hearses(guests) * 4 >= guests", "}"];
const ASK = ["char *letter = malloc(64);", `strcpy(letter, "${LETTER}");`], HAVE = [`let letter = "${LETTER}"`];

export async function facts(): Promise<Record<string, Fact>> {
  const all = {
    early: c("letter.c", [...ASK, "free(letter);", "puts(letter);"]),
    twice: c("letter.c", [...ASK, "free(letter);", "puts(letter);", "free(letter);"]),
    moved: b("letter.blood", [...HAVE, "give(move letter)", "print(letter)?"]),
    first: b("letter.blood", [...HAVE, "print(letter)?", "give(move letter)"]),
    clone: b("letter.blood", [...HAVE, "give(letter.clone())", "print(letter)?"]),
    axe: b("letter.blood", ['let axe = "on the wall"', ...HAVE, "send(move letter)"]),
    sent: b("letter.blood", [...HAVE, "send(move letter)", 'letter.push(" Love, Kor.")']),
    // Episode 2
    uninvited: whole("visit.blood", ["fn visit() -> str {", READ, "}"]),
    invited: whole("visit.blood", [INVITED, READ, "}"]),
    practise: whole("visit.blood", ['test "say sorry" {', "    provide { std.sys.MemFs } {", '        std.sys.write_text("sorry.txt", "Sorry, Helga.")?', '        assert visit() == "Sorry, Helga."', "    }", "}"], ["", INVITED, READ, "}"]),
    bring: whole("visit.blood", [INVITED, "    countess()", READ, "}"], ["", ...COUNTESS]),
    listed: whole("visit.blood", ["fn visit() -> str needs { std.sys.Fs, std.sys.Net } {", "    countess()", READ, "}"], ["", ...COUNTESS]),
    // Episode 3
    three: whole("axe.blood", ["fn admire(x: str) -> view str { x }", 'fn paint(mut x: str) { x.push(" (green)") }', "fn keep(move x: str) {}"]),
    many: b("axe.blood", [AXE, "let kor = admire(axe)", "let baron = admire(axe)", "print(kor)?", "print(baron)?"]),
    looking: b("axe.blood", [AXE, "let look = admire(axe)", "paint(mut axe)", "print(look)?"]),
    copied: b("axe.blood", [AXE, "let look = admire(axe)", "let copy = axe.clone()", "paint(mut copy)", "print(look)?"]),
    looked: b("axe.blood", [AXE, "let look = admire(axe)", "print(look)?", "paint(mut axe)", "print(axe)?"]),
    // Episode 4
    kept: whole("dinner.blood", [...SPOON, "", "fn dinner() {", "    let spoon = take()", "}"], ["", ...TAKE, ...GIVE]),
    window: whole("dinner.blood", ["fn dinner(hot: bool) {", "    let spoon = take()", "    if !hot { return }", "    give_back(move spoon)", "}"], ["", ...SPOON, ...TAKE, ...GIVE]),
    defer: whole("dinner.blood", ["fn dinner(hot: bool) {", "    let spoon = take()", "    defer give_back(move spoon)", "    if !hot { return }", "}"], ["", ...SPOON, ...TAKE, ...GIVE]),
    // Episode 5
    eight: whole("hearses.blood", [...HEARSES, "", 'test "eight guests" {', "    assert hearses(8) == 2", "}"]),
    anyone: whole("hearses.blood", SEATS, ["", ...HEARSES]),
    enough: whole("hearses.blood", ENOUGH, ["", ...SEATS]),
    warned: whole("warren.blood", ["fn warn(thing: str) -> str {", '    "Mind the ${thing}."', "}"]),
  };
  const bin = await blood(), work = mkdtempSync(join(tmpdir(), "heap-"));
  const env = { ...process.env, BLOOD_TOOLCHAIN: "local", LC_ALL: "C", GCC_COLORS: "" };
  const sh = (cmd: string[], cwd: string) => { const r = Bun.spawnSync(cmd, { cwd, env, stdin: "ignore" }); return { ok: r.exitCode === 0, out: r.stdout.toString(), lines: (r.stdout.toString() + r.stderr.toString()).replace(/\n$/, "").split("\n").filter((l) => l) }; };
  try {
    for (const [name, f] of Object.entries<Fact>(all)) {
      const dir = join(work, name);
      mkdirSync(dir);
      const did = (cmd: string, lines: string[]) => f.runs.push({ cmd, out: lines });
      if (f.lang === "c") {
        writeFileSync(join(dir, "letter.c"), [...C.before, ...f.code, ...C.after].join("\n") + "\n");
        const quiet = sh(["gcc", "letter.c", "-o", "letter"], dir);
        assert(quiet.ok && !quiet.lines.length, `gcc says nothing about ${name} unless it's asked: ${quiet.lines}`);
        did("gcc letter.c -o letter", []);
        const wall = sh(["gcc", "-Wall", "letter.c", "-o", "letter"], dir);
        assert(wall.ok, "a warning isn't a no: it builds");
        did("gcc -Wall letter.c -o letter", wall.lines);
        if (name === "early") {
          // Anyone's guess what it prints, so what's on screen is one real run. It's never the letter, and it changes.
          const seen = Array.from({ length: 12 }, () => sh(["./letter"], dir).out.trim());
          assert(!seen.some((s) => s.includes("Helga")), "the letter's gone");
          assert(new Set(seen).size > 1, "and it's different every time");
          did("./letter", [GARBAGE]);
        } else {
          // As a shell says it to somebody sitting at it. The first line printed is garbage again, so it's left out.
          const r = sh(["bash", "-c", "ulimit -c unlimited; ./letter; true"], dir), died = r.lines.find((l) => l.includes("Aborted")) ?? "";
          assert(r.lines.includes("free(): double free detected in tcache 2"), `no double free: ${r.lines}`);
          assert(/Aborted\s+\(core dumped\)/.test(died) || process.env.CI, `no core dumped: ${r.lines}`);
          did("./letter", ["free(): double free detected in tcache 2", "Aborted (core dumped)"]);
        }
      } else {
        writeFileSync(join(dir, "package.blood"), 'Package {\n    name: "castle"\n    version: "0.1.0"\n    entry: "castle.main"\n}\n');
        writeFileSync(join(dir, "main.blood"), f.top ? ["namespace castle", "", ...f.code, ...f.rest!, "", "pub fn main() {}"].join("\n") + "\n" : [...(name === "axe" ? [...B.before.slice(0, -1), "pub fn main() {"] : B.before), ...f.code.map((l) => `    ${l}`), ...B.after].join("\n") + "\n");
        const check = sh([bin, "check"], dir);
        did("blood check", check.lines);
        if (check.ok) did("blood run", sh([bin, "run"], dir).lines);
        did("blood lint", sh([bin, "lint"], dir).lines);
        if (name === "invited") did("blood show visit --sig", sh([bin, "show", "castle.visit", "--sig"], dir).lines);
        if (["eight", "anyone", "enough"].includes(name)) did("blood test", sh([bin, "test"], dir).lines);
        if (name === "practise") {
          did("blood test", sh([bin, "test"], dir).lines);
          assert(!existsSync(join(dir, "sorry.txt")), "a practice letter on the real disk");
        }
      }
    }
    // "When the owner's finished, Blood clears it up": 200,000 letters of 26 KB each (5 GB) are made in 500 MB of memory,
    // and nobody gives one back. Kept instead, they don't fit, so the limit's real. (A limit, because a child's peak
    // memory counts its parent's too. macOS has no such limit.)
    if (process.platform === "linux") for (const keep of [false, true]) {
      const dir = join(work, keep ? "memory-kept" : "memory-freed");
      mkdirSync(dir);
      writeFileSync(join(dir, "package.blood"), 'Package {\n    name: "castle"\n    version: "0.1.0"\n    entry: "castle.main"\n}\n');
      writeFileSync(join(dir, "main.blood"), [...B.before, "    let total = 0u64", ...(keep ? ["    let all = Vec.new<str>()"] : []), "    for i in 0..200000 {", `        let letter = "${LETTER}".repeat(1000)`, "        total += letter.len()", ...(keep ? ["        all.push(move letter)"] : []), "    }", '    print("${total}")?', ...B.after].join("\n") + "\n");
      const built = sh([bin, "build", "castle.main", "-o", "many"], dir);
      assert(built.ok, built.lines.join("\n"));
      const ran = sh(["bash", "-c", "ulimit -v 500000 && ./many"], dir);
      if (keep) assert(!ran.ok && ran.lines.join().includes("out_of_memory"), `5 GB of letters fitted in 500 MB: ${ran.lines}`);
      else assert(ran.ok && ran.out === "5200000000", `the letters weren't cleared up: ${ran.lines}`);
    }
    // "Door or window": with a give_back that says so, the spoon goes back once whichever way dinner ends.
    const both = join(work, "both-ways");
    mkdirSync(both);
    writeFileSync(join(both, "package.blood"), 'Package {\n    name: "castle"\n    version: "0.1.0"\n    entry: "castle.main"\n}\n');
    writeFileSync(join(both, "main.blood"), ["namespace castle", ...SPOON, ...TAKE, "fn give_back(move spoon: Spoon) needs { std.sys.Stdio } {", "    let Spoon { id } = move spoon", '    std.sys.Stdio.eprintln("back")', "}", "fn dinner(hot: bool) needs { std.sys.Stdio } {", "    let spoon = take()", "    defer give_back(move spoon)", "    if !hot { return }", '    std.sys.Stdio.eprintln("soup")', "}", "pub fn main() needs { std.sys.Stdio } {", "    dinner(true)", "    dinner(false)", "}"].join("\n") + "\n");
    assert.deepEqual(sh([bin, "run"], both).lines, ["soup", "back", "back"], "the spoon goes back by the door and by the window");
  } finally { rmSync(work, { recursive: true, force: true }); }
  const says = (name: keyof typeof all, cmd: string, text: string) => assert(all[name].runs.find((r) => r.cmd.startsWith(cmd))?.out.some((l) => l.includes(text)), `${name}: ${cmd} doesn't say "${text}": ${JSON.stringify(all[name].runs, null, 1)}`);
  says("early", "gcc -Wall", "warning: pointer 'letter' used after 'free'");
  says("moved", "blood check", "rejected use_after_move: use of moved value `letter`");
  says("sent", "blood check", "rejected use_after_move: use of moved value `letter`");
  says("first", "blood run", LETTER);
  says("clone", "blood run", LETTER);
  says("axe", "blood check", "ok: check");
  assert.equal(all.axe.runs.find((r) => r.cmd === "blood lint")!.out.filter((l) => l.includes("lint[")).length, 1, "one thing");
  says("axe", "blood lint", "local binding `axe` is never read");
  says("uninvited", "blood check", "this call needs `std.sys.Fs`");
  says("bring", "blood check", "this call needs `std.sys.Net`");
  assert.equal(all.bring.runs[0].out.filter((l) => l.includes("rejected")).length, 1, "the Countess's net is the only thing wrong");
  for (const name of ["invited", "practise", "listed", "warned"] as const) says(name, "blood check", "ok: check");
  says("practise", "blood test", "passed=1 failed=0");
  says("looking", "blood check", "rejected live_view: cannot mutate or move `axe` while view `look` borrows it");
  for (const name of ["three", "many", "copied", "looked", "defer"] as const) says(name, "blood check", "ok: check");
  assert.equal(all.copied.runs.find((r) => r.cmd === "blood run")!.out.join(), "Helga's axe", "painting a copy leaves the axe alone");
  assert.equal(all.looked.runs.find((r) => r.cmd === "blood run")!.out.join(), "Helga's axeHelga's axe (green)");
  for (const name of ["kept", "window"] as const) says(name, "blood check", "linear value `spoon` must be consumed before scope exit");
  says("window", "blood check", `if !hot { return }`);
  says("eight", "blood test", "passed=1 failed=0");
  says("anyone", "blood test", "passed=0 failed=1");
  says("enough", "blood test", "passed=1 failed=0");
  return all;
}

if (import.meta.main) for (const [name, f] of Object.entries(await facts())) console.log(`\n== ${name}\n${f.code.join("\n")}\n${f.runs.map((r) => `$ ${r.cmd}\n${r.out.join("\n")}`).join("\n")}`);
