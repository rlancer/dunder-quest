// The playgrounds on the topic pages (/learn/<topic>/, drawn by
// site/pages/try.ts from content/try/<topic>.json). Without the script the
// section shows its first example's code; this builds the playground:
//
//   python      a REPL: CPython compiled to WebAssembly (Pyodide), Python's own console, in a module worker (static/worker/python.ts)
//   javascript  a REPL: each line runs in the browser's own JavaScript, in a worker (static/worker/js.ts)
//   regex       pattern, flags and text; the matches light up as you type (the same worker)
//   css         the CSS and the HTML, laid out by the browser in a sandboxed frame as you type
//   sqlite      SQLite compiled to WebAssembly, in a module worker (static/worker/sqlite.ts)
//   rust        compiled and run on the Rust Playground (play.rust-lang.org) when Run is pressed
//
// Every answer is the engine's own, worked out there and then. A worker that
// takes too long is stopped and started again, so an endless loop can't
// freeze the page. Nothing is kept, and nothing is sent anywhere but the Rust
// Playground, and only when Run is pressed there.

import { isComplete } from "./try/repl.ts";
import { type Ran } from "./try/sql.ts";

type Example = {
  title: string; code?: string | string[]; pattern?: string; flags?: string; text?: string; replace?: string; html?: string;
  short?: { url: string; title: string };
};
type Data = { examples: Example[]; setup?: string; edition?: string };

const RUST_PLAYGROUND = "https://play.rust-lang.org";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { class: cls, ...rest } = props;
  if (cls) node.className = cls;
  Object.assign(node, rest);
  node.append(...kids);
  return node;
}

/** A code box: a textarea that grows with its lines, without spellcheck or autocorrect. */
function editor(label: string, value: string, rows = 6): HTMLTextAreaElement {
  const box = el("textarea", { class: "try-code", spellcheck: false, value });
  box.setAttribute("aria-label", label);
  box.setAttribute("autocapitalize", "off");
  box.setAttribute("autocomplete", "off");
  box.setAttribute("autocorrect", "off");
  const fit = () => { box.rows = Math.max(rows, Math.min(30, box.value.split("\n").length + 1)); };
  box.addEventListener("input", fit);
  fit();
  (box as HTMLTextAreaElement & { fit: () => void }).fit = fit;
  return box;
}
const setCode = (box: HTMLTextAreaElement, value: string) => { box.value = value; (box as HTMLTextAreaElement & { fit?: () => void }).fit?.(); };

/** Ctrl+Enter (Cmd+Enter on a Mac) in a box runs it. */
const onRunKey = (box: HTMLElement, go: () => void) => box.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); }
});

/**
 * A worker that answers one message at a time, and is stopped and made again
 * if an answer takes longer than `limit` ms (what it knew is gone then).
 */
class Engine {
  private worker: Worker | null = null;
  private next = 0;
  private waiting = new Map<number, { resolve: (v: any) => void; timer: number }>();
  constructor(private make: () => Worker, private limit: number, private onLog?: (text: string, level: string) => void) {}

  private start(): Worker {
    if (this.worker) return this.worker;
    const w = this.make();
    w.onmessage = (e) => {
      const { id, log, level } = e.data;
      if (log !== undefined) { this.onLog?.(log, level); return; }
      const wait = this.waiting.get(id);
      if (!wait) return;
      clearTimeout(wait.timer);
      this.waiting.delete(id);
      wait.resolve(e.data);
    };
    w.onerror = (e) => { e.preventDefault(); this.fail(`The engine stopped: ${e.message || "it couldn't start"}.`); };
    return (this.worker = w);
  }

  private fail(why: string): void {
    this.stop();
    for (const [, wait] of this.waiting) { clearTimeout(wait.timer); wait.resolve({ stopped: why }); }
    this.waiting.clear();
  }

  ask(message: object, limit = this.limit): Promise<any> {
    const w = this.start();
    const id = ++this.next;
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        this.waiting.delete(id);
        this.stop();
        resolve({ stopped: `Stopped after ${limit / 1000} second${limit === 1000 ? "" : "s"} without an answer.` });
      }, limit);
      this.waiting.set(id, { resolve, timer });
      w.postMessage({ ...message, id });
    });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}

// The JavaScript REPL ----------------------------------------------------

function javascript(root: HTMLElement, data: Data, statics: string, pick: (i: number) => void): { load(i: number): void } {
  const log = el("div", { class: "try-log" });
  log.setAttribute("role", "log");
  log.setAttribute("aria-label", "What the console printed");
  const input = editor("JavaScript to run: Enter runs it, Shift+Enter starts a new line", "", 1);
  input.placeholder = "Type some JavaScript and press Enter";
  input.classList.add("try-line");
  const prompt = el("span", { class: "try-prompt" }, ">");
  prompt.setAttribute("aria-hidden", "true");
  const runBtn = el("button", { type: "button", class: "btn btn-small" }, "Run");
  const clearBtn = el("button", { type: "button", class: "btn btn-small btn-ghost" }, "Start again");
  const repl = el("div", { class: "try-repl" }, log, el("div", { class: "try-input" }, prompt, input));
  root.append(repl, el("div", { class: "try-bar" }, runBtn, clearBtn,
    el("span", { class: "try-note" }, "Your browser's own JavaScript, in a sandbox of its own. Nothing is sent anywhere.")));

  const write = (text: string, cls: string) => {
    log.append(el("pre", { class: `try-out ${cls}` }, text));
    log.scrollTop = log.scrollHeight;
  };
  const engine = new Engine(() => new Worker(`${statics}worker/js.js`), 3000, (text, level) => write(text, level === "error" ? "try-err" : "try-print"));
  const history: string[] = [];
  let back = 0;
  let busy = Promise.resolve();

  const run = (code: string) => {
    busy = busy.then(async () => {
      write(code.split("\n").map((l, i) => `${i ? "..." : ">"} ${l}`).join("\n"), "try-in");
      const r = await engine.ask({ eval: code });
      if (r.stopped) write(`${r.stopped} An endless loop? The console has started again, so the names you made are gone.`, "try-err");
      else if (r.error) write(r.error, "try-err");
      else write(r.value, "try-val");
    });
    return busy;
  };
  const submit = (force = false) => {
    const code = input.value;
    if (!code.trim()) return;
    if (!force && !isComplete(code) && !code.endsWith("\n")) { setCode(input, code + "\n"); return; }
    history.push(code.replace(/\n+$/, ""));
    back = 0;
    setCode(input, "");
    input.rows = 1;
    run(code.replace(/\n+$/, ""));
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      // Enter on an empty last line runs it whatever the brackets say.
      submit(e.ctrlKey || e.metaKey || input.value.endsWith("\n"));
    } else if (e.key === "ArrowUp" && !input.value.slice(0, input.selectionStart).includes("\n") && history.length) {
      e.preventDefault();
      back = Math.min(back + 1, history.length);
      setCode(input, history[history.length - back]);
    } else if (e.key === "ArrowDown" && back > 0 && !input.value.slice(input.selectionEnd).includes("\n")) {
      e.preventDefault();
      back--;
      setCode(input, back ? history[history.length - back] : "");
    }
  });
  runBtn.addEventListener("click", () => { submit(true); input.focus(); });
  const fresh = () => { engine.stop(); log.replaceChildren(); busy = Promise.resolve(); };
  clearBtn.addEventListener("click", () => { fresh(); pick(-1); input.focus(); });
  return {
    load(i) {
      fresh();
      for (const line of data.examples[i].code as string[]) run(line);
    },
  };
}

// The Python REPL ---------------------------------------------------------

/** Python's console, in a worker: each line goes to code.InteractiveConsole, and "..." means it waits for more. */
function python(root: HTMLElement, data: Data, statics: string, pick: (i: number) => void): { load(i: number): void } {
  const log = el("div", { class: "try-log" });
  log.setAttribute("role", "log");
  log.setAttribute("aria-label", "What Python printed");
  const input = editor("Python to run: Enter sends the line, as at Python's prompt", "", 1);
  input.placeholder = "Type some Python and press Enter";
  input.classList.add("try-line");
  const prompt = el("span", { class: "try-prompt" }, ">>>");
  prompt.setAttribute("aria-hidden", "true");
  const runBtn = el("button", { type: "button", class: "btn btn-small" }, "Run");
  const clearBtn = el("button", { type: "button", class: "btn btn-small btn-ghost" }, "Start again");
  const note = el("span", { class: "try-note" }, "Python loads the first time you run something. Nothing is sent anywhere.");
  root.append(el("div", { class: "try-repl" }, log, el("div", { class: "try-input" }, prompt, input)), el("div", { class: "try-bar" }, runBtn, clearBtn, note));

  const write = (text: string, cls: string) => {
    log.append(el("pre", { class: `try-out ${cls}` }, text));
    log.scrollTop = log.scrollHeight;
  };
  const engine = new Engine(() => new Worker(`${statics}worker/python.js`, { type: "module" }), 10000, (text, level) => write(text, level === "err" ? "try-err" : "try-val"));
  let started: Promise<boolean> | null = null;
  let more = false;
  let indent = "";
  const history: string[] = [];
  let back = 0;
  let busy = Promise.resolve();

  const start = () => (started ??= (async () => {
    note.textContent = "Loading Python, about 13 MB the first time...";
    const r = await engine.ask({ start: true }, 120000);
    if (r.version) { note.textContent = `${r.version}, in your browser. Nothing is sent anywhere.`; return true; }
    note.textContent = r.error ?? `${r.stopped} Python didn't load: try again.`;
    started = null;
    return false;
  })());
  const setPrompt = (waiting: boolean) => { more = waiting; prompt.textContent = waiting ? "..." : ">>>"; };
  const stopped = (why: string) => {
    write(`${why} An endless loop? Python has started again, so the names you made are gone.`, "try-err");
    started = null;
    setPrompt(false);
  };
  /** One line, as typed at the prompt. */
  const send = (line: string) => {
    busy = busy.then(async () => {
      // Decided here, once the lines before it are answered: a blank line ends a block, and at ">>>" does nothing.
      if (!more && !line.trim()) return;
      write(`${more ? "..." : ">>>"} ${line}`, "try-in");
      if (!(await start())) return;
      const r = await engine.ask({ push: line });
      if (r.stopped) stopped(r.stopped);
      else if (r.error) write(r.error, "try-err");
      else setPrompt(r.more);
    });
    return busy;
  };
  /** A whole input, an example's: its lines, and the empty line that ends a block. */
  const sendInput = (code: string) => {
    busy = busy.then(async () => {
      const lines = code.split("\n");
      write(lines.map((l, i) => `${i ? "..." : ">>>"} ${l}`).join("\n") + (lines.length > 1 ? "\n..." : ""), "try-in");
      if (!(await start())) return;
      const r = await engine.ask({ input: code });
      if (r.stopped) stopped(r.stopped);
      else if (r.error) write(r.error, "try-err");
      else setPrompt(r.more);
    });
    return busy;
  };
  const submit = () => {
    const lines = input.value.replace(/\n+$/, "").split("\n");
    if (input.value.trim()) { history.push(input.value.replace(/\n+$/, "")); back = 0; }
    // The next line starts indented like this one, and one step more after a colon, as editors do: Python itself doesn't.
    const last = lines[lines.length - 1];
    indent = last.trim() === "" ? "" : (last.match(/^\s*/)![0] + (/:\s*$/.test(last) ? "    " : ""));
    setCode(input, "");
    input.rows = 1;
    for (const line of lines) send(line);
    busy.then(() => { if (more && !input.value) setCode(input, indent); });
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    } else if (e.key === "ArrowUp" && !input.value.slice(0, input.selectionStart).includes("\n") && history.length) {
      e.preventDefault();
      back = Math.min(back + 1, history.length);
      setCode(input, history[history.length - back]);
    } else if (e.key === "ArrowDown" && back > 0 && !input.value.slice(input.selectionEnd).includes("\n")) {
      e.preventDefault();
      back--;
      setCode(input, back ? history[history.length - back] : "");
    }
  });
  runBtn.addEventListener("click", () => { submit(); input.focus(); });
  const fresh = () => { engine.stop(); started = null; setPrompt(false); log.replaceChildren(); busy = Promise.resolve(); };
  clearBtn.addEventListener("click", () => { fresh(); pick(-1); input.focus(); });
  return {
    load(i) {
      fresh();
      for (const code of data.examples[i].code as string[]) sendInput(code);
    },
  };
}

// Regex ------------------------------------------------------------------

function regex(root: HTMLElement, data: Data, statics: string): { load(i: number): void } {
  const pattern = el("input", { type: "text", class: "try-field", spellcheck: false });
  pattern.setAttribute("aria-label", "Pattern");
  const flags = el("input", { type: "text", class: "try-field try-flags", spellcheck: false, size: 5 });
  flags.setAttribute("aria-label", "Flags");
  const text = editor("Text to search", "", 4);
  const replace = el("input", { type: "text", class: "try-field", spellcheck: false, placeholder: "(leave empty for none)" });
  const replaceId = `${root.id}-replace`;
  replace.id = replaceId;
  for (const f of [pattern, flags, replace]) { f.setAttribute("autocapitalize", "off"); f.setAttribute("autocomplete", "off"); }
  const shown = el("pre", { class: "try-marked" });
  shown.setAttribute("aria-label", "The text, with every match marked");
  const summary = el("p", { class: "try-sum" });
  summary.setAttribute("aria-live", "polite");
  const list = el("ol", { class: "try-matches" });
  const replaced = el("pre", { class: "try-out try-val" });
  const replacedBox = el("div", { class: "try-replaced" }, el("p", { class: "try-label" }, "What replace makes of it"), replaced);
  root.append(
    el("div", { class: "try-regex" },
      el("div", { class: "try-pattern" }, el("span", { class: "try-slash" }, "/"), pattern, el("span", { class: "try-slash" }, "/"), flags),
      text,
      el("div", { class: "try-row" }, el("label", { htmlFor: replaceId, class: "try-label" }, "Replace with"), replace)),
    el("div", { class: "try-result" }, summary, shown, list, replacedBox),
    el("p", { class: "try-note" }, "Your browser's own RegExp, as JavaScript's replace and matchAll use it. Nothing is sent anywhere."),
  );

  const engine = new Engine(() => new Worker(`${statics}worker/js.js`), 1000);
  let asked = 0;
  const update = async () => {
    const mine = ++asked;
    const r = await engine.ask({ regex: { pattern: pattern.value, flags: flags.value, text: text.value, replace: replace.value === "" ? undefined : replace.value } });
    if (mine !== asked) return;
    list.replaceChildren();
    replacedBox.hidden = r.replaced === undefined;
    if (r.stopped) { summary.textContent = `${r.stopped} This pattern takes too long on this text.`; summary.className = "try-sum try-err"; shown.textContent = text.value; return; }
    if (r.error) { summary.textContent = r.error; summary.className = "try-sum try-err"; shown.textContent = text.value; return; }
    summary.className = "try-sum";
    const n = r.matches.length;
    summary.textContent = `${r.source}: ${n === 0 ? "no match" : `${n}${r.more ? "+" : ""} match${n === 1 ? "" : "es"}`}`;
    const parts: (Node | string)[] = [];
    let at = 0;
    for (const m of r.matches as { index: number; length: number; groups: (string | null)[]; named: Record<string, string | null> | null }[]) {
      if (m.index < at) continue;
      parts.push(text.value.slice(at, m.index));
      parts.push(m.length ? el("mark", {}, text.value.slice(m.index, m.index + m.length)) : el("mark", { class: "try-empty" }));
      at = m.index + m.length;
    }
    parts.push(text.value.slice(at));
    shown.replaceChildren(...parts);
    (r.matches as { index: number; length: number; groups: (string | null)[]; named: Record<string, string | null> | null }[]).slice(0, 50).forEach((m) => {
      const show = (g: string | null) => (g === null ? "undefined" : JSON.stringify(g));
      const groups = m.groups.map((g, i) => `${i + 1}: ${show(g)}`).join(", ");
      const named = m.named ? Object.entries(m.named).map(([k, g]) => `${k}: ${show(g)}`).join(", ") : "";
      const found = text.value.slice(m.index, m.index + m.length);
      list.append(el("li", {}, found ? el("code", {}, found) : "an empty match", ` at ${m.index}`,
        groups ? `; groups ${groups}` : "", named ? `; named ${named}` : ""));
    });
    if (r.replaced !== undefined) replaced.textContent = r.replaced;
  };
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(update, 120); };
  for (const f of [pattern, flags, text, replace]) f.addEventListener("input", soon);
  return {
    load(i) {
      const ex = data.examples[i];
      pattern.value = ex.pattern ?? "";
      flags.value = ex.flags ?? "";
      setCode(text, ex.text ?? "");
      replace.value = ex.replace ?? "";
      update();
    },
  };
}

// CSS --------------------------------------------------------------------

function css(root: HTMLElement, data: Data): { load(i: number): void } {
  const style = editor("CSS", "", 8);
  const html = editor("HTML", "", 4);
  const frame = el("iframe", { class: "try-frame", title: "What the browser makes of the HTML and CSS" });
  frame.setAttribute("sandbox", "");
  const plan = el("div", { class: "try-plan" }, frame);
  root.append(el("div", { class: "try-css" },
    el("div", { class: "try-edit" }, el("p", { class: "try-label" }, "CSS"), style, el("p", { class: "try-label" }, "HTML"), html),
    el("div", { class: "try-view" }, el("p", { class: "try-label" }, "The plan"), plan,
      el("p", { class: "try-note" }, "Laid out by your browser. Drag the corner to resize it."))));
  const draw = () => {
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${style.value}</style></head><body>${html.value}</body></html>`;
  };
  let timer = 0;
  for (const box of [style, html]) box.addEventListener("input", () => { clearTimeout(timer); timer = window.setTimeout(draw, 200); });
  return {
    load(i) {
      setCode(style, (data.examples[i].code as string) ?? "");
      setCode(html, data.examples[i].html ?? "");
      draw();
    },
  };
}

// SQL --------------------------------------------------------------------

function cell(v: unknown): HTMLTableCellElement {
  const td = el("td");
  if (v === null) td.append(el("span", { class: "try-null" }, "NULL"));
  else td.textContent = String(v);
  if (typeof v === "number") td.className = "try-num";
  return td;
}

function sqlite(root: HTMLElement, data: Data, statics: string): { load(i: number): void } {
  const tables = el("details", { class: "try-tables" }, el("summary", {}, "The tables"), el("pre", {}, el("code", {}, data.setup ?? "")));
  const box = editor("SQL to run: Ctrl+Enter runs it", "", 5);
  const runBtn = el("button", { type: "button", class: "btn btn-small" }, "Run");
  const resetBtn = el("button", { type: "button", class: "btn btn-small btn-ghost" }, "Reset the tables");
  const note = el("span", { class: "try-note" }, "SQLite, compiled to WebAssembly, in your browser. Nothing is sent anywhere.");
  const out = el("div", { class: "try-results" });
  out.setAttribute("aria-live", "polite");
  root.append(tables, box, el("div", { class: "try-bar" }, runBtn, resetBtn, note), out);

  const engine = new Engine(() => new Worker(`${statics}worker/sqlite.js`, { type: "module" }), 5000);
  let made: Promise<boolean> | null = null;
  const make = () => (made ??= engine.ask({ setup: data.setup ?? "" }, 20000).then((r) => {
    if (r.version) { note.textContent = `SQLite ${r.version}, compiled to WebAssembly, in your browser. Nothing is sent anywhere.`; return true; }
    out.replaceChildren(el("p", { class: "try-err" }, r.error ?? r.stopped ?? "SQLite couldn't start."));
    made = null;
    return false;
  }));

  const show = (ran: Ran[]) => {
    out.replaceChildren(...ran.map((r) => {
      const wrap = el("div", { class: "try-result" });
      if (ran.length > 1) wrap.append(el("pre", { class: "try-out try-in" }, r.sql));
      if ("error" in r) wrap.append(el("p", { class: "try-err" }, `Error: ${r.error}`));
      else if ("changes" in r) wrap.append(el("p", { class: "try-sum" }, `Done. ${r.changes} row${r.changes === 1 ? "" : "s"} changed.`));
      else if (!r.rows.length) wrap.append(el("p", { class: "try-sum" }, "No rows."));
      else {
        const table = el("table", { class: "try-table" },
          el("thead", {}, el("tr", {}, ...r.columns.map((c) => el("th", {}, c)))),
          el("tbody", {}, ...r.rows.map((row) => el("tr", {}, ...row.map(cell)))));
        wrap.append(el("div", { class: "try-scroll" }, table),
          el("p", { class: "try-sum" }, `${r.rows.length + r.more} row${r.rows.length + r.more === 1 ? "" : "s"}${r.more ? `, the first ${r.rows.length} shown` : ""}.`));
      }
      return wrap;
    }));
  };
  const run = async () => {
    if (!box.value.trim()) return;
    runBtn.disabled = true;
    if (!made) out.replaceChildren(el("p", { class: "try-sum" }, "Loading SQLite..."));
    try {
      if (!(await make())) return;
      const r = await engine.ask({ run: box.value });
      if (r.stopped) { made = null; out.replaceChildren(el("p", { class: "try-err" }, `${r.stopped} SQLite has started again, with the tables as they were.`)); }
      else if (r.error) out.replaceChildren(el("p", { class: "try-err" }, `Error: ${r.error}`));
      else show(r.ran);
    } finally {
      runBtn.disabled = false;
    }
  };
  runBtn.addEventListener("click", run);
  onRunKey(box, run);
  resetBtn.addEventListener("click", async () => {
    made = null;
    out.replaceChildren();
    if (await make()) out.replaceChildren(el("p", { class: "try-sum" }, "The tables are back as they were."));
  });
  let first = true;
  return {
    load(i) {
      setCode(box, (data.examples[i].code as string) ?? "");
      // The first example waits for a click, so the page doesn't fetch SQLite for everyone who visits.
      if (first) { first = false; return; }
      run();
    },
  };
}

// Rust -------------------------------------------------------------------

/** Cargo's own lines ("Compiling playground ...", "Finished", "Running"), which say nothing about the program. */
const CARGO = /^\s*(Compiling playground|Finished `|Running `)/;

function rust(root: HTMLElement, data: Data): { load(i: number): void } {
  const box = editor("Rust to run: Ctrl+Enter runs it", "", 8);
  const runBtn = el("button", { type: "button", class: "btn btn-small" }, "Run");
  const open = el("a", { class: "btn btn-small btn-ghost", target: "_blank", rel: "noopener" }, "Open in the Rust Playground");
  const status = el("span", { class: "try-note" }, "Run sends this code to play.rust-lang.org, which compiles and runs it.");
  const out = el("div", { class: "try-results" });
  out.setAttribute("aria-live", "polite");
  root.append(box, el("div", { class: "try-bar" }, runBtn, open, status), out);
  const edition = data.edition ?? "2021";
  const link = () => { open.href = `${RUST_PLAYGROUND}/?version=stable&mode=debug&edition=${edition}&code=${encodeURIComponent(box.value)}`; };
  box.addEventListener("input", link);

  const run = async () => {
    if (!box.value.trim()) return;
    runBtn.disabled = true;
    status.textContent = "Compiling on play.rust-lang.org...";
    out.replaceChildren();
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    try {
      const res = await fetch(`${RUST_PLAYGROUND}/execute`, {
        method: "POST", signal: stop.signal, headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: "stable", mode: "debug", edition, crateType: "bin", tests: false, backtrace: false, code: box.value }),
      });
      if (!res.ok) throw new Error(`the Rust Playground answered ${res.status}`);
      const r: { success: boolean; exitDetail?: string; stdout: string; stderr: string; error?: string } = await res.json();
      if (r.error) throw new Error(r.error);
      const said = r.stderr.split("\n").filter((l) => !CARGO.test(l)).join("\n").replace(/^\n+|\s+$/g, "");
      if (said) out.append(el("p", { class: "try-label" }, r.success ? "rustc and the program said" : "rustc said"), el("pre", { class: `try-out ${r.success ? "try-print" : "try-err"}` }, said));
      if (r.stdout) out.append(el("p", { class: "try-label" }, "The program printed"), el("pre", { class: "try-out try-val" }, r.stdout.replace(/\n$/, "")));
      if (r.success && !r.stdout && !said) out.append(el("p", { class: "try-sum" }, "It ran, and printed nothing."));
      status.textContent = r.success ? "It compiled and ran."
        : /could not compile/.test(r.stderr) ? "rustc didn't compile it."
        : `It compiled, and stopped: ${(r.exitDetail ?? "it failed").replace(/\.$/, "")}.`;
    } catch (e) {
      out.append(el("p", { class: "try-err" }, `Couldn't run it: ${stop.signal.aborted ? "the Rust Playground took more than 30 seconds" : e instanceof Error ? e.message : String(e)}. Try again, or open it in the Rust Playground.`));
      status.textContent = "Run sends this code to play.rust-lang.org, which compiles and runs it.";
    } finally {
      clearTimeout(timer);
      runBtn.disabled = false;
    }
  };
  runBtn.addEventListener("click", run);
  onRunKey(box, run);
  return {
    load(i) {
      setCode(box, (data.examples[i].code as string) ?? "");
      link();
      out.replaceChildren();
      status.textContent = "Run sends this code to play.rust-lang.org, which compiles and runs it.";
    },
  };
}

// ------------------------------------------------------------------------

function wire(root: HTMLElement): void {
  const data: Data = JSON.parse(root.querySelector(".try-data")!.textContent!);
  const statics = root.dataset.static!;
  const kind = root.dataset.try!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-example]")];
  const short = root.querySelector<HTMLElement>(".try-short")!;
  const shortLink = short.querySelector<HTMLAnchorElement>("a")!;
  const box = root.querySelector<HTMLElement>(".try-box")!;
  root.querySelector(".try-static")?.remove();

  const pick = (i: number) => {
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    const s = i >= 0 ? data.examples[i].short : undefined;
    short.hidden = !s;
    if (s) { shortLink.href = s.url; shortLink.textContent = s.title; }
  };
  const tools = { python: () => python(box, data, statics, pick), javascript: () => javascript(box, data, statics, pick), regex: () => regex(box, data, statics), css: () => css(box, data),
    sqlite: () => sqlite(box, data, statics), rust: () => rust(box, data) } as Record<string, () => { load(i: number): void }>;
  const tool = tools[kind]?.();
  if (!tool) return;
  for (const b of buttons) b.hidden = false;
  buttons.forEach((b, i) => b.addEventListener("click", () => { pick(i); tool.load(i); }));
  // A REPL waits to be asked: typing an example for everyone who visits would start a worker (and for Python, download it) for nothing.
  if (kind === "javascript" || kind === "python") pick(-1);
  else { pick(0); tool.load(0); }
}

for (const root of document.querySelectorAll<HTMLElement>("[data-try]")) wire(root);
