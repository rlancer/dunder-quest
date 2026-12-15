// Holds the written lessons to real servers, where a unit test can't reach.
// Today that's the enterprise auth and SSO lessons (content/lessons/auth.json),
// against:
//
//   keycloak   Keycloak (the release tarball, run on Java), started as
//              https://sso.acme.test, the host the lessons use, so its
//              issuer, endpoints and redirects are byte for byte the
//              cards'. The realm, clients and mappers are made by posting
//              the cards' own JSON; the code flow runs with the cards' own
//              parameters; the cards' JWT code verifies its real tokens.
//   ldap       OpenLDAP's slapd and ldap-utils: each command a card shows,
//              run, and its output compared; Keycloak federating the
//              directory with the card's settings, and Bob signing in.
//   kerberos   an MIT Kerberos KDC in a scratch folder: kinit, klist, kvno,
//              kadmin.local and their outputs.
//   spnego     curl --negotiate against a server built on the card's own
//              python-gssapi code, and the clock-skew errors with faketime.
//
//     bun content/lessons/verify.ts             skips (with a warning) what isn't installed
//     bun content/lessons/verify.ts --require   fails instead of skipping (CI)
//
// Keycloak comes from $KEYCLOAK_HOME, or is downloaded (and its SHA-256
// checked) into ~/.cache/keycloak. python-gssapi is imported from
// $GSSAPI_PYTHON, or python3. CI installs the rest with apt
// (.github/workflows/deploy.yml, the "check (lessons)" job).

import { type Subprocess, spawn } from "bun";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { cardIn, runCards } from "./cards.ts";
import { topicLessons } from "./lessons.ts";

const REQUIRE = process.argv.includes("--require");
const KEYCLOAK_VERSION = "26.8.3";
const KEYCLOAK_SHA256 = "93c1f35fe34d210332c54f16ce7feb6e01b4da456baa5d6700d18125b98e2641";
const PORTS = { keycloak: 18180, keycloakManagement: 18190, ldap: 18389, kdc: 18888, kadmin: 18749, negotiate: 18081 };
const KC = `http://127.0.0.1:${PORTS.keycloak}`;
const PUBLIC = "https://sso.acme.test";
const ISSUER = `${PUBLIC}/realms/acme`;
const LDAP_URL = `ldap://127.0.0.1:${PORTS.ldap}`;
const PYTHON = process.env.GSSAPI_PYTHON ?? "python3";

const bank = topicLessons("auth")!;
const card = (id: string) => cardIn(bank, id);
const json = (id: string) => JSON.parse(card(id).code.join("\n"));
const WORK = mkdtempSync(join(tmpdir(), "auth-lessons-"));

// --- reporting -------------------------------------------------------------

const problems: string[] = [];
const skipped: string[] = [];
let checked = 0;
let section = "";

function ok(cond: unknown, what: string): boolean {
  checked++;
  if (!cond) problems.push(`${section}: ${what}`);
  return Boolean(cond);
}
function same(actual: unknown, expected: unknown, what: string): boolean {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  return ok(a === e, `${what}: got ${a}, the lesson says ${e}`);
}
/** Every key the card shows is in the real object; the keys named in `fixed` have the same values. */
function shows(real: Record<string, any>, shown: Record<string, any>, fixed: string[], what: string) {
  for (const key of Object.keys(shown)) ok(key in real, `${what}: the lesson shows "${key}", which the real one doesn't have`);
  for (const key of fixed) same(real[key], shown[key], `${what}: ${key}`);
}
const sorted = (list: string[]) => [...list].sort();
/**
 * A token response with its lifetimes rounded up to the card's: Keycloak
 * counts expires_in from the current second, so 300 can come back as 299.
 */
function lifetimes(real: Record<string, any>, shown: Record<string, any>) {
  const out = { ...real };
  for (const key of ["expires_in", "refresh_expires_in"]) {
    if (typeof real[key] === "number" && typeof shown[key] === "number" && real[key] <= shown[key] && shown[key] - real[key] <= 2) out[key] = shown[key];
  }
  return out;
}

// --- processes -------------------------------------------------------------

type Ran = { out: string; err: string; code: number };
async function sh(cmd: string[], opts: { cwd?: string; stdin?: string; env?: Record<string, string | undefined> } = {}): Promise<Ran> {
  const proc = spawn({
    cmd,
    cwd: opts.cwd ?? WORK,
    env: { ...process.env, LC_ALL: "C", ...opts.env } as Record<string, string>,
    stdin: opts.stdin !== undefined ? "pipe" : "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  if (opts.stdin !== undefined) {
    proc.stdin!.write(opts.stdin);
    proc.stdin!.end();
  }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err, code };
}
const has = (tool: string) => Bun.which(tool) !== null;
const running: Subprocess[] = [];
function start(cmd: string[], env: Record<string, string> = {}, log?: string): Subprocess {
  const proc = spawn({
    cmd,
    cwd: WORK,
    env: { ...process.env, LC_ALL: "C", ...env } as Record<string, string>,
    stdout: log ? Bun.file(log) : "ignore",
    stderr: log ? Bun.file(log) : "ignore",
  });
  running.push(proc);
  return proc;
}
async function until(what: string, test: () => Promise<boolean>, seconds: number) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await Bun.sleep(500)) {
    try {
      if (await test()) return;
    } catch {}
  }
  throw new Error(`${what} didn't start within ${seconds} s`);
}
function skip(what: string, why: string) {
  if (REQUIRE) problems.push(`${what}: ${why}`);
  else skipped.push(`${what} (${why})`);
}

// --- Kerberos: a scratch realm ---------------------------------------------

const KRB = join(WORK, "krb");
const KRB_ENV = {
  KRB5_CONFIG: join(KRB, "krb5.conf"),
  KRB5_KDC_PROFILE: join(KRB, "kdc.conf"),
  KRB5CCNAME: `FILE:${join(KRB, "cc")}`,
  KRB5_KTNAME: `FILE:${join(KRB, "http.keytab")}`,
};
const ALICE_KRB_PASSWORD = "alice-krb-pw";
let kdc: Subprocess | null = null;

async function startKdc() {
  mkdirSync(KRB, { recursive: true });
  writeFileSync(KRB_ENV.KRB5_CONFIG, `[libdefaults]
  default_realm = ACME.TEST
  dns_lookup_kdc = false
  dns_lookup_realm = false
  rdns = false
[realms]
  ACME.TEST = {
    kdc = 127.0.0.1:${PORTS.kdc}
    admin_server = 127.0.0.1:${PORTS.kadmin}
  }
[domain_realm]
  .acme.test = ACME.TEST
`);
  writeFileSync(KRB_ENV.KRB5_KDC_PROFILE, `[kdcdefaults]
  kdc_ports = ${PORTS.kdc}
  kdc_tcp_ports = ${PORTS.kdc}
[realms]
  ACME.TEST = {
    database_name = ${KRB}/principal
    key_stash_file = ${KRB}/stash
    acl_file = ${KRB}/kadm5.acl
  }
`);
  const env = KRB_ENV;
  const must = async (cmd: string[]) => {
    const r = await sh(cmd, { env, cwd: KRB });
    if (r.code !== 0) throw new Error(`${cmd.join(" ")}: ${r.err}`);
    return r;
  };
  await must(["kdb5_util", "create", "-s", "-r", "ACME.TEST", "-P", "master-pw"]);
  await must(["kadmin.local", "-q", `addprinc -pw ${ALICE_KRB_PASSWORD} alice`]);
  kdc = start(["krb5kdc", "-n", "-P", join(KRB, "kdc.pid")], env, join(KRB, "kdc.log"));
  await until("krb5kdc", async () => (await sh(["kinit", "alice"], { env, stdin: `${ALICE_KRB_PASSWORD}\n` })).code === 0, 20);
  await sh(["kdestroy"], { env });
}

async function checkKerberos() {
  section = "kerberos";
  const env = KRB_ENV;
  // The keytab card's commands, run as shown (in the folder it names the keytab in).
  const keytab = card("keytab").code;
  const commands = keytab.filter((line) => line.startsWith("$ "));
  for (const command of commands.slice(0, 2)) {
    const r = await sh(["bash", "-c", command.slice(2)], { env, cwd: KRB });
    ok(r.code === 0, `${command}: ${r.err}`);
  }
  const listed = await sh(["bash", "-c", commands[2].slice(2)], { env, cwd: KRB });
  same(listed.out.trimEnd().split("\n"), keytab.slice(keytab.indexOf(commands[2]) + 1), "klist -k http.keytab");
  const enctypes = await sh(["klist", "-k", "-e", "http.keytab"], { env, cwd: KRB });
  ok(/aes256-cts/.test(enctypes.out) && /aes128-cts/.test(enctypes.out), `the keytab holds AES-256 and AES-128 keys: ${enctypes.out}`);

  // kinit and klist, as the first card shows them.
  const kinitCard = card("kinit").code;
  const kinit = await sh(["kinit", "alice"], { env, stdin: `${ALICE_KRB_PASSWORD}\n` });
  ok(kinit.code === 0, `kinit alice: ${kinit.err}`);
  same(kinit.out.trimEnd(), kinitCard[1], "kinit's prompt");
  const ticketLine = /^(\d\d\/\d\d\/\d\d \d\d:\d\d:\d\d)  (\d\d\/\d\d\/\d\d \d\d:\d\d:\d\d)  (\S+)$/;
  /** klist's lines with the cache's path and the times made general, to compare with a card. */
  const shape = (lines: string[]) =>
    lines.map((line) => line.replace(/^Ticket cache: FILE:.*$/, "Ticket cache: FILE:…").replace(ticketLine, "<time>  <time>  $3"));
  const klist = await sh(["klist"], { env });
  same(shape(klist.out.trimEnd().split("\n")), shape(kinitCard.slice(3)), "klist after kinit");
  const [, from, to] = klist.out.match(new RegExp(ticketLine.source, "m")) ?? [];
  const hours = (Date.parse(`20${to.slice(6, 8)}-${to.slice(0, 2)}-${to.slice(3, 5)}T${to.slice(9)}Z`) - Date.parse(`20${from.slice(6, 8)}-${from.slice(0, 2)}-${from.slice(3, 5)}T${from.slice(9)}Z`)) / 3_600_000;
  same(hours, 24, "the TGT's lifetime in hours");
  for (const line of [...kinitCard, ...card("kvno").code].filter((l) => /^\d\d\//.test(l))) ok(ticketLine.test(line), `the card's ticket line has klist's layout: ${line}`);

  // kvno, then klist with both tickets.
  const kvnoCard = card("kvno").code;
  const kvno = await sh(["kvno", "HTTP/intranet.acme.test"], { env });
  same(kvno.out.trimEnd(), kvnoCard[1], "kvno HTTP/intranet.acme.test");
  same(shape((await sh(["klist"], { env })).out.trimEnd().split("\n")), shape(kvnoCard.slice(3)), "klist after kvno");

  // The errors the checks quote.
  const unknown = await sh(["kinit", "bob"], { env, stdin: "x\n" });
  ok(unknown.err.includes(bank.lessons.find((l) => l.slug === "kerberos-tickets")!.checks[1].code![0]), `kinit bob: ${unknown.err}`);
  const wrong = await sh(["kinit", "alice"], { env, stdin: "wrong\n" });
  ok(wrong.err.includes("kinit: Password incorrect while getting initial credentials"), `kinit with a wrong password: ${wrong.err}`);
}

// --- SPNEGO: curl against the card's own server code ----------------------

async function checkSpnego() {
  section = "spnego";
  const env = KRB_ENV;
  const accept = card("accept").code.join("\n");
  const seen = join(WORK, "negotiate-seen.txt");
  writeFileSync(join(WORK, "negotiate.py"), `${accept}

import http.server
class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Negotiate "):
            self.send_response(401); self.send_header("WWW-Authenticate", "Negotiate"); self.end_headers(); return
        open(${JSON.stringify(seen)}, "w").write(auth)
        body = f"hello {who_is(auth)}\\n".encode()
        self.send_response(200); self.end_headers(); self.wfile.write(body)
    def log_message(self, *args): pass
http.server.HTTPServer(("127.0.0.1", ${PORTS.negotiate}), Handler).serve_forever()
`);
  start([PYTHON, "-I", join(WORK, "negotiate.py")], env, join(WORK, "negotiate.log"));
  const url = `http://intranet.acme.test:${PORTS.negotiate}/`;
  const resolve = ["--resolve", `intranet.acme.test:${PORTS.negotiate}:127.0.0.1`];
  await until("the Negotiate server", async () => (await sh(["curl", "-s", "-o", "/dev/null", ...resolve, url])).code === 0, 20);

  const challenge = await sh(["curl", "-s", "-i", ...resolve, url]);
  const headers = challenge.out.split("\r\n");
  ok(headers[0].endsWith("401 Unauthorized"), `no ticket: ${headers[0]}`);
  ok(headers.includes("WWW-Authenticate: Negotiate"), `the challenge is a bare Negotiate: ${challenge.out}`);

  const curlCard = card("curl").code;
  await sh(["kdestroy"], { env });
  const kinit = await sh(["kinit", "alice"], { env, stdin: `${ALICE_KRB_PASSWORD}\n` });
  same(kinit.out.trimEnd(), curlCard[1], "kinit's prompt");
  const curl = await sh(["bash", "-c", `${curlCard[2].slice(2).replace("https://intranet.acme.test/", url)} ${resolve.join(" ")}`], { env });
  same(curl.out.trimEnd(), curlCard[3], "curl --negotiate");

  // What curl actually sent starts like the card's token: GSS-API framing, then SPNEGO, offering Kerberos 5.
  const sent = existsSync(seen) ? readFileSync(seen, "utf8") : "";
  ok(sent.startsWith("Negotiate YII"), `curl's header: ${sent.slice(0, 40)}`);
  const real = Buffer.from(sent.replace("Negotiate ", ""), "base64");
  same([...real.subarray(0, 2), ...real.subarray(4, 12)], [0x60, 0x82, 0x06, 0x06, 0x2b, 0x06, 0x01, 0x05, 0x05, 0x02], "the token's GSS-API and SPNEGO header");
  ok(real.includes(Buffer.from([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x12, 0x01, 0x02, 0x02])), "the token offers Kerberos 5");

  // Clock skew: the card's accept code, under faketime.
  if (!has("faketime")) return skip("spnego clock skew", "faketime isn't installed");
  const init = `import base64, gssapi
ctx = gssapi.SecurityContext(name=gssapi.Name("HTTP@intranet.acme.test", gssapi.NameType.hostbased_service), usage="initiate")
print("Negotiate " + base64.b64encode(ctx.step()).decode())`;
  const acceptOne = `${accept}
import sys
try:
    print("accepted", who_is(sys.stdin.read().strip()))
except gssapi.exceptions.GSSError as e:
    print(str(e))`;
  const skewed = async (offset: string) => {
    const made = await sh([PYTHON, "-I", "-c", init], { env });
    if (!made.out.startsWith("Negotiate ")) return `no token to send: ${made.err}`;
    const header = made.out;
    const r = await sh(["faketime", "-f", offset, PYTHON, "-I", "-c", acceptOne], { env, stdin: header });
    return (r.out + r.err).trim();
  };
  // One after another: each a fresh ticket request, so the replay cache never sees one twice.
  const fast = await skewed("+6m");
  const slow = await skewed("-6m");
  const near = await skewed("+4m");
  const shown = card("clock-skew").code.filter((line) => !line.startsWith("#"));
  ok(fast.includes(shown[0]), `server 6 minutes fast: ${fast}`);
  ok(slow.includes(shown[1]), `server 6 minutes slow: ${slow}`);
  same(near, "accepted alice@ACME.TEST", "server 4 minutes fast, within the 5-minute skew");

  // ktadd again: the old keytab can't read the new tickets (lesson 11's last check).
  await sh(["kadmin.local", "-q", "ktadd -k new.keytab HTTP/intranet.acme.test"], { env, cwd: KRB });
  same((await sh(["klist", "-k", "new.keytab"], { env, cwd: KRB })).out.match(/^\s+(\d+) /m)?.[1], "3", "the new keytab's kvno");
  await sh(["kdestroy"], { env });
  await sh(["kinit", "alice"], { env, stdin: `${ALICE_KRB_PASSWORD}\n` });
  const header = (await sh([PYTHON, "-I", "-c", init], { env })).out;
  const old = await sh([PYTHON, "-I", "-c", acceptOne], { env, stdin: header });
  ok(!old.out.startsWith("accepted"), `the old keytab still accepts a new ticket: ${old.out}`);
  const fresh = await sh([PYTHON, "-I", "-c", acceptOne], { env: { ...env, KRB5_KTNAME: `FILE:${join(KRB, "new.keytab")}` }, stdin: header });
  same(fresh.out.trim(), "accepted alice@ACME.TEST", "the new keytab accepts it");

  // And with the KDC gone (lesson 11's check names this error too).
  kdc?.kill();
  await kdc?.exited;
  const down = await sh(["kinit", "alice"], { env, stdin: "x\n" });
  ok(down.err.includes("Cannot contact any KDC for realm"), `kinit with no KDC: ${down.err}`);
}

// --- OpenLDAP ----------------------------------------------------------------

const LDAP = join(WORK, "ldap");
const LDAP_ADMIN = ["-D", "cn=admin,dc=acme,dc=test", "-w", "adminpw"];

async function startLdap() {
  mkdirSync(join(LDAP, "db"), { recursive: true });
  const modules = ["/usr/lib/ldap", "/usr/lib/openldap", "/usr/lib64/openldap"].find((dir) => existsSync(join(dir, "back_mdb.so")) || existsSync(join(dir, "back_mdb.la")));
  const schema = ["/etc/ldap/schema", "/etc/openldap/schema"].find((dir) => existsSync(join(dir, "core.schema")))!;
  writeFileSync(join(LDAP, "slapd.conf"), `include ${schema}/core.schema
include ${schema}/cosine.schema
include ${schema}/inetorgperson.schema
${modules ? `modulepath ${modules}\nmoduleload back_mdb\nmoduleload memberof` : ""}
pidfile ${LDAP}/slapd.pid
database mdb
suffix "dc=acme,dc=test"
rootdn "cn=admin,dc=acme,dc=test"
rootpw adminpw
directory ${LDAP}/db
overlay memberof
access to attrs=userPassword by self write by anonymous auth by * none
access to * by users read by * none
`);
  const hash = async (pw: string) => (await sh(["slappasswd", "-s", pw])).out.trim();
  writeFileSync(join(LDAP, "seed.ldif"), `dn: dc=acme,dc=test
objectClass: dcObject
objectClass: organization
o: Acme
dc: acme

dn: ou=people,dc=acme,dc=test
objectClass: organizationalUnit
ou: people

dn: ou=groups,dc=acme,dc=test
objectClass: organizationalUnit
ou: groups

dn: uid=bob,ou=people,dc=acme,dc=test
objectClass: inetOrgPerson
uid: bob
cn: Bob Okafor
sn: Okafor
givenName: Bob
mail: bob@acme.test
userPassword: ${await hash("hunter22")}

dn: uid=carol,ou=people,dc=acme,dc=test
objectClass: inetOrgPerson
uid: carol
cn: Carol Diaz
sn: Diaz
givenName: Carol
mail: carol@acme.test
userPassword: ${await hash("tr0ub4dor")}

dn: cn=auditors,ou=groups,dc=acme,dc=test
objectClass: groupOfNames
cn: auditors
member: uid=bob,ou=people,dc=acme,dc=test
`);
  const slapd = Bun.which("slapd") ?? "/usr/sbin/slapd";
  const r = await sh([slapd, "-f", join(LDAP, "slapd.conf"), "-h", `${LDAP_URL}/`]);
  if (r.code !== 0) {
    const hint = existsSync("/etc/apparmor.d/usr.sbin.slapd") ? " (Ubuntu's AppArmor profile for slapd may forbid the scratch folder: sudo apparmor_parser -R /etc/apparmor.d/usr.sbin.slapd)" : "";
    throw new Error(`slapd: ${r.err || `exit ${r.code}`}${hint}`);
  }
  await until("slapd", async () => (await sh(["ldapwhoami", "-x", "-H", LDAP_URL, ...LDAP_ADMIN])).code === 0, 20).catch((e) => {
    throw new Error(`${e}${existsSync("/etc/apparmor.d/usr.sbin.slapd") ? " (if AppArmor's slapd profile is loaded, it forbids the scratch folder: sudo apparmor_parser -R /etc/apparmor.d/usr.sbin.slapd)" : ""}`);
  });
  const seeded = await sh(["ldapadd", "-x", "-H", LDAP_URL, ...LDAP_ADMIN, "-f", join(LDAP, "seed.ldif")]);
  if (seeded.code !== 0) throw new Error(`ldapadd: ${seeded.err}`);
}

/** A card's command with the lessons' host swapped for the scratch server, and -W (prompt) for -w. */
const ldapCommand = (line: string) => line.slice(2).replace("ldap://ldap.acme.test", LDAP_URL).replace(" -W ", " -w adminpw ");

async function checkLdap() {
  section = "ldap";
  const search = card("search").code;
  const command = `${search[0]}\n${search[1]}`.replace(/\\\n\s*/, "");
  const r = await sh(["bash", "-c", ldapCommand(command)]);
  same(r.out.trimEnd().split("\n"), search.slice(2), "ldapsearch '(uid=bob)'");

  const bind = card("bind").code;
  for (let i = 0; i < bind.length; i += 2) {
    const run = await sh(["bash", "-c", ldapCommand(bind[i])]);
    same((run.out + run.err).trimEnd(), bind[i + 1], bind[i]);
  }
  const empty = await sh(["ldapwhoami", "-x", "-H", LDAP_URL, "-D", "uid=bob,ou=people,dc=acme,dc=test", "-w", ""]);
  ok(empty.code === 53 && empty.err.includes("unauthenticated bind (DN with no password) disallowed"), `an empty password: ${empty.code} ${empty.err}`);

  const dns = async (filter: string) =>
    (await sh(["ldapsearch", "-x", "-H", LDAP_URL, ...LDAP_ADMIN, "-b", "dc=acme,dc=test", "-LLL", filter, "dn"])).out.split("\n").filter((l) => l.startsWith("dn: "));
  const filterCheck = bank.lessons.find((l) => l.slug === "ldap-directories")!.checks[0].code![0];
  same(await dns(filterCheck), ["dn: uid=bob,ou=people,dc=acme,dc=test", "dn: uid=carol,ou=people,dc=acme,dc=test"], filterCheck);

  const { escapeFilter } = await runCards(bank, ["escape-filter"], ["escapeFilter"]);
  same((await dns("(uid=*)")).length, 2, "(uid=*) matches every user");
  same(await dns(`(uid=${escapeFilter("*")})`), [], "the escaped * matches no one");
  same(await dns(`(uid=${escapeFilter("bob)(uid=*")})`), [], "the escaped injection matches no one");
  const anonymous = await sh(["ldapsearch", "-x", "-H", LDAP_URL, "-b", "ou=people,dc=acme,dc=test", "-LLL", "(uid=bob)", "userPassword"]);
  ok(!anonymous.out.includes("userPassword"), "the scratch directory hides password hashes from anonymous readers");
}

// --- Keycloak ----------------------------------------------------------------

async function keycloakHome(): Promise<string | null> {
  if (process.env.KEYCLOAK_HOME) return process.env.KEYCLOAK_HOME;
  const cache = join(homedir(), ".cache", "keycloak");
  const home = join(cache, `keycloak-${KEYCLOAK_VERSION}`);
  if (existsSync(join(home, "bin", "kc.sh"))) return home;
  mkdirSync(cache, { recursive: true });
  const tarball = join(cache, `keycloak-${KEYCLOAK_VERSION}.tar.gz`);
  if (!existsSync(tarball)) {
    // The start-dev card's own URL.
    const url = card("start-dev").code[0].match(/https:\S+/)![0];
    const response = await fetch(url);
    if (!response.ok) throw new Error(`downloading ${url}: ${response.status}`);
    await Bun.write(tarball, response);
  }
  const digest = new Bun.CryptoHasher("sha256").update(readFileSync(tarball)).digest("hex");
  if (digest !== KEYCLOAK_SHA256) {
    rmSync(tarball);
    throw new Error(`keycloak-${KEYCLOAK_VERSION}.tar.gz has SHA-256 ${digest}, not ${KEYCLOAK_SHA256}`);
  }
  const r = await sh(["tar", "xzf", tarball, "-C", cache]);
  if (r.code !== 0) throw new Error(`tar: ${r.err}`);
  return home;
}

const KC_LOG = join(WORK, "keycloak.log");
const form = (fields: Record<string, string>) => new URLSearchParams(fields);
const local = (url: string) => url.replace(PUBLIC, KC);
const decode = (token: string) => token.split(".").slice(0, 2).map((part) => JSON.parse(Buffer.from(part, "base64url").toString()));
let adminHeaders: Record<string, string> = {};
const api = (path: string, method = "GET", body?: unknown) =>
  fetch(`${KC}/admin/realms${path}`, { method, headers: adminHeaders, body: body === undefined ? undefined : JSON.stringify(body) });
const tokenUrl = `${KC}/realms/acme/protocol/openid-connect/token`;

async function startKeycloak(home: string) {
  rmSync(join(home, "data"), { recursive: true, force: true });
  const startDev = card("start-dev").code[2];
  same(startDev.match(/KC_BOOTSTRAP_ADMIN_\w+/g), ["KC_BOOTSTRAP_ADMIN_USERNAME", "KC_BOOTSTRAP_ADMIN_PASSWORD"], "the bootstrap variables start-dev is given");
  start(
    [join(home, "bin", "kc.sh"), "start-dev", "--http-port", String(PORTS.keycloak), "--http-management-port", String(PORTS.keycloakManagement), "--hostname", PUBLIC],
    { KC_BOOTSTRAP_ADMIN_USERNAME: "admin", KC_BOOTSTRAP_ADMIN_PASSWORD: "admin" },
    KC_LOG,
  );
  await until("Keycloak", async () => (await fetch(`${KC}/realms/master/.well-known/openid-configuration`)).ok, 180);
  const admin = await (await fetch(`${KC}/realms/master/protocol/openid-connect/token`, { method: "POST", body: form({ grant_type: "password", client_id: "admin-cli", username: "admin", password: "admin" }) })).json();
  adminHeaders = { authorization: `Bearer ${admin.access_token}`, "content-type": "application/json" };
}

/** Signs in at Keycloak's own form, as a browser would, and returns where it sent the browser next. */
async function signIn(params: Record<string, string>, user: string, password: string): Promise<{ location: string | null; page: string }> {
  let r = await fetch(`${KC}/realms/acme/protocol/openid-connect/auth?${form(params)}`, { redirect: "manual" });
  if (r.status === 302) return { location: r.headers.get("location"), page: "" };
  const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const page = await r.text();
  const action = page.match(/action="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  if (!action) return { location: null, page };
  r = await fetch(local(action), { method: "POST", redirect: "manual", headers: { cookie }, body: form({ username: user, password, credentialId: "" }) });
  return { location: r.headers.get("location"), page: r.status === 302 ? "" : await r.text() };
}

/** The authorize request's parameters, from lesson 2's card. */
function authorizeParams(): Record<string, string> {
  const lines = card("authorize-request").code;
  const target = lines.slice(0, lines.findIndex((l) => l.startsWith("Host:"))).map((l) => l.trim()).join("").replace(/^GET /, "").replace(/ HTTP\/1\.1$/, "");
  return Object.fromEntries(new URL(target, PUBLIC).searchParams);
}
/** An HTTP card's form body (the line after the first blank one), with values swapped in. */
function cardForm(id: string, swap: Record<string, string> = {}): URLSearchParams {
  const lines = card(id).code;
  const body = new URLSearchParams(lines[lines.indexOf("") + 1]);
  for (const [k, v] of Object.entries(swap)) body.set(k, v);
  return body;
}
/** The JSON body an HTTP card shows for its response: the last line. */
const cardResponseJson = (id: string) => JSON.parse(card(id).code.at(-1)!);
const header = (id: string, name: string) => card(id).code.find((l) => l.startsWith(`${name}: `))?.slice(name.length + 2);

async function checkKeycloak(ldapUp: boolean) {
  section = "keycloak";
  // The bootstrap admin is a temporary one, and there's no /auth prefix.
  const [admin] = await (await api("/master/users?username=admin&exact=true")).json();
  same(admin?.attributes?.is_temporary_admin, ["true"], "the bootstrap admin is temporary");
  same((await fetch(`${KC}/auth/realms/master/.well-known/openid-configuration`)).status, 404, "a URL with the old /auth prefix");

  // The realm and clients, from the cards.
  const created = await fetch(`${KC}/admin/realms`, { method: "POST", headers: adminHeaders, body: card("create-realm").code.at(-4)! });
  same(created.status, 201, "POST /admin/realms with the card's body");
  same(created.headers.get("location"), header("create-realm", "Location"), "the new realm's Location");
  for (const client of json("clients")) same((await api("/acme/clients", "POST", client)).status, 201, `creating client ${client.clientId}`);
  const realm = await (await api("/acme")).json();
  same([realm.accessCodeLifespan, realm.accessTokenLifespan, realm.ssoSessionIdleTimeout], [60, 300, 1800], "a new realm's code, access token and idle session lifespans");
  const invoicesSecret = atob(header("introspection", "Authorization")!.replace("Basic ", "")).split(":")[1];
  same((await api("/acme/clients", "POST", { clientId: "invoices-api", publicClient: false, secret: invoicesSecret, standardFlowEnabled: false })).status, 201, "creating client invoices-api");
  same((await api("/acme/roles", "POST", { name: "auditor" })).status, 201, "creating the auditor role");
  same((await api("/acme/users", "POST", { username: "alice", enabled: true, email: "alice@acme.test", emailVerified: true, firstName: "Alice", lastName: "Ng", credentials: [{ type: "password", value: "correct-horse", temporary: false }] })).status, 201, "creating alice");
  const [alice] = await (await api("/acme/users?username=alice&exact=true")).json();
  await api(`/acme/users/${alice.id}/role-mappings/realm`, "POST", [await (await api("/acme/roles/auditor")).json()]);

  // Discovery.
  const discovery = await (await fetch(`${KC}/realms/acme/.well-known/openid-configuration`)).json();
  const shownDiscovery = json("discovery");
  shows(discovery, shownDiscovery, Object.keys(shownDiscovery), "discovery");

  // 401 with no token.
  const bare = await fetch(`${KC}/realms/acme/protocol/openid-connect/userinfo`);
  same(bare.status, 401, "userinfo with no token");
  same(bare.headers.get("www-authenticate"), header("401-no-credentials", "WWW-Authenticate"), "userinfo's challenge");

  // The code flow, with the authorize card's own parameters.
  const params = authorizeParams();
  const login = async (extra: Record<string, string> = {}) => {
    const { location } = await signIn({ ...params, ...extra }, "alice", "correct-horse");
    return new URL(location ?? "https://app.acme.test/callback");
  };
  let callback = await login();
  const shownCallback = new URL(header("callback", "Location")!);
  same([...callback.searchParams.keys()], [...shownCallback.searchParams.keys()], "the callback's parameters");
  same(callback.origin + callback.pathname, shownCallback.origin + shownCallback.pathname, "the callback URL");
  for (const key of ["state", "iss"]) same(callback.searchParams.get(key), shownCallback.searchParams.get(key), `the callback's ${key}`);

  // No verifier: the card's exact request and answer. The code is then spent.
  const noVerifier = await fetch(tokenUrl, { method: "POST", body: cardForm("pkce-refused", { code: callback.searchParams.get("code")! }) });
  same(noVerifier.status, 400, "redeeming a code with no verifier");
  same(await noVerifier.json(), cardResponseJson("pkce-refused"), "the answer to no verifier");
  const spent = await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: callback.searchParams.get("code")! }) });
  same((await spent.json()).error_description, "Code not valid", "the same code with the right verifier, after a failed try");
  callback = await login();
  const wrongVerifier = await (await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: callback.searchParams.get("code")!, code_verifier: "x".repeat(43) }) })).json();
  same(wrongVerifier.error_description, "PKCE verification failed: Code mismatch", "a wrong verifier");
  const noChallenge = await signIn({ response_type: "code", client_id: "web", redirect_uri: params.redirect_uri, scope: "openid", state: "s" }, "alice", "correct-horse");
  same(new URL(noChallenge.location ?? "https://x/").searchParams.get("error"), "invalid_request", "an authorize request with no code_challenge");

  // The token request, as the card shows it.
  callback = await login();
  const redeemed = await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: callback.searchParams.get("code")! }) });
  const tokens = await redeemed.json();
  same(redeemed.status, 200, "the token request");
  const shownTokens = json("token-response");
  same(Object.keys(tokens), Object.keys(shownTokens), "the token response's fields");
  shows(lifetimes(tokens, shownTokens), shownTokens, ["expires_in", "refresh_expires_in", "token_type", "not-before-policy"], "the token response");
  // Keycloak lists granted scopes in no fixed order.
  const scopes = (scope: string) => sorted(scope.split(" "));
  same(scopes(tokens.scope), scopes(shownTokens.scope), "the token response's scope");
  for (const key of ["access_token", "refresh_token", "id_token"]) {
    ok(tokens[key]?.startsWith(shownTokens[key].replace(/\.\.\.$/, "")), `the ${key} starts as the card shows it`);
  }
  same(tokens.session_state, callback.searchParams.get("session_state"), "session_state matches the callback's");
  // The tokens the other cards cut short start the same way.
  for (const id of ["401-bad-token", "userinfo", "create-realm"]) ok(tokens.access_token.startsWith(header(id, "Authorization")!.replace(/^Bearer /, "").replace(/\.\.\.$/, "")), `${id}'s token starts like a real access token`);

  // The access token, its header and payload.
  const [accessHeader, access] = decode(tokens.access_token);
  same(Object.keys(accessHeader), Object.keys(json("header")), "the access token header's fields");
  same([accessHeader.alg, accessHeader.typ], [json("header").alg, json("header").typ], "the access token's alg and typ");
  const shownPayload = json("payload");
  shows(access, shownPayload, ["iss", "aud", "typ", "azp", "preferred_username"], "the access token");
  same(scopes(access.scope), scopes(shownPayload.scope), "the access token's scope");
  same(sorted(access.realm_access.roles), sorted(shownPayload.realm_access.roles), "the access token's realm roles");
  same(access.realm_access, json("roles").realm_access, "the roles card's realm_access");
  same({ account: { roles: sorted(access.resource_access.account.roles) } }, { account: { roles: sorted(json("roles").resource_access.account.roles) } }, "the roles card's resource_access");
  ok(/^[0-9a-f-]{36}$/.test(access.sub), `sub is a UUID: ${access.sub}`);

  // The ID token.
  const [, id] = decode(tokens.id_token);
  const shownId = json("id-token");
  shows(id, shownId, ["iss", "aud", "typ", "azp", "nonce", "name", "preferred_username", "email"], "the ID token");
  ok(!("realm_access" in id), "the ID token has no realm_access");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tokens.access_token)));
  same(id.at_hash, Buffer.from(digest.subarray(0, 16)).toString("base64url"), "at_hash is the left half of the access token's SHA-256");
  same(id.sid, tokens.session_state, "the ID token's sid");

  // UserInfo, as the card shows it.
  const info = await fetch(`${KC}/realms/acme/protocol/openid-connect/userinfo`, { headers: { authorization: `Bearer ${tokens.access_token}` } });
  same(info.headers.get("content-type"), "application/json", "userinfo's Content-Type");
  const shownInfo = cardResponseJson("userinfo");
  const realInfo = await info.json();
  same(Object.keys(realInfo), Object.keys(shownInfo), "userinfo's fields");
  same({ ...realInfo, sub: "" }, { ...shownInfo, sub: "" }, "userinfo's values");

  // The JWKS, and the validation cards against a real token.
  const jwks = await (await fetch(`${KC}/realms/acme/protocol/openid-connect/certs`)).json();
  const shownJwks = json("jwks").keys;
  const keyShape = (keys: any[]) => keys.map((k) => [k.kty, k.alg, k.use, k.e].join(" ")).sort();
  same(keyShape(jwks.keys), keyShape(shownJwks), "the realm's keys");
  for (const key of jwks.keys) ok(["x5c", "x5t", "x5t#S256"].every((f) => f in key), `key ${key.kid} carries x5c and its thumbprints`);
  const { verifySignature, checkClaims } = await runCards(bank, ["decode-jwt", "forged", "verify-signature", "check-claims"], ["verifySignature", "checkClaims"]);
  const verified = await verifySignature(tokens.access_token, jwks).catch((e: Error) => e);
  ok(!(verified instanceof Error), `verifySignature on a real Keycloak token: ${verified}`);
  ok(checkClaims(verified, { iss: ISSUER, aud: "account" }), "checkClaims accepts it for aud account");
  let refused = "";
  try {
    checkClaims(verified, { iss: ISSUER, aud: "invoices-api" });
  } catch (e) {
    refused = String(e);
  }
  ok(refused.includes("not for this audience"), "checkClaims refuses it for invoices-api");
  const flipped = tokens.access_token.slice(0, -6) + (tokens.access_token.endsWith("AAAAAA") ? "BBBBBB" : "AAAAAA");
  ok((await verifySignature(flipped, jwks).catch((e: Error) => e)) instanceof Error, "verifySignature refuses a tampered real token");
  same((await fetch(tokenUrl, { method: "POST", body: form({ grant_type: "refresh_token", client_id: "web", refresh_token: tokens.refresh_token }) })).status, 200, "the refresh token gets new tokens");

  // Replaying the code ends the session (lesson 2's check), and the rejected-token card's answer.
  const replay = await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: callback.searchParams.get("code")! }) });
  same([replay.status, (await replay.json()).error_description], [400, "Code not valid"], "a replayed code");
  const after = await fetch(`${KC}/realms/acme/protocol/openid-connect/userinfo`, { headers: { authorization: `Bearer ${tokens.access_token}` } });
  same(after.status, 401, "the first tokens after a replay");
  same(after.headers.get("www-authenticate"), header("401-bad-token", "WWW-Authenticate"), "the rejected token's challenge");

  // No openid scope, no ID token (lesson 4's check).
  callback = await login({ scope: "profile" });
  const plain = await (await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: callback.searchParams.get("code")! }) })).json();
  ok(plain.access_token && !("id_token" in plain), `scope=profile gives no id_token: ${Object.keys(plain)}`);

  // An unregistered redirect URI (the clients card's warning).
  const badRedirect = await fetch(`${KC}/realms/acme/protocol/openid-connect/auth?${form({ ...params, redirect_uri: "https://evil.test/callback" })}`, { redirect: "manual" });
  same(badRedirect.status, 400, "an unregistered redirect_uri");
  ok((await badRedirect.text()).includes("Invalid parameter: redirect_uri"), "Keycloak's page says Invalid parameter: redirect_uri");

  // Client credentials: the card's exact request.
  const ccCard = card("client-credentials").code;
  const ccRequest = () =>
    fetch(tokenUrl, {
      method: "POST",
      headers: { authorization: header("client-credentials", "Authorization")!, "content-type": header("client-credentials", "Content-Type")! },
      body: ccCard[ccCard.indexOf("") + 1],
    });
  const cc = await ccRequest();
  same(cc.headers.get("content-type"), "application/json", "the client credentials response's Content-Type");
  const ccTokens = await cc.json();
  const shownCc = cardResponseJson("client-credentials");
  same(Object.keys(ccTokens), Object.keys(shownCc), "the client credentials response's fields");
  same({ ...lifetimes(ccTokens, shownCc), access_token: "", scope: scopes(ccTokens.scope ?? "") }, { ...shownCc, access_token: "", scope: scopes(shownCc.scope) }, "the client credentials response");
  const introspect = (token: string) =>
    fetch(`${tokenUrl}/introspect`, { method: "POST", headers: { authorization: header("introspection", "Authorization")! }, body: form({ token }) }).then((r) => r.json());
  same(await introspect(ccTokens.access_token), { active: false }, "introspecting before the audience mapper");
  await Bun.sleep(300);
  ok(readFileSync(KC_LOG, "utf8").includes("Client 'invoices-api' is not in the token audience"), "Keycloak's log says the client isn't in the audience");

  // The audience mapper card, then the introspection card.
  const [worker] = await (await api("/acme/clients?clientId=billing-worker")).json();
  same((await api(`/acme/clients/${worker.id}/protocol-mappers/models`, "POST", json("audience-mapper"))).status, 201, "posting the audience mapper");
  const mapped = await (await ccRequest()).json();
  same(decode(mapped.access_token)[1].aud, ["invoices-api", "account"], "aud with the mapper");
  shows(await introspect(mapped.access_token), cardResponseJson("introspection"), ["iss", "aud", "azp", "preferred_username", "client_id", "token_type", "active"], "introspection");

  // SAML: a client, the card's AuthnRequest through the card's redirect binding code, and the response.
  section = "keycloak saml";
  const authn = card("authn-request").code.join("\n");
  const sp = authn.match(/<saml:Issuer>([^<]+)</)![1];
  const acs = authn.match(/AssertionConsumerServiceURL="([^"]+)"/)![1];
  same((await api("/acme/clients", "POST", { clientId: sp, protocol: "saml", redirectUris: [acs], attributes: { "saml.client.signature": "false", saml_assertion_consumer_url_post: acs, saml_name_id_format: "email" } })).status, 201, "creating the SAML client");
  const descriptor = await (await fetch(`${KC}/realms/acme/protocol/saml/descriptor`)).text();
  ok(descriptor.includes('WantAuthnRequestsSigned="true"'), "the IdP metadata asks for signed requests");
  const { deflateRawSync } = await import("node:zlib");
  const { samlRedirectUrl } = await runCards(bank, ["redirect-binding"], ["samlRedirectUrl"], { deflateRawSync });
  const destination = authn.match(/Destination="([^"]+)"/)![1];
  let r = await fetch(local(samlRedirectUrl(destination, authn, "/pages/home")), { redirect: "manual" });
  same(r.status, 200, "the AuthnRequest gets Keycloak's sign-in form");
  const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const action = (await r.text()).match(/action="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  r = await fetch(local(action ?? `${KC}/`), { method: "POST", redirect: "manual", headers: { cookie }, body: form({ username: "alice", password: "correct-horse", credentialId: "" }) });
  const posted = await r.text();
  ok(posted.includes(`action="${acs}"`), "the response is posted to the ACS URL");
  same(posted.match(/name="RelayState" value="([^"]+)"/)?.[1], "/pages/home", "RelayState comes back");
  const xml = Buffer.from(posted.match(/name="SAMLResponse" value="([^"]+)"/)?.[1] ?? "", "base64").toString();
  ok(xml.startsWith("<samlp:Response"), "the SAMLResponse is base64 XML, not deflated");
  const shownXml = card("assertion").code.join("\n");
  const responseId = xml.match(/<samlp:Response[^>]* ID="([^"]+)"/)?.[1];
  same(xml.match(/<samlp:Response[^>]* InResponseTo="([^"]+)"/)?.[1], authn.match(/ ID="([^"]+)"/)![1], "InResponseTo");
  same(xml.match(/<dsig:Reference URI="([^"]+)"/g), [`<dsig:Reference URI="#${responseId}"`], "one signature, over the whole Response");
  ok(!/<saml:Assertion[\s\S]*<dsig:Signature[\s\S]*<\/saml:Assertion>/.test(xml), "no signature inside the Assertion");
  for (const fixed of [
    `Destination="${acs}"`,
    `<saml:Issuer>${ISSUER}</saml:Issuer>`,
    '<samlp:StatusCode Value="urn:oasis:names:tc:SAML:2.0:status:Success"/>',
    '<saml:NameID Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress">alice@acme.test</saml:NameID>',
    '<saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer">',
    `Recipient="${acs}"`,
    `<saml:AudienceRestriction><saml:Audience>${sp}</saml:Audience></saml:AudienceRestriction>`,
  ]) {
    ok(xml.includes(fixed), `the real response has ${fixed}`);
    ok(shownXml.includes(fixed), `the card has ${fixed}`);
  }
  ok(/<saml:Attribute Name="Role"[^>]*><saml:AttributeValue[^>]*>auditor<\/saml:AttributeValue>/.test(xml), "a Role attribute carries auditor");
  for (const element of ["SubjectConfirmationData", "Conditions", "AttributeStatement", "AuthnStatement"]) ok(xml.includes(`<saml:${element} `) || xml.includes(`<saml:${element}>`), `the response has saml:${element}`);
  for (const attr of ["NotBefore", "NotOnOrAfter", "IssueInstant"]) ok(xml.includes(`${attr}="`), `the response has ${attr}`);

  // LDAP federation with the card's settings, then Bob signs in through OIDC.
  section = "keycloak ldap";
  if (!ldapUp) return skip("keycloak ldap federation", "slapd isn't running");
  const federation = json("federation");
  federation.parentId = realm.id;
  federation.config.connectionUrl = [LDAP_URL];
  same((await api("/acme/components", "POST", federation)).status, 201, "posting the LDAP federation component");
  const bad = await signIn(params, "bob", "nope");
  ok(bad.location === null && bad.page.includes("Invalid username or password"), "Bob with a wrong password stays on the form");
  const bob = await signIn(params, "bob", "hunter22");
  const code = new URL(bob.location ?? "https://x/").searchParams.get("code");
  ok(code, `Bob signs in with his directory password: ${bob.location}`);
  const bobTokens = await (await fetch(tokenUrl, { method: "POST", body: cardForm("token-request", { code: code ?? "" }) })).json();
  const bobAccess = bobTokens.access_token ? decode(bobTokens.access_token)[1] : {};
  same([bobAccess.preferred_username, bobAccess.email], ["bob", "bob@acme.test"], "Bob's token");
  const [bobUser] = await (await api("/acme/users?username=bob&exact=true")).json();
  same(bobUser?.attributes?.LDAP_ENTRY_DN, ["uid=bob,ou=people,dc=acme,dc=test"], "Bob's Keycloak user links his directory entry");

  // Keycloak accepts a Kerberos user federation (lesson 12's intro).
  const kerberos = { name: "corp-kerberos", providerId: "kerberos", providerType: "org.keycloak.storage.UserStorageProvider", parentId: realm.id, config: { kerberosRealm: ["ACME.TEST"], serverPrincipal: ["HTTP/sso.acme.test@ACME.TEST"], keyTab: [join(KRB, "http.keytab")], allowPasswordAuthentication: ["false"], enabled: ["true"] } };
  same((await api("/acme/components", "POST", kerberos)).status, 201, "a Kerberos user federation");
}

// --- run ---------------------------------------------------------------------

process.on("exit", () => {
  for (const proc of running) proc.kill();
  if (existsSync(join(LDAP, "slapd.pid"))) {
    try {
      process.kill(Number(readFileSync(join(LDAP, "slapd.pid"), "utf8")));
    } catch {}
  }
  rmSync(WORK, { recursive: true, force: true });
});

const missing = (tools: string[]) => tools.filter((tool) => !has(tool) && !existsSync(`/usr/sbin/${tool}`));

const gssapi = (await sh([PYTHON, "-I", "-c", "import gssapi"])).code === 0;
const krbTools = missing(["kdb5_util", "kadmin.local", "krb5kdc", "kinit", "klist", "kvno", "kdestroy"]);
let krbUp = false;
if (krbTools.length) skip("kerberos", `${krbTools.join(", ")} not installed`);
else {
  try {
    await startKdc();
    krbUp = true;
    await checkKerberos();
  } catch (e) {
    problems.push(`kerberos: ${e}`);
  }
}
if (!krbUp) skip("spnego", "no Kerberos realm");
else if (!gssapi) skip("spnego", `${PYTHON} can't import gssapi (pip install gssapi)`);
else if (!(await sh(["curl", "-V"])).out.includes("SPNEGO")) skip("spnego", "this curl has no SPNEGO");
else {
  try {
    await checkSpnego();
  } catch (e) {
    problems.push(`spnego: ${e}`);
  }
}

const ldapTools = missing(["slapd", "slappasswd", "ldapadd", "ldapsearch", "ldapwhoami"]);
let ldapUp = false;
if (ldapTools.length) skip("ldap", `${ldapTools.join(", ")} not installed`);
else {
  try {
    await startLdap();
    ldapUp = true;
    await checkLdap();
  } catch (e) {
    problems.push(`ldap: ${e}`);
  }
}

if (!has("java")) skip("keycloak", "java isn't installed");
else {
  try {
    const home = await keycloakHome();
    await startKeycloak(home!);
    await checkKeycloak(ldapUp);
  } catch (e) {
    problems.push(`keycloak: ${e}`);
    if (existsSync(KC_LOG)) console.error(readFileSync(KC_LOG, "utf8").split("\n").slice(-40).join("\n"));
  }
}

if (skipped.length) console.warn(`skipped: ${skipped.join("; ")}`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"} in content/lessons/auth.json:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`verify: ${checked} checks of the auth lessons against Keycloak ${KEYCLOAK_VERSION}, MIT Kerberos, OpenLDAP and SPNEGO passed`);
process.exit(0);
