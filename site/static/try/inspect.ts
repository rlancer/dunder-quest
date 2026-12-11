// How the JavaScript playground shows a value, in Node's REPL's style
// (util.inspect's defaults, much simplified): strings in single quotes at the
// top, arrays as [ 1, 2, 3 ], objects as { a: 1 }, two levels deep. Only
// the look is Node's: the value itself is whatever the browser's engine made.

const IDENT = /^[A-Za-z_$][\w$]*$/;
const WIDTH = 72;
const DEPTH = 2;
const MAX_ITEMS = 100;

function quote(s: string): string {
  const q = !s.includes("'") ? "'" : !s.includes('"') ? '"' : !s.includes("`") ? "`" : "'";
  const body = s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\t/g, "\\t").replace(/\r/g, "\\r")
    .replace(new RegExp(q, "g"), `\\${q}`);
  return q + body + q;
}

function fnName(f: Function): string {
  const src = Function.prototype.toString.call(f);
  if (/^class\b/.test(src)) return f.name ? `[class ${f.name}]` : "[class (anonymous)]";
  const kind = /^async\b/.test(src) ? "AsyncFunction" : /^(async\s+)?function\s*\*/.test(src) ? "GeneratorFunction" : "Function";
  return f.name ? `[${kind}: ${f.name}]` : `[${kind} (anonymous)]`;
}

/** Items laid out on one line if they fit, else one a line. */
function wrap(open: string, items: string[], close: string, indent: string): string {
  if (!items.length) return `${open}${close}`;
  const one = `${open} ${items.join(", ")} ${close}`;
  if (one.length <= WIDTH && !one.includes("\n")) return one;
  const inner = indent + "  ";
  return `${open}\n${items.map((i) => inner + i.replace(/\n/g, `\n${inner}`)).join(",\n")}\n${indent}${close}`;
}

function key(k: string | symbol): string {
  if (typeof k === "symbol") return `[${k.toString()}]`;
  return IDENT.test(k) ? k : quote(k);
}

function inner(v: unknown, depth: number, seen: Set<object>, indent: string): string {
  switch (typeof v) {
    case "string": return quote(v);
    case "number": return Object.is(v, -0) ? "-0" : String(v);
    case "bigint": return `${v}n`;
    case "boolean": case "undefined": return String(v);
    case "symbol": return v.toString();
    case "function": return fnName(v);
  }
  if (v === null) return "null";
  const o = v as object;
  if (seen.has(o)) return "[Circular]";
  if (o instanceof Error) return o.message ? `${o.name}: ${o.message}` : o.name;
  if (o instanceof RegExp) return o.toString();
  if (o instanceof Date) return isNaN(o.getTime()) ? "Invalid Date" : o.toISOString();
  if (o instanceof Promise) return "Promise { <pending> }";
  if (o instanceof WeakMap) return "WeakMap { <items unknown> }";
  if (o instanceof WeakSet) return "WeakSet { <items unknown> }";
  const boxed = o instanceof String || o instanceof Number || o instanceof Boolean;
  if (boxed) return `[${o.constructor.name}: ${inner(o.valueOf(), depth, seen, indent)}]`;
  const ctor = (Object.getPrototypeOf(o) as { constructor?: { name?: string } } | null)?.constructor?.name;
  if (depth > DEPTH) return Array.isArray(o) ? "[Array]" : `[${ctor && ctor !== "Object" ? ctor : "Object"}]`;
  seen.add(o);
  try {
    const next = (x: unknown) => inner(x, depth + 1, seen, indent + "  ");
    if (Array.isArray(o)) {
      const items: string[] = [];
      let holes = 0;
      const flush = () => { if (holes) items.push(`<${holes} empty item${holes === 1 ? "" : "s"}>`); holes = 0; };
      for (let i = 0; i < Math.min(o.length, MAX_ITEMS); i++) {
        if (!(i in o)) { holes++; continue; }
        flush();
        items.push(next(o[i]));
      }
      flush();
      if (o.length > MAX_ITEMS) items.push(`... ${o.length - MAX_ITEMS} more item${o.length - MAX_ITEMS === 1 ? "" : "s"}`);
      return wrap("[", items, "]", indent);
    }
    if (o instanceof Map) return wrap(`Map(${o.size}) {`, [...o].slice(0, MAX_ITEMS).map(([k, x]) => `${next(k)} => ${next(x)}`), "}", indent);
    if (o instanceof Set) return wrap(`Set(${o.size}) {`, [...o].slice(0, MAX_ITEMS).map(next), "}", indent);
    if (ArrayBuffer.isView(o) && !(o instanceof DataView)) {
      const arr = Array.from(o as unknown as ArrayLike<number | bigint>);
      return wrap(`${ctor}(${arr.length}) [`, arr.slice(0, MAX_ITEMS).map(next), "]", indent);
    }
    const keys = Reflect.ownKeys(o).filter((k) => Object.getOwnPropertyDescriptor(o, k)?.enumerable);
    const items = keys.slice(0, MAX_ITEMS).map((k) => {
      const d = Object.getOwnPropertyDescriptor(o, k)!;
      const shown = d.get || d.set ? (d.get && d.set ? "[Getter/Setter]" : d.get ? "[Getter]" : "[Setter]") : next(d.value);
      return `${key(k)}: ${shown}`;
    });
    const label = ctor === undefined ? "[Object: null prototype] " : ctor === "Object" ? "" : `${ctor} `;
    return wrap(`${label}{`, items, "}", indent);
  } finally {
    seen.delete(o);
  }
}

/** A value as the REPL echoes it. */
export function inspect(v: unknown): string {
  return inner(v, 0, new Set(), "");
}

/** console.log's line: strings as they are, everything else inspected, joined by spaces. */
export function formatLog(args: unknown[]): string {
  return args.map((a) => (typeof a === "string" ? a : inspect(a))).join(" ");
}

/** What an uncaught throw looks like: "Uncaught TypeError: Assignment to constant variable." */
export function uncaught(e: unknown): string {
  if (e instanceof Error) return `Uncaught ${e.name}: ${e.message}`;
  return `Uncaught ${inspect(e)}`;
}
