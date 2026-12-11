// How the Python playground types an input into Python's own console
// (code.InteractiveConsole, the machinery behind the >>> prompt): line by
// line, and then, if the console still waits for more (a def or a for), the
// empty line that ends the block, as you'd press Enter at "...". The page's
// worker (static/worker/python.ts) and content/try/verify.ts both use it.

/** Types every line of the input, and an empty line if a block is left open. Returns whether the console still waits. */
export function feed(input: string, push: (line: string) => boolean): boolean {
  let more = false;
  for (const line of input.replace(/\n+$/, "").split("\n")) more = push(line);
  if (more && input.includes("\n")) more = push("");
  return more;
}

/** The Python that makes the console, in a namespace of its own: the names typed live in __main__, as at the real prompt. */
export const CONSOLE = `import code
console = code.InteractiveConsole({"__name__": "__main__", "__doc__": None})`;

/** The exception each traceback ended with, in order, from what the console wrote to stderr. */
export const raised = (stderr: string): string[] =>
  [...stderr.matchAll(/^Traceback \(most recent call last\):[\s\S]*?^([A-Za-z_][\w.]*)(?::|$)/gm)].map((m) => m[1]);
