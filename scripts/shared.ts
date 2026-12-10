// Files every game keeps its own copy of, kept the same from one source.
//
//   bun scripts/shared.ts           copy each shared file into every game that has one
//   bun scripts/shared.ts --check   fail if any game's copy differs (CI)
//
// Each game is its own Godot project, and Godot can't load a script from
// outside the project's folder, so a game needs its own ui/fit.gd; and the
// game's tools are run from inside its folder. So the copies stay where they
// are, and shared/ holds the one to edit. A game has a copy if it has the file:
// to give a new game one, copy the file in once, and this keeps it the same.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");

/** Each shared file, and where it goes in a game's folder. */
export const SHARED = [
  { source: "shared/godot/ui/fit.gd", copy: "ui/fit.gd" },
  { source: "shared/tools/common.py", copy: "tools/common.py" },
];

/** The copies that differ from their source, as [the copy, its source]. */
export function stale(): [string, string][] {
  const games = readdirSync(join(ROOT, "games")).filter((name) => existsSync(join(ROOT, "games", name, "project.godot"))).sort();
  const out: [string, string][] = [];
  for (const { source, copy } of SHARED) {
    const want = readFileSync(join(ROOT, source));
    for (const game of games) {
      const path = `games/${game}/${copy}`;
      if (existsSync(join(ROOT, path)) && !readFileSync(join(ROOT, path)).equals(want)) out.push([path, source]);
    }
  }
  return out;
}

if (import.meta.main) {
  const found = stale();
  if (process.argv.includes("--check")) {
    if (found.length) {
      console.error(`${found.length} game file(s) differ from the shared copy: edit the file in shared/ and run bun scripts/shared.ts\n${found.map(([copy, source]) => `  ${copy} (from ${source})`).join("\n")}`);
      process.exit(1);
    }
    console.log("every game's copy of a shared file is the same as shared/'s");
  } else {
    for (const [copy, source] of found) {
      writeFileSync(join(ROOT, copy), readFileSync(join(ROOT, source)));
      console.log(`${copy} <- ${source}`);
    }
    if (!found.length) console.log("every copy was already the same");
  }
}
