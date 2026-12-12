// Holds this Short to the real rustc (edition 2021) and a real #[global_allocator]
// heap allocation counter. Run from the repo root (render.ts runs it first):
//
//   bun content/shorts/rust/curb-rewrite-clone-confession/verify.ts
//
// Checks:
//   * Barry's `.clone()` program and Sharon's `&str` borrow program both compile
//     cleanly with zero warnings and print the exact same stdout.
//   * Dropping `.clone()` while keeping `item: String` fails with exact `error[E0382]`.
//   * A real Rust `#[global_allocator]` counting harness confirms:
//       - `.clone()` version performs 4 heap allocations (1 original + 3 extra copies),
//         and every cloned String lives at a different pointer from `dish.as_ptr()`.
//       - `&str` borrow version performs 1 heap allocation (0 extra copies), and
//         every borrow reads the exact same pointer `dish.as_ptr()`.
//   * Writes real verified counts + rustc version to out/real.js for page.html.
//   * Checks YouTube title/description limits, zero < or >, code presence, and CTA.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = import.meta.dir;
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "curb-rewrite-clone-confession-"));
const problems: string[] = [];
const fail = (what: string) => problems.push(what);

function compile(file: string, src: string, outBin: string) {
  const path = join(work, file);
  writeFileSync(path, src);
  const r = Bun.spawnSync(["rustc", "--edition", "2021", "--color", "never", "-o", outBin, path], { cwd: work });
  return { ok: r.exitCode === 0, stderr: r.stderr.toString() };
}

function runBin(bin: string) {
  const r = Bun.spawnSync([bin], { cwd: work });
  return { ok: r.exitCode === 0, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
}

try {
  const rustVer = Bun.spawnSync(["rustc", "--version"]).stdout.toString().trim();
  if (!rustVer) throw new Error("rustc isn't on the PATH");
  console.log(`verify: ${rustVer}`);

  const progs = short.rust.programs;
  const wantOut = short.rust.stdout.join("\n") + "\n";

  // 1. Verify Barry's .clone() program and Sharon's &str borrow program compile clean & print exact stdout.
  for (const name of ["clones", "borrow"] as const) {
    const src = progs[name].lines.join("\n") + "\n";
    const bin = join(work, name);
    const built = compile(`${name}.rs`, src, bin);
    if (!built.ok) { fail(`${name}: rustc failed:\n${built.stderr}`); continue; }
    if (built.stderr.trim()) fail(`${name}: rustc warned:\n${built.stderr}`);
    const ran = runBin(bin);
    if (!ran.ok) fail(`${name}: panicked:\n${ran.stderr}`);
    else if (ran.stdout !== wantOut) fail(`${name}: printed ${JSON.stringify(ran.stdout)}, expected ${JSON.stringify(wantOut)}`);
    else console.log(`  ${name}: compiles clean (0 warnings), prints exact 3 lines`);
  }

  // 2. Verify the moved-value version (without .clone() and still taking String) hits E0382.
  const movedSrc = progs.moved.lines.join("\n") + "\n";
  const movedBuilt = compile("moved.rs", movedSrc, join(work, "moved"));
  if (movedBuilt.ok) {
    fail("moved: compiled, but expected E0382");
  } else {
    const firstLine = movedBuilt.stderr.split("\n")[0];
    if (firstLine !== progs.moved.header) {
      fail(`moved: expected header ${JSON.stringify(progs.moved.header)}, got ${JSON.stringify(firstLine)}`);
    } else {
      console.log(`  moved: fails with exact ${progs.moved.code}: ${firstLine}`);
    }
  }

  // 3. Verify real GlobalAlloc heap allocation counts & pointer identity!
  const harnessSrc = `use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering};

struct CountingAlloc;
static ALLOCS: AtomicUsize = AtomicUsize::new(0);
static ACTIVE: AtomicUsize = AtomicUsize::new(0);

unsafe impl GlobalAlloc for CountingAlloc {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        if ACTIVE.load(Ordering::SeqCst) == 1 {
            ALLOCS.fetch_add(1, Ordering::SeqCst);
        }
        System.alloc(layout)
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        System.dealloc(ptr, layout)
    }
}

#[global_allocator]
static A: CountingAlloc = CountingAlloc;

fn serve_clone(item: String) -> usize { item.as_ptr() as usize }
fn serve_borrow(item: &str) -> usize { item.as_ptr() as usize }

fn main() {
    // Warm up stdout before toggling allocator counter
    println!("ready");

    ALLOCS.store(0, Ordering::SeqCst);
    ACTIVE.store(1, Ordering::SeqCst);
    let dish = String::from("salmon");
    let p0 = dish.as_ptr() as usize;
    let p1 = serve_clone(dish.clone());
    let p2 = serve_clone(dish.clone());
    let c3 = dish.clone();
    let p3 = c3.as_ptr() as usize;
    ACTIVE.store(0, Ordering::SeqCst);
    let clone_allocs = ALLOCS.load(Ordering::SeqCst);
    let clone_copied = p1 != p0 && p2 != p0 && p3 != p0;

    ALLOCS.store(0, Ordering::SeqCst);
    ACTIVE.store(1, Ordering::SeqCst);
    let dish2 = String::from("salmon");
    let b0 = dish2.as_ptr() as usize;
    let b1 = serve_borrow(&dish2);
    let b2 = serve_borrow(&dish2);
    let b3 = dish2.as_ptr() as usize;
    ACTIVE.store(0, Ordering::SeqCst);
    let borrow_allocs = ALLOCS.load(Ordering::SeqCst);
    let borrow_same = b1 == b0 && b2 == b0 && b3 == b0;

    println!("{} {} {} {}", clone_allocs, clone_copied, borrow_allocs, borrow_same);
}
`;
  const hBin = join(work, "harness");
  const hBuilt = compile("harness.rs", harnessSrc, hBin);
  if (!hBuilt.ok) {
    fail(`GlobalAlloc harness failed to compile:\n${hBuilt.stderr}`);
  } else {
    const hRun = runBin(hBin);
    if (!hRun.ok) {
      fail(`GlobalAlloc harness failed:\n${hRun.stderr}`);
    } else {
      const line = hRun.stdout.trim().split("\n").at(-1) ?? "";
      const [cAllocsStr, cCopiedStr, bAllocsStr, bSameStr] = line.split(" ");
      const cloneAllocs = Number(cAllocsStr);
      const borrowAllocs = Number(bAllocsStr);
      const cloneCopied = cCopiedStr === "true";
      const borrowSame = bSameStr === "true";

      if (cloneAllocs !== progs.clones.allocs) {
        fail(`clone allocs: rustc GlobalAlloc measured ${cloneAllocs}, short.json claims ${progs.clones.allocs}`);
      }
      if (!cloneCopied) fail("clone harness expected cloned strings to allocate separate pointers from dish");
      if (borrowAllocs !== progs.borrow.allocs) {
        fail(`borrow allocs: rustc GlobalAlloc measured ${borrowAllocs}, short.json claims ${progs.borrow.allocs}`);
      }
      if (!borrowSame) fail("borrow harness expected &str borrows to read the exact same pointer as dish");

      console.log(`  GlobalAlloc: clones=${cloneAllocs} allocs (${cloneAllocs - 1} extra copies), borrow=${borrowAllocs} alloc (0 extra copies, same ptr=${borrowSame})`);

      const outDir = join(HERE, "out");
      mkdirSync(outDir, { recursive: true });
      const real = {
        rustcVersion: rustVer.split(" ").slice(0, 2).join(" "),
        cloneAllocs,
        cloneExtraCopies: cloneAllocs - 1,
        borrowAllocs,
        borrowExtraCopies: borrowAllocs - 1,
        borrowSamePtr: borrowSame,
        e0382Header: progs.moved.header,
      };
      writeFileSync(
        join(outDir, "real.js"),
        `// Written by verify.ts: real rustc GlobalAlloc counts and E0382 diagnostic.\nwindow.REAL = ${JSON.stringify(real, null, 2)};\n`
      );
    }
  }

  // 4. Verify YouTube metadata & CTA.
  const yt = short.youtube;
  if (yt.title.length > 70) fail(`youtube.title is ${yt.title.length} chars (max 70)`);
  if (/[<>]/.test(yt.title + yt.description)) fail("youtube title or description contains < or >");
  for (const line of progs.clones.lines) {
    if (!yt.description.includes(line)) fail(`description missing clone line: ${line}`);
  }
  for (const line of progs.borrow.lines) {
    if (!yt.description.includes(line)) fail(`description missing borrow line: ${line}`);
  }
  if (!yt.description.includes("https://dunderquest.com/")) fail("description missing dunderquest.com link");

  const last = (short.beats.at(-1).text as string).toLowerCase();
  if (!last.includes("like") || !last.includes("subscribe")) {
    fail(`end card doesn't ask to like & subscribe: "${short.beats.at(-1).text}"`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error("VERIFY failed:\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("VERIFY result=ok: rustc compilation, E0382, and GlobalAlloc heap counts all verified");
