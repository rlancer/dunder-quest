// The Python playground's engine (static/try.ts starts it, as a module
// worker): CPython compiled to WebAssembly (Pyodide, `pyodide` in
// site/package.json), its files served from static/vendor/pyodide/ by
// site/build.ts, so nothing is fetched from anywhere else. In a worker, so a
// loop that never ends can be stopped without freezing the page.
//
//   { id, start: true }          loads Python; the reply has its version
//   { id, push: "def f(x):" }    one line typed at the prompt; the reply says if it waits for more
//   { id, input: "for ...\n..." } a whole input, as static/try/python.ts feeds it
//
// What Python prints comes as { log, level } ("out" or "err"), in order, before the reply.

import { CONSOLE, feed } from "../try/python.ts";

const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
const base = new URL("../vendor/pyodide/", import.meta.url).href;

type Py = {
  version: string;
  runPython(code: string, options?: { globals?: unknown }): unknown;
  globals: { get(name: string): (...args: unknown[]) => PyDict };
};
type PyDict = { get(name: string): { push(line: string): boolean } };

let push: ((line: string) => boolean) | null = null;
let ready: Promise<string> | null = null;

function start(): Promise<string> {
  return (ready ??= (async () => {
    const { loadPyodide } = await import(`${base}pyodide.mjs`) as { loadPyodide(options: object): Promise<Py> };
    const py = await loadPyodide({
      indexURL: base,
      stdout: (text: string) => post({ log: text, level: "out" }),
      stderr: (text: string) => post({ log: text, level: "err" }),
      stdin: () => null, // input() reads the end of the input, so it raises EOFError
    });
    const ns = py.globals.get("dict")();
    py.runPython(CONSOLE, { globals: ns });
    const console = ns.get("console");
    push = (line) => Boolean(console.push(line));
    const v = py.runPython("import sys; sys.version.split()[0]") as string;
    return `Python ${v} (Pyodide ${py.version})`;
  })());
}

self.onmessage = async (e: MessageEvent) => {
  const { id } = e.data;
  try {
    const version = await start();
    if (e.data.start) post({ id, version });
    else if (e.data.push !== undefined) post({ id, more: push!(e.data.push) });
    else post({ id, more: feed(e.data.input, push!) });
  } catch (err) {
    ready = null;
    post({ id, error: `Python couldn't start: ${err instanceof Error ? err.message : String(err)}` });
  }
};
