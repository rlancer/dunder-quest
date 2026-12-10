/**
 * Holds "412 Precondition Failed: the lost update and If-Match" to real HTTP.
 *
 * Every slip the Short sends goes to a real HTTP server (Bun.serve) running
 * A Game About Nothing's own counter code (games/nothing/http/counter.ts)
 * for the post office, with its routes, ETags and If-Match rule read from the
 * game's data/episodes.json (the counter Episode 4 teaches ETags and
 * If-Match at) and the parcel's data and versions from that episode's scene
 * 4c. Each request is sent with real fetch over a real socket, and what the
 * Short prints must be exactly what came back:
 *
 * - the status line, as the bytes on the wire say it (read off a raw TCP
 *   socket too, not only fetch's status and statusText);
 * - the headers the game shows (Content-Type, Location, ETag, Allow,
 *   WWW-Authenticate), in the game's order, and no others of those;
 * - the body, character for character;
 * - the parcel as it stands after every send (the "ON THE COUNTER" panel):
 *   a real GET /mail/12, its ETag header and its body. The counter keeps its
 *   data from one send to the next, as a real one would.
 *
 * The trap's two writes go to "Vernon's on his break": the same counter code
 * and data with the game's `if_match` rule switched off (in the game the post
 * office answers a write without If-Match with 428, which is checked here as
 * a claim, and the description says so). The fix's writes go to the game's
 * post office exactly as the game has it.
 *
 * It also checks the slips (each send carries the slip the page last put up,
 * from the same person, and the server got exactly that request), and the
 * rules the Short teaches, on what really came back: without If-Match both
 * writes are 200 and the first is gone without a word; with If-Match the
 * first write is 200 with a new ETag, the second, carrying the ETag both
 * read, is 412 and changes nothing; a GET then gives the new ETag, and a
 * write carrying it is 200. And the description's and the lesson's lines.
 *
 *     bun content/shorts/nothing/nothing-412-lost-update/verify.ts      (from the repo root)
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { type Counter, type State, respond } from "../../../../games/nothing/http/counter.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const game = JSON.parse(readFileSync(join(REPO, "games/nothing/data/episodes.json"), "utf8"));
const post: Counter = game.counters[short.counter];
if (!post) throw new Error(`no counter "${short.counter}" in the game`);
if (short.host !== post.host) throw new Error(`the slip says Host: ${short.host}, but the game's counter is ${post.host}`);
if (!post.etag || !post.if_match) throw new Error("the game's post office should have ETags and the If-Match rule");
const COUNTERS: Record<string, Counter> = {
  post,
  break: { ...post, if_match: short.counters.break.if_match },
};
if (COUNTERS.break.if_match !== false) throw new Error("the break counter is the post office with if_match off");
// The parcel's data and versions are scene 4c's.
const scene = game.episodes.flatMap((e: any) => e.scenes).find((s: any) => s.id === "4c");
if (JSON.stringify(scene.data) !== JSON.stringify(short.data) || JSON.stringify(scene.versions) !== JSON.stringify(short.versions))
  throw new Error("the Short's data and versions should be scene 4c's");

const SHOWN = ["Content-Type", "Location", "ETag", "Allow", "WWW-Authenticate"];
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
const problems: string[] = [];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// --- The server: the game's counter ------------------------------------------

let state: State;
let counter: Counter = post;
let got: { method: string; path: string; headers: Record<string, string>; body: string } | null = null;
const fresh = () => { state = { items: structuredClone(short.data), v: { ...short.versions } }; };
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const headers: Record<string, string> = {};
    req.headers.forEach((value, name) => { headers[name] = value; });
    got = { method: req.method, path: new URL(req.url).pathname, headers, body: await req.text() };
    const a = respond(counter, state, got);
    return new Response(a.body, { status: a.status, headers: a.headers });
  },
});

type Slip = { method: string; path: string; headers: [string, string][]; body: string };
function slipOf(cards: string[]): Slip {
  const out: Slip = { method: "", path: "", headers: [], body: "" };
  for (const card of cards) {
    if (METHODS.includes(card)) out.method = card;
    else if (card.startsWith("/")) out.path = card;
    else if (card.startsWith("{") || card.startsWith("[")) out.body = card;
    else { const at = card.indexOf(": "); out.headers.push([card.slice(0, at), card.slice(at + 2)]); }
  }
  return out;
}
const ifMatchOf = (cards: string[]) => slipOf(cards).headers.find(([n]) => n === "If-Match")?.[1] ?? null;

/** The first line of the response, as the bytes on the wire have it. */
function statusLine(slip: Slip): Promise<string> {
  return new Promise((done, fail) => {
    const sock = connect(server.port, "127.0.0.1");
    let data = "";
    sock.on("data", (d) => { data += d.toString("latin1"); });
    sock.on("error", fail);
    sock.on("close", () => done(data.split("\r\n")[0]));
    const head = [`${slip.method} ${slip.path} HTTP/1.1`, `Host: ${counter.host}`, ...slip.headers.map(([n, v]) => `${n}: ${v}`)];
    if (slip.body !== "") head.push(`Content-Length: ${Buffer.byteLength(slip.body)}`);
    head.push("Connection: close");
    sock.write(head.join("\r\n") + "\r\n\r\n" + slip.body);
  });
}

/** Sends a slip to the counter as it stands; the response as the game prints it. */
async function send(cards: string[]): Promise<{ lines: string[]; status: number; etag: string | null }> {
  const slip = slipOf(cards);
  const before = structuredClone(state);
  const headers = new Headers({ Host: counter.host });
  for (const [n, v] of slip.headers) headers.append(n, v);
  const res = await fetch(`http://127.0.0.1:${server.port}${slip.path}`, { method: slip.method, headers, body: slip.body === "" ? undefined : slip.body });
  const text = await res.text();
  const g = got!;
  const where = cards.join(" | ");
  if (g.method !== slip.method || g.path !== slip.path || g.body !== slip.body) problems.push(`${where}: the server got ${g.method} ${g.path} ${g.body}`);
  if (g.headers["host"] !== counter.host) problems.push(`${where}: the server got Host ${g.headers["host"]}`);
  for (const [n, v] of slip.headers) if (g.headers[n.toLowerCase()] !== v) problems.push(`${where}: the server got ${n}: ${g.headers[n.toLowerCase()]}`);
  if (!slip.headers.some(([n]) => n === "If-Match") && "if-match" in g.headers) problems.push(`${where}: an If-Match went that the slip doesn't show`);
  const line = `HTTP/1.1 ${res.status} ${res.statusText}`;
  // The same request again off a raw socket, from the same counter, for the
  // status line's bytes; it must leave the counter as fetch's did.
  const after = structuredClone(state);
  state = before;
  const wire = await statusLine(slip);
  if (wire !== line) problems.push(`${where}: fetch says "${line}", the wire says "${wire}"`);
  if (!same(state, after)) problems.push(`${where}: the raw request left the counter differently from fetch's`);
  const lines = [wire];
  for (const name of SHOWN) {
    const value = res.headers.get(name);
    if (value !== null) lines.push(`${name}: ${value}`);
  }
  if (text !== "") lines.push("", text);
  return { lines, status: res.status, etag: res.headers.get("ETag") };
}

/** The parcel as it stands: a real GET of it, which must change nothing. */
async function record(): Promise<{ etag: string; body: string }> {
  const before = structuredClone(state);
  const res = await fetch(`http://127.0.0.1:${server.port}${short.item}`, { headers: { Host: counter.host } });
  const body = await res.text();
  if (res.status !== 200) problems.push(`GET ${short.item} is ${res.status}, not 200`);
  if (!same(state, before)) problems.push(`GET ${short.item} changed the counter`);
  return { etag: res.headers.get("ETag") ?? "(none)", body };
}

// --- The Short, send by send ---------------------------------------------------

counter = COUNTERS.break;
fresh();
const start = await record();
if (!same(start, short.record)) problems.push(`the parcel at the start: shown ${JSON.stringify(short.record)}, real ${JSON.stringify(start)}`);

const actions = short.beats.flatMap((b: any) => b.do ?? []);
type Sent = { who: string; counter: string; slip: string[]; status: number; etag: string | null; record: { etag: string; body: string }; before: { etag: string; body: string } };
const sent: Sent[] = [];
let up: any = null;          // the slip the page has up
let now = start;
for (const a of actions) {
  if (a.kind === "slip") up = a;
  if (a.kind === "reset") {
    counter = COUNTERS[a.counter];
    fresh();
    now = await record();
    if (!same(now, a.record)) problems.push(`reset: shown ${JSON.stringify(a.record)}, real ${JSON.stringify(now)}`);
  }
  if (a.kind === "send") {
    const n = sent.length + 1;
    if (!up || !same(up.slip, a.slip) || up.who !== a.who || up.counter !== a.counter) problems.push(`send ${n}: the slip up is ${JSON.stringify(up)}, the send says ${a.who} ${JSON.stringify(a.slip)}`);
    if (COUNTERS[a.counter] !== counter && a.counter === "post" && counter === COUNTERS.break) problems.push(`send ${n}: to Vernon's counter without a reset`);
    counter = COUNTERS[a.counter];
    const r = await send(a.slip);
    if (!same(r.lines, a.response)) problems.push(`send ${n}: ${a.slip.join(" | ")}\n  shown: ${JSON.stringify(a.response)}\n  real:  ${JSON.stringify(r.lines)}`);
    const rec = await record();
    if (!same(rec, a.record)) problems.push(`send ${n}: the parcel after it: shown ${JSON.stringify(a.record)}, real ${JSON.stringify(rec)}`);
    sent.push({ who: a.who, counter: a.counter, slip: a.slip, status: r.status, etag: r.etag, record: rec, before: now });
    now = rec;
    console.log(`  ${a.who} @${a.counter}: ${a.slip.join(" ")} -> ${r.lines[0]}${r.etag ? " " + r.etag : ""}; parcel ${rec.etag} ${rec.body}`);
  }
}

// --- The rules the Short teaches, on what really came back --------------------

const toOf = (s: Sent) => JSON.parse(slipOf(s.slip).body || "{}").to;
const trap = sent.filter((s) => s.counter === "break");
const fix = sent.filter((s) => s.counter === "post");
if (trap.length !== 2) problems.push("the trap is two writes");
else {
  const [a, b] = trap;
  if (a.who === b.who) problems.push("the trap's writes are by two people");
  if (ifMatchOf(a.slip) !== null || ifMatchOf(b.slip) !== null) problems.push("the trap's writes carry no If-Match");
  if (a.before.etag !== start.etag) problems.push("the first write is to the version both read");
  if (a.status !== 200 || b.status !== 200) problems.push(`the trap's writes should both be 200 (${a.status}, ${b.status})`);
  if (JSON.parse(b.record.body).to !== toOf(b)) problems.push("after the trap the parcel should be the second writer's");
  if (b.record.body.includes(toOf(a))) problems.push("after the trap the first write should be gone");
}
if (fix.length !== 4) problems.push("the fix is a write, a 412, a GET and a write");
else {
  const [a, b, g, c] = fix;
  if (a.who === b.who || b.who !== g.who || g.who !== c.who) problems.push("the fix: Stu writes, then Dana is refused, reads and writes");
  if (ifMatchOf(a.slip) !== start.etag || ifMatchOf(b.slip) !== start.etag) problems.push(`the fix's first two writes carry the ETag both read (${start.etag})`);
  if (a.status !== 200 || a.etag === start.etag || a.record.etag !== a.etag) problems.push("the first write is 200 with a new ETag");
  if (b.status !== 412) problems.push(`the stale write is ${b.status}, not 412`);
  if (!same(b.record, b.before)) problems.push("the 412 changed the parcel");
  if (JSON.parse(b.record.body).to !== toOf(a)) problems.push("after the 412 the parcel still has the first write");
  if (g.slip[0] !== "GET" || g.status !== 200 || g.etag !== a.etag) problems.push("the GET gives the new ETag");
  if (ifMatchOf(c.slip) !== g.etag || c.status !== 200) problems.push("the retry carries the ETag just read, and is 200");
}

// --- What the description, the claims and the lesson say ---------------------

for (const c of short.claims ?? []) {
  counter = COUNTERS[c.counter];
  fresh();
  const r = await send(c.slip);
  if (!same(r.lines, c.response)) problems.push(`claim "${c.why}": claimed ${JSON.stringify(c.response)}, real ${JSON.stringify(r.lines)}`);
  else console.log(`  claim "${c.why}": ${r.lines[0]}`);
}
const desc: string = short.youtube.description;
for (const s of sent) {
  const sl = slipOf(s.slip), im = ifMatchOf(s.slip);
  let req = `${sl.method} ${sl.path}`;
  if (im) req += `, If-Match: ${im}`;
  if (sl.body) req += (im ? ", " : " ") + sl.body;
  const resp = actions.find((x: any) => x.kind === "send" && same(x.slip, s.slip) && x.counter === s.counter && x.who === s.who).response;
  const want = `${req} → ${resp[0]}`;
  const etag = s.status === 200 ? `, ETag: ${s.etag}` : "";
  if (!desc.includes(want + etag)) problems.push(`the description doesn't give: ${want}${etag}`);
}
if (!desc.includes("428 Precondition Required")) problems.push("the description should name the 428");
for (const block of short.lesson) {
  const code: string[] = block.code;
  for (let i = 0; i < code.length; i++) {
    const m = code[i].match(/^(GET|PATCH) (\S+) HTTP\/1\.1$/);
    if (!m) continue;
    let j = i + 1, im: string | null = null, body = "";
    for (; j < code.length && !code[j].startsWith("HTTP/1.1"); j++) {
      if (code[j].startsWith("If-Match: ")) im = code[j].slice(10);
      if (code[j].startsWith("{")) body = code[j];
    }
    const s = sent.find((x) => slipOf(x.slip).method === m[1] && slipOf(x.slip).path === m[2] && ifMatchOf(x.slip) === im && slipOf(x.slip).body === body);
    if (!s) { problems.push(`lesson "${block.label}": the Short never sends ${code[i]} ${im ?? ""} ${body}`); continue; }
    const resp = actions.find((x: any) => x.kind === "send" && same(x.slip, s.slip) && x.who === s.who).response;
    if (code[j] !== resp[0]) problems.push(`lesson "${block.label}": ${code[i]} → ${code[j]}, but it came back ${resp[0]}`);
    if (code[j + 1]?.startsWith("ETag: ") && code[j + 1] !== `ETag: ${s.etag}`) problems.push(`lesson "${block.label}": ${code[j + 1]}, but it came back ${s.etag}`);
  }
}

server.stop(true);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`VERIFY nothing-412-lost-update result=${problems.length ? `FAIL ${problems.length}` : "ok"} sends=${sent.length} server=bun ${Bun.version}`);
process.exit(problems.length ? 1 : 0);
