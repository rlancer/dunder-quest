// The versions of a job's program (jobs.ts). Plain sums with nothing of Bun's, because the page works them out too
// (site/static/shift.ts) and has to number them the same way.

export type Changes = {
  /** The program's lines. A [[name]] in one is a slot. */
  code: string[];
  /** What can go in each slot. The first is how the bats left it. A piece with a newline in it is two lines. */
  slots?: Record<string, string[]>;
  /** The first and last of the lines that can go in any order, counting from 0. */
  moves?: [first: number, last: number];
};
export type Version = { /** Which piece is in each slot. */ at: Record<string, number>; /** The movable lines' order, as they were handed in. */ order: number[]; lines: string[]; source: string };

export const SLOT = /\[\[(\w+)\]\]/g;

/** Every order of 0 to n - 1, in dictionary order, so the one they're handed in with comes first. */
export function orders(n: number): number[][] {
  if (n <= 0) return [[]];
  const rest = orders(n - 1);
  return Array.from({ length: n }, (_, first) => rest.map((r) => [first, ...r.map((x) => (x >= first ? x + 1 : x))])).flat();
}

/** Every version, the order first, then each slot in turn. Version 0 is the one on your desk. */
export function versions({ code, slots = {}, moves }: Changes): Version[] {
  const [from, to] = moves ?? [0, -1];
  let picks: Record<string, number>[] = [{}];
  for (const [name, pieces] of Object.entries(slots)) picks = picks.flatMap((p) => pieces.map((_, i) => ({ ...p, [name]: i })));
  return orders(to - from + 1).flatMap((order) => picks.map((at) => {
    const source = code.map((line, i) => (i >= from && i <= to ? code[from + order[i - from]] : line).replace(SLOT, (_, name) => slots[name][at[name]])).join("\n") + "\n";
    return { at, order, lines: source.trimEnd().split("\n"), source };
  }));
}
