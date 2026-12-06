// Gives every node in every game's scenes a stored id, so a game exports to
// the same bytes every time.
//
//   bun scripts/scene_ids.ts           writes the ids that are missing
//   bun scripts/scene_ids.ts --check   fails if any are missing (CI runs this)
//
// Godot 4.7 keeps a unique id for every node of a scene. The editor writes
// it into the .tscn (unique_id=...), but a scene written by hand has none,
// and Godot then makes one up at random on every export. Four random bytes
// a scene are enough to change the game's .pck, so every deploy sent every
// game to Cloudflare again and every player downloaded it again, for
// nothing. An id only has to be unique within its scene; these come from
// the scene's path and the node's, so they're the same on every machine.

import { Glob } from "bun";
import { dirname, join } from "node:path";

const ROOT = join(dirname(Bun.fileURLToPath(import.meta.url)), "..");
const NODE = /^\[node [^\n]*\]$/gm;

/** The scene's text with an id on every node that had none, and how many it added. */
export function withIds(text: string, res: string): { text: string; added: number } {
  const used = new Set<number>();
  for (const header of text.match(NODE) ?? []) {
    const id = /\bunique_id=(\d+)/.exec(header);
    if (id) used.add(Number(id[1]));
  }
  let added = 0;
  const out = text.replace(NODE, (header) => {
    if (/\bunique_id=/.test(header)) return header;
    const name = /name="([^"]*)"/.exec(header)?.[1] ?? "";
    const parent = /parent="([^"]*)"/.exec(header)?.[1];
    // The node's path in the scene: "." for the root, as the scene writes it.
    const where = parent === undefined ? "." : parent === "." ? name : `${parent}/${name}`;
    let id = Bun.hash.crc32(`${res}::${where}`) & 0x7fffffff;
    while (id === 0 || used.has(id)) id = (id + 1) & 0x7fffffff;
    used.add(id);
    added++;
    // After the name, type and parent, before instance and groups: where the editor puts it.
    const cut = / (instance|groups)=/.exec(header);
    const at = cut ? cut.index : header.length - 1;
    return `${header.slice(0, at)} unique_id=${id}${header.slice(at)}`;
  });
  return { text: out, added };
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const missing: string[] = [];
  let scenes = 0;
  for (const path of [...new Glob("games/*/**/*.tscn").scanSync({ cwd: ROOT })].sort()) {
    scenes++;
    const file = join(ROOT, path);
    const res = `res://${path.split("/").slice(2).join("/")}`;
    const made = withIds(await Bun.file(file).text(), res);
    if (made.added === 0) continue;
    missing.push(`${path} (${made.added})`);
    if (!check) await Bun.write(file, made.text);
  }
  if (missing.length === 0) {
    console.log(`SCENES result=ok scenes=${scenes}`);
  } else if (check) {
    console.error(`SCENES result=FAIL nodes without a unique_id in: ${missing.join(", ")}`);
    console.error("Run `bun scripts/scene_ids.ts` and commit what it changes (the top of that file says why).");
    process.exit(1);
  } else {
    console.log(`SCENES wrote ids into ${missing.length} of ${scenes} scenes: ${missing.join(", ")}`);
  }
}
