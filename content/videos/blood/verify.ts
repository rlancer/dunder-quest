// Holds the Blood Shorts to the real Blood compiler, and the real rustc and C compiler. Blood is pre-alpha and breaks between
// releases, so the version is pinned in toolchain.json with its SHA-256, downloaded once to ~/.cache/blood-toolchain,
// and named in each description. Each Short's verify.ts (which render.ts runs first) calls check() with its short.json:
//
//   bun content/videos/blood/verify.ts          every Blood Short, and the series' programs (CI's check (lessons))
//
// A program in short.json's "programs" is what's on screen (`lines`), between `before` and `after`, which aren't. It
// must be refused with `refused.code` and a message containing `refused.message`, or else compile, and then print
// `prints`, or pass its tests with the `tests` line shown (or fail them, with `fails`). And everything a screen says came
// back from a command ("runs", in a shot's "code") has to have come back from it.
//
// To move to a new Blood: change toolchain.json (the release's SHA256SUMS.txt has the sums), run heap/tools/shorts.ts and
// this, and send YouTube the new descriptions. Only make a Short again if something it shows has changed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import pinned from "./toolchain.json";

type Program = { lang: "blood" | "rust" | "c"; lines: string[]; before?: string[]; after?: string[]; refused?: { code: string; message: string }; prints?: string; tests?: string; fails?: string };
const SHORTS = join(import.meta.dir, "../../shorts/blood");

/** The pinned compiler, downloaded and checked against its SHA-256 the first time. */
export async function blood(): Promise<string> {
  const host = ({ "linux-x64": "linux-x86_64", "linux-arm64": "linux-arm64", "darwin-arm64": "macos-arm64" } as Record<string, string>)[`${process.platform}-${process.arch}`];
  if (!host) throw new Error(`Blood has no release for ${process.platform} ${process.arch}`);
  const cache = join(homedir(), ".cache/blood-toolchain"), dir = join(cache, pinned.version);
  if (!existsSync(join(dir, "blood"))) {
    const name = `blood-${pinned.version}-${host}.tar.gz`;
    const res = await fetch(`https://github.com/anomalyco/blood/releases/download/v${pinned.version}/${name}`);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    const file = Buffer.from(await res.arrayBuffer());
    const sum = createHash("sha256").update(file).digest("hex");
    if (sum !== (pinned.sha256 as Record<string, string>)[host]) throw new Error(`${name} has SHA-256 ${sum}, not the one in toolchain.json`);
    mkdirSync(cache, { recursive: true });
    const work = mkdtempSync(join(cache, "new-"));
    writeFileSync(join(work, name), file);
    const tar = Bun.spawnSync(["tar", "-xzf", name], { cwd: work });
    if (tar.exitCode !== 0) throw new Error(tar.stderr.toString());
    rmSync(join(work, name));
    const inside = readdirSync(work);
    renameSync(existsSync(join(work, "blood")) && !(inside.length === 1) ? work : join(work, inside[0]), dir);
    rmSync(work, { recursive: true, force: true });
  }
  return join(dir, "blood");
}

const source = (p: Program) => [...(p.before ?? []), ...p.lines, ...(p.after ?? [])].join("\n") + "\n";

export async function check(short: any): Promise<void> {
  const problems: string[] = [], bin = await blood(), work = mkdtempSync(join(tmpdir(), "blood-"));
  // The pinned compiler, whatever version is installed.
  const env = { ...process.env, BLOOD_TOOLCHAIN: "local" };
  const run = (cmd: string[], cwd: string) => { const r = Bun.spawnSync(cmd, { cwd, env }); return { ok: r.exitCode === 0, out: r.stdout.toString(), all: r.stdout.toString() + r.stderr.toString() }; };
  try {
    const version = run([bin, "--version"], work).out.split(" ")[1];
    if (version !== pinned.version || short.blood !== pinned.version) problems.push(`the compiler is ${version}, the Short says ${short.blood}, and toolchain.json ${pinned.version}`);
    for (const [name, p] of Object.entries<Program>(short.programs)) {
      const dir = join(work, name), say = (what: string) => problems.push(`${name}: ${what}`);
      mkdirSync(dir);
      let build, ran, tested;
      if (p.lang === "c") {
        writeFileSync(join(dir, "main.c"), source(p));
        build = run(["cc", "-std=gnu17", "main.c", "-o", "main"], dir);
        if (process.platform === "linux" && build.all) say(`isn't compiled without a word:\n${build.all}`);
        // What a use after free does is anyone's guess, so what's shown is Linux's (glibc's), which hands the same memory
        // straight back to whoever asks next. Run a few times, because it has to be what always happens there.
        if (process.platform === "linux" && p.prints) for (let i = 0; i < 5; i++) { ran = run([join(dir, "main")], dir); if (ran.out.trim() !== p.prints) break; }
      } else if (p.lang === "rust") {
        writeFileSync(join(dir, "main.rs"), source(p));
        build = run(["rustc", "--edition", "2021", "--color", "never", "-A", "warnings", "main.rs"], dir);
        if (build.ok && p.prints) ran = run([join(dir, "main")], dir);
      } else {
        writeFileSync(join(dir, "package.blood"), `Package {\n    name: "${name}"\n    version: "0.1.0"\n    entry: "${name}.main"\n}\n`);
        writeFileSync(join(dir, "main.blood"), `namespace ${name}\n\n${source(p)}`);
        build = run([bin, "check"], dir);
        if (build.ok && p.prints) ran = run([bin, "run"], dir);
        if (build.ok && (p.tests || p.fails)) {
          const before = readdirSync(dir).filter((f) => !f.startsWith(".")).sort().join();
          const t = tested = run([bin, "test"], dir), want = (p.tests ?? p.fails)!;
          if (t.ok !== !p.fails || !t.all.includes(want)) say(`blood test doesn't say "${want}":\n${t.all}`);
          // MemFs is in memory: the test leaves nothing on the disk.
          if (readdirSync(dir).filter((f) => !f.startsWith(".")).sort().join() !== before) say("the test left a file on the disk");
        }
      }
      if (p.refused) {
        const mark = p.lang === "rust" ? `error[${p.refused.code}]: ` : ` rejected ${p.refused.code}: `;
        const line = build.all.split("\n").find((l) => l.includes(mark));
        if (build.ok) say(`compiles, but the Short says ${p.refused.code}`);
        else if (!line?.includes(p.refused.message)) say(`isn't refused with ${p.refused.code}, "${p.refused.message}":\n${build.all}`);
      } else if (!build.ok) say(`is refused:\n${build.all}`);
      if (p.prints && (ran || p.lang !== "c") && ran?.out.trim() !== p.prints) say(`prints ${JSON.stringify(ran?.out)}, not ${JSON.stringify(p.prints)}`);
      for (const r of (short.beats ?? []).flatMap((b: any) => b.do ?? []).filter((a: any) => a.code?.program === name).flatMap((a: any) => a.code.runs ?? [])) {
        const did = r.cmd === "blood check" || r.cmd.startsWith("rustc ") ? build : r.cmd === "blood test" ? tested : r.cmd === "blood run" || r.cmd.startsWith("./") ? ran : undefined;
        if (!did && p.lang === "c" && process.platform !== "linux") continue;
        for (const l of r.out) if (!did?.all.includes(l.text)) say(`"${r.cmd}" never said "${l.text}"`);
      }
      console.log(`  ${name}: ${p.refused ? `refused, ${p.refused.code}` : p.fails ?? p.tests ?? (p.prints ? `prints ${JSON.stringify(p.prints)}` : "compiles")}`);
    }
    // Every line of code on the site and in the description is a line that was run here.
    const known = new Set(Object.values<Program>(short.programs).flatMap((p) => [...(p.before ?? []), ...p.lines, ...(p.after ?? [])].map((l) => l.trim())));
    for (const block of short.lesson) for (const line of block.code) if (!known.has(line.trim())) problems.push(`the lesson has a line no program has: ${line}`);
    const typed = (l: string) => l.replace(/->/g, "→").replace(/</g, "‹").replace(/>/g, "›");
    for (const block of short.lesson) for (const line of block.code) if (!short.youtube.description.includes(typed(line.trim()))) problems.push(`the description is missing: ${typed(line)}`);
    if (!short.youtube.description.includes(`Blood ${pinned.version}`)) problems.push(`the description doesn't say it's Blood ${pinned.version}`);
    if (!short.youtube.description.includes("pre-alpha")) problems.push("the description doesn't say Blood is pre-alpha");
  } finally { rmSync(work, { recursive: true, force: true }); }
  if (problems.length) { console.error("VERIFY failed:\n" + problems.map((p) => `  ${p}`).join("\n")); process.exit(1); }
}

if (import.meta.main) {
  for (const name of readdirSync(SHORTS).sort()) {
    console.log(name);
    await check(JSON.parse(readFileSync(join(SHORTS, name, "short.json"), "utf8")));
  }
  // And what the long-form series shows: every program of it, built and run the same way.
  const { facts } = await import("./heap/tools/facts.ts");
  console.log(`What We Do in the Heap\n  ${Object.keys(await facts()).join(", ")}: as shown`);
  console.log(`every Blood Short and episode is true of Blood ${pinned.version}`);
}
