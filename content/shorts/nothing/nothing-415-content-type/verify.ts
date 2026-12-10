/**
 * Holds "415 Unsupported Media Type" to real HTTP and real fetch.
 *
 * A real HTTP server (Bun.serve) runs A Game About Nothing's own broth
 * counter, Kasimir's (games/nothing/http/counter.ts, with the counter's
 * routes and its one word, "Next!", read from the game's data/episodes.json).
 * The code the Short shows is run, text for text, by fetch in a real browser
 * (Playwright's Chromium, on a page served from the counter's own origin, so
 * "/orders" means what it would in a web app), and again by Node's fetch
 * and Bun's (with "/orders" made absolute for them, since there's no page to
 * be relative to). The server writes down what each request really carried.
 * What the Short prints must be exactly what happened:
 *
 * - THE CODE: the code on screen at each send (the start code and the Short's
 *   insert, applied the way page.html applies them) is the code that send
 *   says it runs, and the only change between the two sends is the inserted
 *   headers lines;
 * - WHAT IT GOT: the request line, the Content-Type and the body the server
 *   received from the browser, character for character; Node's fetch must
 *   have sent the same Content-Type and body (the description says "in a
 *   browser and in Node"), and Bun's fetch, the trap's, none at all (the
 *   description says so);
 * - THE RESPONSE: the status line (fetch's status and statusText, and the
 *   bytes on the wire off a raw TCP socket), the headers the game shows
 *   (Content-Type, Location, ETag, Allow, WWW-Authenticate) in the game's
 *   order and no others of those, and the body; the same from all three
 *   fetches.
 *
 * And the rule the Short teaches, on what really came back: the trap's body
 * is valid JSON, exactly JSON.stringify(order), yet the answer is 415 and the
 * counter is left as it was; the fix sends the same body byte for byte,
 * labelled application/json, gets 201 Created with a Location, and the order
 * is on the counter at that Location. Stu's other claim (say JSON when it
 * isn't, and it's a 400 instead) is run too (short.json's `claims`). The
 * description's one-line fetch calls are run in the browser as well, and
 * must send and get what its lines say; the lesson's lines must be what came
 * back.
 *
 *     NODE_PATH=$(npm root -g) bun content/shorts/nothing/nothing-415-content-type/verify.ts      (from the repo root)
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

import { type Counter, type State, respond } from "../../../../games/nothing/http/counter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const game = JSON.parse(readFileSync(join(REPO, "games/nothing/data/episodes.json"), "utf8"));
const counter: Counter = game.counters[short.counter];
if (!counter) throw new Error(`no counter "${short.counter}" in the game`);
if (short.host !== counter.host) throw new Error(`the Short says ${short.host}, but the game's counter is ${counter.host}`);
const SHOWN = ["Content-Type", "Location", "ETag", "Allow", "WWW-Authenticate"];
const ORDER = short.order;

const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// --- The server: the game's counter, writing down what each request carried --

type Got = { method: string; path: string; headers: Record<string, string>; body: string };
let state: State;
let got: Got | null = null;
const fresh = () => { state = { items: structuredClone(short.data), v: { ...short.versions } }; };
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const headers: Record<string, string> = {};
    req.headers.forEach((value, name) => { headers[name] = value; });
    const g = { method: req.method, path: new URL(req.url).pathname, headers, body: await req.text() };
    if (g.method !== "GET" || g.path !== "/") got = g;
    // The page the browser runs the code from: the counter's own origin.
    if (g.method === "GET" && g.path === "/") return new Response("<!doctype html><title>counter</title>", { headers: { "Content-Type": "text/html" } });
    const a = respond(counter, state, g);
    return new Response(a.body, { status: a.status, headers: a.headers });
  },
});
const BASE = `http://127.0.0.1:${server.port}`;

type Ran = { status: number; statusText: string; headers: Record<string, string>; text: string };
type Run = { ran: Ran; got: Got; after: State };

/** The response as the Short prints it. */
const responseLines = (r: Ran) => {
  const out = [`HTTP/1.1 ${r.status} ${r.statusText}`];
  for (const name of SHOWN) if (name in r.headers) out.push(`${name}: ${r.headers[name]}`);
  if (r.text !== "") out.push("", r.text);
  return out;
};
/** What the counter got, as the Short prints it. */
const gotLines = (g: Got) => [`${g.method} ${g.path} HTTP/1.1`, `Content-Type: ${g.headers["content-type"] ?? "(none)"}`, g.body];

// The code, text for text, inside an async function whose `fetch` is the
// runtime's own, watched so the Response can be read back.
const RUNNER = `async (code, order, base, SHOWN) => {
  const real = globalThis.fetch;
  let res = null;
  const fetch = async (url, init) => (res = await real(base ? new URL(url, base) : url, init));
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  await new AsyncFunction("fetch", "order", code)(fetch, order);
  const headers = {};
  for (const name of SHOWN) { const v = res.headers.get(name); if (v !== null) headers[name] = v; }
  return { status: res.status, statusText: res.statusText, headers, text: await res.text() };
}`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(BASE + "/");

async function inBrowser(code: string): Promise<Ran> {
  return page.evaluate(([runner, code, order, shown]) => (0, eval)(runner as string)(code, order, null, shown), [RUNNER, code, ORDER, SHOWN] as const) as Promise<Ran>;
}
async function inBun(code: string): Promise<Ran> {
  return (0, eval)(RUNNER)(code, ORDER, BASE, SHOWN);
}
async function inNode(code: string): Promise<Ran> {
  const script = `(${RUNNER})(process.argv[1], JSON.parse(process.argv[2]), process.argv[3], JSON.parse(process.argv[4])).then((r) => console.log(JSON.stringify(r)))`;
  const p = Bun.spawn(["node", "-e", script, code, JSON.stringify(ORDER), BASE, JSON.stringify(SHOWN)], { stdout: "pipe", stderr: "pipe" });
  const out = await new Response(p.stdout).text();
  const err = await new Response(p.stderr).text();
  if ((await p.exited) !== 0) throw new Error(`node failed: ${err}`);
  return JSON.parse(out);
}

/** Runs `code` with one runtime's fetch against the counter as it stands now. */
async function run(how: (code: string) => Promise<Ran>, code: string): Promise<Run> {
  got = null;
  const ran = await how(code);
  if (!got) throw new Error("the server got nothing");
  return { ran, got, after: structuredClone(state) };
}

/** The first line of the response, as the bytes on the wire have it. */
function statusLine(g: Got): Promise<string> {
  return new Promise((done, fail) => {
    const sock = connect(server.port, "127.0.0.1");
    let data = "";
    sock.on("data", (d) => { data += d.toString("latin1"); });
    sock.on("error", fail);
    sock.on("close", () => done(data.split("\r\n")[0]));
    const head = [`${g.method} ${g.path} HTTP/1.1`, `Host: 127.0.0.1:${server.port}`];
    if (g.headers["content-type"] !== undefined) head.push(`Content-Type: ${g.headers["content-type"]}`);
    head.push(`Content-Length: ${Buffer.byteLength(g.body)}`, "Connection: close");
    sock.write(head.join("\r\n") + "\r\n\r\n" + g.body);
  });
}

async function orders(): Promise<any[]> {
  const before = structuredClone(state);
  const res = await fetch(`${BASE}${short.collection}`);
  const rows = await res.json();
  if (!same(state, before)) problems.push(`GET ${short.collection} changed the counter`);
  return rows;
}

// --- The code the page shows, and every send ----------------------------------

fresh();
let code: string[] = [...short.code];
const actions = short.beats.flatMap((b: any) => b.do ?? []);
type Sent = { code: string[]; browser: Run; node: Run; bun: Run; before: State; ordersBefore: any[]; ordersAfter: any[] };
const sent: Sent[] = [];
for (const a of actions) {
  if (a.kind === "code") {
    if (a.op !== "insert") { problems.push(`a code action with op ${a.op}`); continue; }
    const i = code.indexOf(a.after);
    if (i < 0) problems.push(`insert: "${a.after}" isn't in the code`);
    else code.splice(i + 1, 0, ...a.lines);
  }
  if (a.kind === "hl" && a.panel !== "got") problems.push(`a highlight on panel ${a.panel}`);
  if (a.kind !== "send") continue;
  const n = sent.length + 1;
  if (!same(code, a.code)) problems.push(`send ${n}: the page's code is ${JSON.stringify(code)}, but it says it runs ${JSON.stringify(a.code)}`);
  const text = a.code.join("\n");
  const before = structuredClone(state);
  const ordersBefore = await orders();
  // The browser's run is the one the Short shows; the counter keeps what it did.
  const b = await run(inBrowser, text);
  const after = structuredClone(state);
  // Node's and Bun's, each from the counter as the browser found it.
  state = structuredClone(before);
  const nd = await run(inNode, text);
  state = structuredClone(before);
  const bn = await run(inBun, text);
  state = structuredClone(before);
  const wire = await statusLine(b.got);
  if (!same(state, after)) problems.push(`send ${n}: the raw request left the counter differently from the browser's`);
  state = after;
  const ordersAfter = await orders();

  const shown = responseLines(b.ran);
  if (wire !== shown[0]) problems.push(`send ${n}: fetch says "${shown[0]}", the wire says "${wire}"`);
  if (!same(a.response, shown)) problems.push(`send ${n}: response\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(shown)}`);
  if (!same(a.got, gotLines(b.got))) problems.push(`send ${n}: what the counter got\n  shown: ${JSON.stringify(a.got)}\n  real:  ${JSON.stringify(gotLines(b.got))}`);
  if (!same(responseLines(nd.ran), shown)) problems.push(`send ${n}: Node's fetch got ${JSON.stringify(responseLines(nd.ran))}`);
  if (!same(gotLines(nd.got), gotLines(b.got))) problems.push(`send ${n}: Node's fetch sent ${JSON.stringify(gotLines(nd.got))}`);
  if (!same(nd.after, b.after)) problems.push(`send ${n}: Node's fetch left the counter differently`);
  if (!same(responseLines(bn.ran), shown)) problems.push(`send ${n}: Bun's fetch got ${JSON.stringify(responseLines(bn.ran))}`);
  if (bn.got.body !== b.got.body) problems.push(`send ${n}: Bun's fetch sent the body ${bn.got.body}`);
  sent.push({ code: a.code, browser: b, node: nd, bun: bn, before, ordersBefore, ordersAfter });
  console.log(`  send ${n}: browser sent Content-Type: ${b.got.headers["content-type"] ?? "(none)"}, node: ${nd.got.headers["content-type"] ?? "(none)"}, bun: ${bn.got.headers["content-type"] ?? "(none)"} -> ${shown[0]}`);
}

// --- The rule the Short teaches, on what really came back --------------------

if (sent.length !== 2) problems.push(`the Short should run its code twice, the trap and the fix; it runs it ${sent.length} times`);
else {
  const [trap, fix] = sent;
  const T = trap.browser, F = fix.browser;
  // The trap: valid JSON, exactly JSON.stringify(order), labelled anything but
  // application/json because the code never said; 415; nothing changed.
  if (T.got.body !== JSON.stringify(ORDER)) problems.push(`the trap's body isn't JSON.stringify(order): ${T.got.body}`);
  if (trap.code.some((l) => /content-type/i.test(l))) problems.push("the trap's code already sets a Content-Type");
  if (T.got.headers["content-type"] !== "text/plain;charset=UTF-8") problems.push(`the browser labelled the trap ${T.got.headers["content-type"]}, but the Short says text/plain;charset=UTF-8`);
  if (trap.node.got.headers["content-type"] !== "text/plain;charset=UTF-8") problems.push(`Node labelled the trap ${trap.node.got.headers["content-type"]}`);
  if (trap.bun.got.headers["content-type"] !== undefined) problems.push(`Bun labelled the trap ${trap.bun.got.headers["content-type"]}, but the description says it sends no Content-Type`);
  if (T.ran.status !== 415 || T.ran.statusText !== "Unsupported Media Type") problems.push(`the trap got ${T.ran.status} ${T.ran.statusText}, not 415`);
  if (!same(T.after, trap.before) || !same(trap.ordersAfter, trap.ordersBefore)) problems.push("the 415 changed the counter");
  // The fix: the trap's code plus the header lines and nothing else, the same
  // body byte for byte, labelled application/json; 201 at a Location where
  // the order now is.
  const added = fix.code.filter((l) => !trap.code.includes(l));
  if (fix.code.length !== trap.code.length + added.length || !same(fix.code.filter((l) => trap.code.includes(l)), trap.code)) problems.push("the fix changes more than adding lines");
  if (!/^\s*"Content-Type": "application\/json",$/.test(added.join("\n").split("\n").find((l) => l.includes("Content-Type")) ?? "")) problems.push(`the fix's added lines don't set Content-Type: ${JSON.stringify(added)}`);
  if (F.got.body !== T.got.body) problems.push(`the fix sent a different body: ${F.got.body}`);
  if (F.got.headers["content-type"] !== "application/json") problems.push(`the fix sent Content-Type ${F.got.headers["content-type"]}`);
  if (F.ran.status !== 201) problems.push(`the fix got ${F.ran.status}, not 201`);
  const loc = F.ran.headers["Location"];
  const made = JSON.parse(F.ran.text);
  if (loc !== `${short.collection}/${made.id}`) problems.push(`the fix's Location ${loc} isn't where order ${made.id} is`);
  if (!same(made, { id: made.id, ...ORDER })) problems.push(`the order made isn't the body: ${F.ran.text}`);
  if (fix.ordersAfter.length !== fix.ordersBefore.length + 1 || !fix.ordersAfter.some((o) => same(o, made))) problems.push("the order isn't on the counter after the 201");
}

// --- Stu's other claim, the description and the lesson -----------------------

for (const c of short.claims ?? []) {
  fresh();
  const r = await run(inBrowser, c.code.join("\n"));
  const lines = responseLines(r.ran);
  if (!same(lines, c.response)) problems.push(`claim "${c.why}"\n  claimed: ${JSON.stringify(c.response)}\n  real:    ${JSON.stringify(lines)}`);
  // 400, not 415: it said application/json, and the body isn't JSON.
  let parses = true; try { JSON.parse(r.got.body); } catch { parses = false; }
  if (r.got.headers["content-type"] !== "application/json" || parses || r.ran.status !== 400) problems.push(`claim "${c.why}": sent ${r.got.headers["content-type"]} ${r.got.body}, got ${r.ran.status}`);
  else console.log(`  claim "${c.why}": ${r.got.headers["content-type"]} with ${r.got.body} -> ${lines[0]}`);
}
const desc: string = short.youtube.description;
const descLines = desc.split("\n").filter((l) => l.includes(" → "));
if (descLines.length !== sent.length) problems.push(`the description gives ${descLines.length} calls, the Short makes ${sent.length}`);
for (const [i, l] of descLines.entries()) {
  const s = sent[i];
  if (!s) break;
  const [call, label, answer] = l.split(" → ");
  state = structuredClone(s.before);
  const r = await run(inBrowser, `await ${call};`);
  const lines = responseLines(r.ran);
  const loc = lines.find((x) => x.startsWith("Location: "));
  if (label !== `Content-Type: ${r.got.headers["content-type"]}`) problems.push(`the description's line ${i + 1} says ${label}; it sent ${r.got.headers["content-type"]}`);
  if (answer !== lines[0] + (loc ? `, ${loc}` : "")) problems.push(`the description's line ${i + 1} says ${answer}; it got ${lines[0]} ${loc ?? ""}`);
  if (!same(gotLines(r.got), gotLines(s.browser.got)) || !same(lines, responseLines(s.browser.ran))) problems.push(`the description's line ${i + 1} doesn't do what the Short's code does`);
}
if (sent.length === 2 && !desc.includes("Bun's fetch sends no Content-Type at all for a string body; the counter answers 415 to that too.")) problems.push("the description's line about Bun is missing or changed");
for (const [i, block] of short.lesson.entries()) {
  const s = sent[i];
  if (!s) { problems.push(`lesson "${block.label}" has no send`); continue; }
  const want = [...s.code, "", `Content-Type: ${s.browser.got.headers["content-type"]}`, "", ...responseLines(s.browser.ran).filter((l) => l.startsWith("HTTP/") || l.startsWith("Location: "))];
  if (!same(block.code, want)) problems.push(`lesson "${block.label}"\n  shows: ${JSON.stringify(block.code)}\n  real:  ${JSON.stringify(want)}`);
}

const chromeVersion = browser.version();
await browser.close();
server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-415-content-type result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} chromium=${chromeVersion} node=${Bun.spawnSync(["node", "--version"]).stdout.toString().trim()} bun=${Bun.version}`);
process.exit(problems.length ? 1 : 0);
