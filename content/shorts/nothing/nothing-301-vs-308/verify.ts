/**
 * Holds "301 vs 308" to real HTTP and real fetch.
 *
 * The game's counters have no redirects, so the old window is a Bun.serve
 * route put in front of A Game About Nothing's own broth counter, Kasimir's
 * (games/nothing/http/counter.ts, with its routes and its one word, "Next!",
 * read from the game's data/episodes.json). The route is the sign's line on
 * screen, text for text: `routes: { <the sign> }` is evaluated and handed to
 * a real Bun.serve, and every other path goes to the counter, which writes
 * down what each request carried. Lenny's code is run, text for text, by
 * fetch in a real browser (Playwright's Chromium, on a page served from the
 * counter's own origin, so "/order" means what it would in a web app), and
 * again by Node's fetch and Bun's (with "/order" made absolute for them).
 * What the Short prints must be exactly what happened:
 *
 * - THE CODE AND THE SIGN: the code and the sign on screen at each send (the
 *   Short's start, with the sign's swap applied the way page.html applies
 *   it) are what that send says it runs; the code never changes, and the
 *   sign changes only in its status;
 * - THE TRIP: the first hop's request line and the status the route answers
 *   (off a raw TCP socket, so the reason phrase is the wire's own), the
 *   method and path that reached the counter, with that hop's status, and
 *   the body it carried;
 * - THE RESPONSE: res.status, res.redirected and the body, as fetch gave
 *   them back; the same from all three fetches, which must also have sent
 *   the same second hop.
 *
 * And the rule the Short teaches, on what really came back: on the 301 the
 * POST reached /orders as a GET with no body and no Content-Type, fetch
 * resolved 200 with redirected true, and the counter is as it was (Lenny's
 * order isn't on it); on the 308, with the same code byte for byte, the POST
 * reached /orders with the same body, labelled application/json, and the
 * order is made (201, and it's on the counter). Stu's last line (302 turns a
 * POST into a GET too; 307 keeps it) is run as well (short.json's `claims`),
 * through all three fetches, and the description's two lines and the
 * lesson's lines must be what came back.
 *
 *     NODE_PATH=$(npm root -g) bun content/shorts/nothing/nothing-301-vs-308/verify.ts      (from the repo root)
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

import { type Counter, type State, REASONS, respond } from "../../../../games/nothing/http/counter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const game = JSON.parse(readFileSync(join(REPO, "games/nothing/data/episodes.json"), "utf8"));
const counter: Counter = game.counters[short.counter];
if (!counter) throw new Error(`no counter "${short.counter}" in the game`);
if (short.host !== counter.host) throw new Error(`the Short says ${short.host}, but the game's counter is ${counter.host}`);
if (short.oldPath.slice(1) in counter.routes) throw new Error(`the counter already has ${short.oldPath}`);
const ORDER = short.order;

const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// --- The server: the sign's route in front of the game's counter -------------

type Got = { method: string; path: string; headers: Record<string, string>; body: string; status: number };
let state: State;
let hops: Got[] = [];
const fresh = () => { state = { items: structuredClone(short.data), v: { ...short.versions } }; };

async function counterFetch(req: Request): Promise<Response> {
  const headers: Record<string, string> = {};
  req.headers.forEach((value, name) => { headers[name] = value; });
  const path = new URL(req.url).pathname;
  const body = await req.text();
  // The page the browser runs the code from: the counter's own origin.
  if (req.method === "GET" && path === "/") return new Response("<!doctype html><title>counter</title>", { headers: { "Content-Type": "text/html" } });
  const a = respond(counter, state, { method: req.method, path, headers, body });
  hops.push({ method: req.method, path, headers, body, status: a.status });
  return new Response(a.body, { status: a.status, headers: a.headers });
}
/** The sign on screen, as Bun.serve's routes: evaluated text for text. */
const routesOf = (sign: string) => (0, eval)(`({ ${sign} })`) as Record<string, Response>;
const server = Bun.serve({ port: 0, routes: routesOf(short.sign), fetch: counterFetch });
const BASE = `http://127.0.0.1:${server.port}`;
const useSign = (sign: string) => server.reload({ routes: routesOf(sign), fetch: counterFetch });

type Ran = { status: number; redirected: boolean; url: string; text: string };
type Run = { ran: Ran; hops: Got[]; after: State };

// The code, text for text, inside an async function whose `fetch` is the
// runtime's own, watched so the Response can be read back.
const RUNNER = `async (code, order, base) => {
  const real = globalThis.fetch;
  let res = null;
  const fetch = async (url, init) => (res = await real(base ? new URL(url, base) : url, init));
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  await new AsyncFunction("fetch", "order", code)(fetch, order);
  return { status: res.status, redirected: res.redirected, url: new URL(res.url).pathname, text: await res.text() };
}`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(BASE + "/");

const inBrowser = (code: string): Promise<Ran> =>
  page.evaluate(([runner, code, order]) => (0, eval)(runner as string)(code, order, null), [RUNNER, code, ORDER] as const) as Promise<Ran>;
const inBun = (code: string): Promise<Ran> => (0, eval)(RUNNER)(code, ORDER, BASE);
async function inNode(code: string): Promise<Ran> {
  const script = `(${RUNNER})(process.argv[1], JSON.parse(process.argv[2]), process.argv[3]).then((r) => console.log(JSON.stringify(r)))`;
  // Async, never spawnSync: the server runs on this same event loop.
  const p = Bun.spawn(["node", "-e", script, code, JSON.stringify(ORDER), BASE], { stdout: "pipe", stderr: "pipe" });
  const out = await new Response(p.stdout).text();
  const err = await new Response(p.stderr).text();
  if ((await p.exited) !== 0) throw new Error(`node failed: ${err}`);
  return JSON.parse(out);
}

/** Runs `code` with one runtime's fetch against the counter as it stands now. */
async function run(how: (code: string) => Promise<Ran>, code: string): Promise<Run> {
  hops = [];
  const ran = await how(code);
  return { ran, hops: [...hops], after: structuredClone(state) };
}

/** What the old address answers on the wire: its status line and Location. */
function firstHop(method: string, path: string): Promise<{ line: string; location: string | null }> {
  return new Promise((done, fail) => {
    const sock = connect(server.port, "127.0.0.1");
    let data = "";
    sock.on("data", (d) => { data += d.toString("latin1"); });
    sock.on("error", fail);
    sock.on("close", () => {
      const head = data.split("\r\n\r\n")[0].split("\r\n");
      const loc = head.find((h) => /^location:/i.test(h));
      done({ line: head[0], location: loc ? loc.replace(/^location:\s*/i, "") : null });
    });
    const body = JSON.stringify(ORDER);
    sock.write([`${method} ${path} HTTP/1.1`, `Host: 127.0.0.1:${server.port}`, "Content-Type: application/json",
      `Content-Length: ${Buffer.byteLength(body)}`, "Connection: close"].join("\r\n") + "\r\n\r\n" + body);
  });
}

const pad = (s: string) => s.padEnd(14);
const reason = (status: number) => REASONS[status] ?? "";
/** The trip as the Short prints it. */
async function tripLines(code: string[], r: Run): Promise<string[]> {
  const call = code.join("\n");
  const url = /fetch\("([^"]+)"/.exec(call)?.[1] ?? "?";
  const method = /method: "([A-Z]+)"/.exec(call)?.[1] ?? "GET";
  const wire = await firstHop(method, url);
  const status = wire.line.replace(/^HTTP\/1\.1 /, "");
  if (r.hops.length !== 1) problems.push(`the counter got ${r.hops.length} requests for one fetch`);
  const h = r.hops[r.hops.length - 1];
  if (wire.location !== h.path) problems.push(`the old address says Location ${wire.location}, but fetch went to ${h.path}`);
  return [pad(`${method} ${url}`) + status, pad(`${h.method} ${h.path}`) + `${h.status} ${reason(h.status)}`, `body: ${h.body === "" ? "(none)" : h.body}`];
}
const responseLines = (r: Ran) => [`res.status      ${r.status}`, `res.redirected  ${r.redirected}`, r.text];

async function orders(): Promise<any[]> {
  const before = structuredClone(state);
  const res = await fetch(`${BASE}${short.collection}`);
  const rows = await res.json();
  if (!same(state, before)) problems.push(`GET ${short.collection} changed the counter`);
  return rows;
}

/** One send: the browser's run is the one shown, and the counter keeps it; Node's and Bun's from the same counter. */
async function sendAll(code: string[], sign: string) {
  useSign(sign);
  const text = code.join("\n");
  const before = structuredClone(state);
  const ordersBefore = await orders();
  const b = await run(inBrowser, text);
  const after = structuredClone(state);
  state = structuredClone(before);
  const nd = await run(inNode, text);
  state = structuredClone(before);
  const bn = await run(inBun, text);
  state = after;
  const ordersAfter = await orders();
  const trip = await tripLines(code, b);
  for (const [who, r] of [["Node", nd], ["Bun", bn]] as const) {
    if (!same(responseLines(r.ran), responseLines(b.ran)) || r.ran.url !== b.ran.url) problems.push(`${who}'s fetch got ${JSON.stringify(r.ran)}, the browser ${JSON.stringify(b.ran)}`);
    const strip = (hs: Got[]) => hs.map((h) => ({ method: h.method, path: h.path, body: h.body, ct: h.headers["content-type"] ?? null, status: h.status }));
    if (!same(strip(r.hops), strip(b.hops))) problems.push(`${who}'s fetch sent ${JSON.stringify(strip(r.hops))}, the browser ${JSON.stringify(strip(b.hops))}`);
    if (!same(r.after, b.after)) problems.push(`${who}'s fetch left the counter differently`);
  }
  return { b, before, ordersBefore, ordersAfter, trip };
}

// --- The code and the sign the page shows, and every send --------------------

fresh();
let sign: string = short.sign;
const actions = short.beats.flatMap((b: any) => b.do ?? []);
type Sent = Awaited<ReturnType<typeof sendAll>> & { code: string[]; sign: string; shown: any };
const sent: Sent[] = [];
for (const a of actions) {
  if (a.kind === "sign") {
    const re = new RegExp(`, ${a.from}\\),$`);
    if (!re.test(sign)) problems.push(`the sign swap: "${a.from}" isn't the sign's status in ${sign}`);
    sign = sign.replace(re, `, ${a.to}),`);
  }
  if (a.kind === "hl" && !["trip", "resp"].includes(a.panel)) problems.push(`a highlight on panel ${a.panel}`);
  if (a.kind !== "send") continue;
  const n = sent.length + 1;
  if (!same(short.code, a.code)) problems.push(`send ${n}: the page's code is ${JSON.stringify(short.code)}, but it says it runs ${JSON.stringify(a.code)}`);
  if (sign !== a.sign) problems.push(`send ${n}: the page's sign is ${sign}, but it says it runs ${a.sign}`);
  const s = await sendAll(a.code, a.sign);
  const resp = responseLines(s.b.ran);
  if (!same(a.trip, s.trip)) problems.push(`send ${n}: the trip\n  shown: ${JSON.stringify(a.trip)}\n  real:  ${JSON.stringify(s.trip)}`);
  if (!same(a.response, resp)) problems.push(`send ${n}: the response\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(resp)}`);
  sent.push({ ...s, code: a.code, sign: a.sign, shown: a });
  const h = s.b.hops[0];
  console.log(`  send ${n}: ${a.sign.trim()}  ->  ${h?.method} ${h?.path} (Content-Type: ${h?.headers["content-type"] ?? "none"}, body ${h?.body === "" ? "none" : h?.body}) -> ${s.b.ran.status}, redirected ${s.b.ran.redirected}; same in Chrome, Node and Bun`);
}

// --- The rule the Short teaches, on what really came back --------------------

const statusOf = (sign: string) => Number(/, (\d{3})\),$/.exec(sign)?.[1]);
if (sent.length !== 2) problems.push(`the Short should send twice, the trap and the fix; it sends ${sent.length} times`);
else {
  const [trap, fix] = sent;
  const T = trap.b, F = fix.b;
  if (!/method: "POST"/.test(trap.code.join("\n")) || !/body: JSON\.stringify\(order\)/.test(trap.code.join("\n"))) problems.push("the trap's code isn't a POST with the order as its body");
  if (statusOf(trap.sign) !== 301) problems.push(`the trap's sign redirects with ${statusOf(trap.sign)}`);
  const th = T.hops[0];
  if (!th || th.method !== "GET" || th.path !== short.collection || th.body !== "" || th.headers["content-type"] !== undefined) problems.push(`on the 301 the counter got ${JSON.stringify(th)}, not a GET to ${short.collection} with no body and no Content-Type`);
  if (T.ran.status !== 200 || !T.ran.redirected || T.ran.url !== short.collection) problems.push(`on the 301 fetch resolved ${JSON.stringify(T.ran)}`);
  if (!same(T.after, trap.before) || !same(trap.ordersAfter, trap.ordersBefore)) problems.push("the 301 changed the counter");
  if (JSON.parse(T.ran.text).some((o: any) => o.broth === ORDER.broth && o.size === ORDER.size)) problems.push("Lenny's order is on the counter after the 301");
  // The fix: the same code, the sign's status the only change.
  if (!same(fix.code, trap.code)) problems.push("the fix changes Lenny's code");
  if (fix.sign !== trap.sign.replace(", 301),", ", 308),")) problems.push(`the fix's sign ${fix.sign} isn't the trap's with 308`);
  const fh = F.hops[0];
  if (!fh || fh.method !== "POST" || fh.path !== short.collection || fh.body !== JSON.stringify(ORDER) || fh.headers["content-type"] !== "application/json") problems.push(`on the 308 the counter got ${JSON.stringify(fh)}`);
  if (F.ran.status !== 201 || !F.ran.redirected || F.ran.url !== short.collection) problems.push(`on the 308 fetch resolved ${JSON.stringify(F.ran)}`);
  const made = JSON.parse(F.ran.text);
  if (!same(made, { id: made.id, ...ORDER })) problems.push(`the order made isn't Lenny's: ${F.ran.text}`);
  if (fix.ordersAfter.length !== fix.ordersBefore.length + 1 || !fix.ordersAfter.some((o) => same(o, made))) problems.push("the order isn't on the counter after the 308");
}

// --- Stu's last line, the description and the lesson -------------------------

for (const c of short.claims ?? []) {
  fresh();
  const s = await sendAll(short.code, short.sign.replace(", 301),", `, ${c.status}),`));
  const h = s.b.hops[0];
  const ok = h && h.method === c.method && s.b.ran.status === c.final && s.b.ran.redirected && (c.method === "GET" ? h.body === "" : h.body === JSON.stringify(ORDER));
  if (!ok) problems.push(`claim "${c.why}": the counter got ${JSON.stringify(h)}, fetch resolved ${s.b.ran.status}`);
  else console.log(`  claim "${c.why}": ${c.status} -> ${h.method} ${h.path} -> ${s.b.ran.status}; same in Chrome, Node and Bun`);
}
const desc: string = short.youtube.description;
const descLines = desc.split("\n").filter((l) => l.startsWith("Response.redirect("));
if (descLines.length !== sent.length) problems.push(`the description gives ${descLines.length} redirects, the Short makes ${sent.length}`);
for (const [i, l] of descLines.entries()) {
  const s = sent[i];
  if (!s) break;
  const h = s.b.hops[0];
  const want = `${s.sign.replace(/^"[^"]+": /, "").replace(/,$/, "")} → POST ${short.oldPath}, then ${h.method} ${h.path}, ${h.body === "" ? "no body" : h.body === JSON.stringify(ORDER) ? "same body" : "?"} → ${s.b.ran.status} ${reason(s.b.ran.status)}`;
  if (l !== want) problems.push(`the description's line ${i + 1}\n  says: ${l}\n  real: ${want}`);
}
if (/[<>]/.test(short.youtube.title + desc)) problems.push("a < or > in the YouTube form");
for (const [i, block] of short.lesson.entries()) {
  const s = sent[i];
  if (!s) { problems.push(`lesson "${block.label}" has no send`); continue; }
  const want = [s.sign, "", ...s.trip];
  if (!same(block.code, want)) problems.push(`lesson "${block.label}"\n  shows: ${JSON.stringify(block.code)}\n  real:  ${JSON.stringify(want)}`);
}

const chromeVersion = browser.version();
await browser.close();
server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-301-vs-308 result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} chromium=${chromeVersion} node=${Bun.spawnSync(["node", "--version"]).stdout.toString().trim()} bun=${Bun.version}`);
process.exit(problems.length ? 1 : 0);
