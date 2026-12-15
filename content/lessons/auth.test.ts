// Holds the enterprise auth and SSO lessons (content/lessons/auth.json) to
// the real thing, wherever that needs no server: every TypeScript card is
// run and the results it states are checked (JWTs signed and verified with
// Web Crypto, PKCE against RFC 7636's own example, LDAP filter escaping, the
// SAML redirect binding inflated back), the shell pipeline for the PKCE
// example runs in bash with openssl, the XML cards parse, the Python card
// compiles, and the values the cards share agree with one another.
//
// What needs a server (Keycloak, an MIT Kerberos KDC, OpenLDAP, SPNEGO with
// curl and python-gssapi) is in content/lessons/verify.ts, its own CI job.

import { describe, expect, test } from "bun:test";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { cardIn, runCards } from "./cards.ts";
import { topicLessons } from "./lessons.ts";
import { SHORT_LEVELS } from "../shorts/levels.ts";

const bank = topicLessons("auth")!;
const lessons = bank?.lessons ?? [];
const cards = lessons.flatMap((lesson) => lesson.cards.map((card) => ({ lesson: lesson.slug, card })));

const card = (id: string) => cardIn(bank, id);
const run = <T = any>(ids: string[], names: string[], globals: Record<string, unknown> = {}) => runCards<T>(bank, ids, names, globals);

const b64url = (bytes: Uint8Array | ArrayBuffer) => Buffer.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).toString("base64url");
const b64json = (value: unknown) => b64url(new TextEncoder().encode(JSON.stringify(value)));

/** A real RS256 key pair with its public JWK, as a Keycloak realm publishes it. */
async function realmKey(kid: string) {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid, alg: "RS256", use: "sig" };
  delete (jwk as any).key_ops;
  delete (jwk as any).ext;
  const sign = async (payload: object, header: object = { alg: "RS256", typ: "JWT", kid }) => {
    const input = `${b64json(header)}.${b64json(payload)}`;
    const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(input));
    return `${input}.${b64url(sig)}`;
  };
  return { jwk, sign };
}

/** The query of a folded HTTP request line (lesson 2's authorize request). */
function foldedQuery(id: string): URLSearchParams {
  const lines = card(id).code;
  const end = lines.findIndex((line) => line.startsWith("Host:"));
  const target = lines.slice(0, end).map((line) => line.trim()).join("").replace(/^GET /, "").replace(/ HTTP\/1\.1$/, "");
  return new URL(target, "https://sso.acme.test").searchParams;
}

/** The form body of an HTTP card: the line after the first blank one. */
function formBody(id: string): URLSearchParams {
  const lines = card(id).code;
  return new URLSearchParams(lines[lines.indexOf("") + 1]);
}

const RFC7636 = { verifier: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM" };
const ISSUER = "https://sso.acme.test/realms/acme";

describe("auth lessons: shape", () => {
  test("twelve lessons, beginner to advanced, every slug and card id unique", () => {
    expect(lessons.length).toBe(12);
    const order = lessons.map((lesson) => SHORT_LEVELS.indexOf(lesson.level));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(lessons.map((l) => l.slug)).size).toBe(12);
    expect(new Set(cards.map((c) => c.card.id)).size).toBe(cards.length);
  });

  test("every XML card is well-formed XML", () => {
    const xml = cards.filter((c) => c.card.lang === "XML");
    expect(xml.length).toBeGreaterThan(0);
    for (const { card } of xml) {
      const proc = Bun.spawnSync(["python3", "-I", "-c", "import sys, xml.etree.ElementTree as ET; ET.fromstring(sys.stdin.read())"], {
        stdin: Buffer.from(card.code.join("\n")),
      });
      expect(proc.stderr.toString(), card.id).toBe("");
      expect(proc.exitCode, card.id).toBe(0);
    }
  });

  test("every Python card compiles", () => {
    const py = cards.filter((c) => c.card.lang === "Python");
    expect(py.length).toBeGreaterThan(0);
    for (const { card } of py) {
      const proc = Bun.spawnSync(["python3", "-I", "-c", "import sys; compile(sys.stdin.read(), 'card', 'exec')"], { stdin: Buffer.from(card.code.join("\n")) });
      expect(proc.stderr.toString(), card.id).toBe("");
    }
  });
});

describe("auth lessons: tokens", () => {
  test("decodeJwt reads a real RS256 token, UTF-8 names included", async () => {
    const { decodeJwt } = await run(["decode-jwt"], ["decodeJwt"]);
    const { sign } = await realmKey("k1");
    const token = await sign({ iss: ISSUER, sub: "u1", name: "Zoë Ng" });
    const { header, payload, signature } = decodeJwt(token);
    expect(header).toEqual({ alg: "RS256", typ: "JWT", kid: "k1" });
    expect(payload.name).toBe("Zoë Ng");
    expect(signature).toBe(token.split(".")[2]);
  });

  test("the forged token decodes to the roles the card says, with alg none", async () => {
    const { decodeJwt, forged } = await run(["decode-jwt", "forged"], ["decodeJwt", "forged"]);
    expect(forged.endsWith(".")).toBe(true);
    expect(decodeJwt(forged).header.alg).toBe("none");
    expect(decodeJwt(forged).payload.realm_access.roles).toEqual(["admin"]);
  });

  test("verifySignature and checkClaims accept a good token and refuse every bad one the lesson names", async () => {
    const { decodeJwt, forged, verifySignature, checkClaims } = await run(
      ["decode-jwt", "forged", "verify-signature", "check-claims"],
      ["decodeJwt", "forged", "verifySignature", "checkClaims"],
    );
    const good = await realmKey("sig-key");
    const other = await realmKey("other-key");
    const encKey = { ...(await realmKey("enc-key")).jwk, use: "enc", alg: "RSA-OAEP" };
    const jwks = { keys: [good.jwk, encKey] };
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: ISSUER, aud: ["invoices-api", "account"], sub: "u1", exp: now + 300, iat: now };
    const expect_ = { iss: ISSUER, aud: "invoices-api" };

    const token = await good.sign(claims);
    expect(checkClaims(await verifySignature(token, jwks), expect_)).toEqual(claims);

    const [h, , s] = token.split(".");
    const tampered = `${h}.${b64json({ ...claims, sub: "mallory" })}.${s}`;
    await expect(verifySignature(tampered, jwks)).rejects.toThrow("bad signature");
    await expect(verifySignature(forged, jwks)).rejects.toThrow("alg none not allowed");
    await expect(verifySignature(await other.sign(claims), jwks)).rejects.toThrow("unknown kid");
    // A kid that names the encryption key: the right kid, the wrong use.
    await expect(verifySignature(await good.sign(claims, { alg: "RS256", typ: "JWT", kid: "enc-key" }), jwks)).rejects.toThrow("unknown kid");
    // Algorithm confusion: an HS256 token keyed with the public key.
    const hmac = await crypto.subtle.importKey("raw", new TextEncoder().encode(JSON.stringify(good.jwk)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const hsInput = `${b64json({ alg: "HS256", typ: "JWT", kid: "sig-key" })}.${b64json(claims)}`;
    const hs = `${hsInput}.${b64url(await crypto.subtle.sign("HMAC", hmac, new TextEncoder().encode(hsInput)))}`;
    await expect(verifySignature(hs, jwks)).rejects.toThrow("alg HS256 not allowed");

    expect(() => checkClaims({ ...claims, iss: "https://sso.acme.test/realms/master" }, expect_)).toThrow("wrong issuer");
    expect(() => checkClaims({ ...claims, aud: "account" }, expect_)).toThrow("not for this audience");
    expect(checkClaims({ ...claims, aud: "invoices-api" }, expect_).aud).toBe("invoices-api");
    expect(() => checkClaims({ ...claims, exp: now - 61 }, expect_, now)).toThrow("expired");
    expect(checkClaims({ ...claims, exp: now - 59 }, expect_, now).sub).toBe("u1"); // within the leeway
    expect(() => checkClaims({ ...claims, exp: undefined }, expect_)).toThrow("expired");
    expect(() => checkClaims({ ...claims, nbf: now + 120 }, expect_, now)).toThrow("not yet valid");
    // The lesson's NumericDate gotcha: milliseconds read as seconds.
    expect(() => checkClaims(claims, expect_, Date.now())).toThrow("expired");
    expect(decodeJwt(token).payload).toEqual(claims);
  });

  test("the API guard answers 401 with a challenge, 403, or lets the request through", async () => {
    const { guard } = await run(["api-guard"], ["guard"]);
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const who = req.headers.get("x-test");
        const claims = who === "none" ? null : { sub: "u1", realm_access: { roles: who === "auditor" ? ["auditor"] : ["default-roles-acme"] } };
        return guard(claims, "auditor") ?? new Response("invoices");
      },
    });
    try {
      const ask = (who: string) => fetch(server.url, { headers: { "x-test": who } });
      const none = await ask("none");
      expect(none.status).toBe(401);
      expect(none.headers.get("www-authenticate")).toBe('Bearer realm="acme"');
      expect((await ask("user")).status).toBe(403);
      const ok = await ask("auditor");
      expect(ok.status).toBe(200);
      expect(await ok.text()).toBe("invoices");
    } finally {
      server.stop(true);
    }
  });
});

describe("auth lessons: the code flow", () => {
  test("pkceChallenge gives RFC 7636's own example, and a fresh verifier is 43 characters", async () => {
    const { pkceChallenge, verifier, challenge } = await run(["make-pkce"], ["pkceChallenge", "verifier", "challenge"]);
    expect(await pkceChallenge(RFC7636.verifier)).toBe(RFC7636.challenge);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(challenge).toBe(await pkceChallenge(verifier));
  });

  test("the shell pipeline prints the challenge it shows", () => {
    const [command, output] = card("rfc-vector").code;
    const proc = Bun.spawnSync(["bash", "-c", command.replace(/^\$ /, "")]);
    expect(proc.stderr.toString()).toBe("");
    expect(proc.stdout.toString().trim()).toBe(output);
    expect(output).toBe(RFC7636.challenge);
  });

  test("the flow's cards agree: one challenge, its verifier, one code, one redirect URI", () => {
    const authorize = foldedQuery("authorize-request");
    expect(Object.fromEntries(authorize)).toEqual({
      response_type: "code",
      client_id: "web",
      redirect_uri: "https://app.acme.test/callback",
      scope: "openid profile",
      state: "af0ifjsldkj",
      nonce: "n-0S6_WzA2Mj",
      code_challenge: RFC7636.challenge,
      code_challenge_method: "S256",
    });
    const callback = new URL(card("callback").code[1].replace(/^Location: /, ""));
    expect([...callback.searchParams.keys()]).toEqual(["state", "session_state", "iss", "code"]);
    expect(callback.searchParams.get("state")).toBe("af0ifjsldkj");
    expect(callback.searchParams.get("iss")).toBe(ISSUER);
    const redeem = formBody("token-request");
    expect(Object.fromEntries(redeem)).toEqual({
      grant_type: "authorization_code",
      code: callback.searchParams.get("code"),
      redirect_uri: "https://app.acme.test/callback",
      client_id: "web",
      code_verifier: RFC7636.verifier,
    });
    const refused = formBody("pkce-refused");
    expect(refused.get("code_verifier")).toBeNull();
    expect(refused.get("code")).toBe(callback.searchParams.get("code"));
  });

  test("checkCallback returns the code, and refuses errors, a wrong state and a wrong issuer", async () => {
    const { checkCallback } = await run(["check-callback"], ["checkCallback"]);
    const callback = new URL(card("callback").code[1].replace(/^Location: /, ""));
    const saved = { state: "af0ifjsldkj", issuer: ISSUER };
    expect(checkCallback(callback, saved)).toBe(callback.searchParams.get("code"));
    expect(() => checkCallback(callback, { ...saved, state: "xyz" })).toThrow("state mismatch");
    expect(() => checkCallback(callback, { ...saved, issuer: "https://evil.test/realms/acme" })).toThrow("wrong issuer");
    const denied = new URL("https://app.acme.test/callback?error=invalid_request&state=af0ifjsldkj");
    expect(() => checkCallback(denied, saved)).toThrow("sign-in failed: invalid_request");
  });

  test("the Basic headers are the client ids and secrets the cards name", () => {
    const basic = (id: string) => card(id).code.find((line) => line.startsWith("Authorization: Basic "))!.replace("Authorization: Basic ", "");
    expect(atob(basic("client-credentials"))).toBe("billing-worker:s3cret");
    expect(atob(basic("introspection"))).toBe("invoices-api:inv0ices");
  });
});

describe("auth lessons: SAML, LDAP and SPNEGO", () => {
  test("samlRedirectUrl deflates, base64-encodes and URL-encodes the request, and it inflates back", async () => {
    const { samlRedirectUrl } = await run(["redirect-binding"], ["samlRedirectUrl"], { deflateRawSync });
    const xml = card("authn-request").code.join("\n");
    const url = new URL(samlRedirectUrl("https://sso.acme.test/realms/acme/protocol/saml", xml, "/pages/home"));
    expect(url.origin + url.pathname).toBe("https://sso.acme.test/realms/acme/protocol/saml");
    expect(url.searchParams.get("RelayState")).toBe("/pages/home");
    const raw = Buffer.from(url.searchParams.get("SAMLRequest")!, "base64");
    expect(raw[0]).not.toBe(0x78); // raw DEFLATE: no zlib header
    expect(inflateRawSync(raw).toString()).toBe(xml);
  });

  test("the SAML cards agree: one request ID, one SP, one ACS URL", () => {
    const request = card("authn-request").code.join("\n");
    const response = card("assertion").code.join("\n");
    const id = request.match(/ ID="([^"]+)"/)![1];
    expect(response.match(/InResponseTo="([^"]+)"/g)).toEqual([`InResponseTo="${id}"`, `InResponseTo="${id}"`]);
    expect(response).toContain("<saml:Audience>https://wiki.acme.test/saml</saml:Audience>");
    expect(request).toContain("<saml:Issuer>https://wiki.acme.test/saml</saml:Issuer>");
    expect(response).toContain('Recipient="https://wiki.acme.test/saml/acs"');
    expect(request).toContain('AssertionConsumerServiceURL="https://wiki.acme.test/saml/acs"');
    const responseId = response.match(/<samlp:Response[^>]* ID="([^"]+)"/)![1];
    expect(response).toContain(`Reference URI="#${responseId}"`);
  });

  test("escapeFilter writes \\, *, (, ) and NUL as RFC 4515 escapes, as its comments say", async () => {
    const { escapeFilter } = await run(["escape-filter"], ["escapeFilter"]);
    for (const line of card("escape-filter").code.filter((l) => l.startsWith("`"))) {
      const [, expr, shown] = line.match(/^`(.*)`;\s*\/\/ (.*)$/)!;
      const value = new Function("escapeFilter", `return \`${expr}\`;`)(escapeFilter);
      expect(value).toBe(shown);
    }
    expect(escapeFilter("a\\b\0")).toBe("a\\5cb\\00");
    expect(escapeFilter("bob")).toBe("bob");
  });

  test("Negotiate tokens start YII: 0x60 0x82, then the SPNEGO mechanism", () => {
    expect([...Buffer.from("YII", "base64")].slice(0, 2)).toEqual([0x60, 0x82]);
    const header = card("negotiate").code.find((line) => line.startsWith("Authorization: Negotiate "))!;
    const shown = header.replace("Authorization: Negotiate ", "").replace(/\.\.\.$/, "");
    const bytes = Buffer.from(shown.slice(0, shown.length - (shown.length % 4)), "base64");
    expect([...bytes.subarray(0, 2)]).toEqual([0x60, 0x82]);
    // OID 1.3.6.1.5.5.2 (SPNEGO), right after the two-byte length.
    expect([...bytes.subarray(4, 12)]).toEqual([0x06, 0x06, 0x2b, 0x06, 0x01, 0x05, 0x05, 0x02]);
    // ...and Kerberos 5 (1.2.840.113554.1.2.2) is the mechanism offered.
    expect(bytes.includes(Buffer.from([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x12, 0x01, 0x02, 0x02]))).toBe(true);
  });
});
