// The JavaScript and regex playgrounds' engine (static/try.ts starts it):
// the browser's own JavaScript, in a worker, so an endless loop can be
// stopped without freezing the page, and nothing typed can reach the page.
//
//   { id, eval: "0.1 + 0.2" }      runs a REPL line: the reply is its value, as Node's REPL shows it
//   { id, regex: { pattern, flags, text, replace? } }  every match and its groups, and what replace makes
//
// console.log and errors thrown later (in a setTimeout) come as { log, level }.

import { formatLog, inspect, uncaught } from "../try/inspect.ts";
import { DECLARES } from "../try/repl.ts";

declare function importScripts(...urls: string[]): void;
const post = (message: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(message);

for (const level of ["log", "info", "warn", "error", "debug"] as const) {
  console[level] = (...args: unknown[]) => post({ log: formatLog(args), level });
}
self.addEventListener("error", (e) => {
  post({ log: uncaught(e.error ?? e.message), level: "error" });
  e.preventDefault();
});
self.addEventListener("unhandledrejection", (e) => {
  post({ log: uncaught(e.reason), level: "error" });
  e.preventDefault();
});

// eval, called indirectly, runs in the worker's global scope, as a REPL line should.
const globalEval = eval;

function line(code: string): unknown {
  if (DECLARES.test(code)) {
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    try { importScripts(url); } finally { URL.revokeObjectURL(url); }
    return undefined;
  }
  // As Node's REPL does, a line that starts with { is tried as an object first.
  if (/^\s*\{/.test(code) && !/;\s*$/.test(code)) {
    try { return globalEval(`(${code}\n)`); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  return globalEval(code);
}

type Match = { index: number; length: number; groups: (string | null)[]; named: Record<string, string | null> | null };
const MAX_MATCHES = 1000;

function regex(r: { pattern: string; flags: string; text: string; replace?: string }) {
  let re: RegExp;
  try { re = new RegExp(r.pattern, r.flags); } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
  const matches: Match[] = [];
  const keep = (m: RegExpExecArray) => matches.push({
    index: m.index, length: m[0].length, groups: m.slice(1).map((g) => g ?? null),
    named: m.groups ? Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v ?? null])) : null,
  });
  let more = false;
  if (re.global) {
    for (const m of r.text.matchAll(re)) {
      if (matches.length >= MAX_MATCHES) { more = true; break; }
      keep(m);
    }
  } else {
    const m = re.exec(r.text);
    if (m) keep(m);
  }
  const replaced = r.replace === undefined ? undefined : r.text.replace(new RegExp(r.pattern, r.flags), r.replace);
  return { matches, more, replaced, source: re.toString() };
}

self.onmessage = (e: MessageEvent) => {
  const { id } = e.data;
  if (e.data.regex) { post({ id, ...regex(e.data.regex) }); return; }
  try {
    post({ id, value: inspect(line(e.data.eval)) });
  } catch (err) {
    post({ id, error: uncaught(err) });
  }
};
