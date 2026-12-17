// Holds the hosting lessons (content/lessons/hosting.json) to their dated
// prices (content/lessons/hosting/prices.json, each with the page it came
// from) and to their own arithmetic:
//
//   - every price object a TypeScript card defines is the one in prices.json;
//   - every result a card states in a comment (`lambdaBill(...); // 93.73`)
//     is what running the card gives;
//   - every dollar or euro figure anywhere in the lessons is a price in
//     prices.json, a result a card states, or one of the example amounts
//     below; so a price can't change in one place and not another;
//   - every card that says when its prices were checked says the date in
//     prices.json.
//
// The examples that need real tools (Docker, Vite, Miniflare with D1, git,
// named-checkzone) are in content/lessons/verify-hosting.ts, CI's
// `check (lessons)`, which also fails a pull request once the prices are more
// than 90 days old. Here a stale date is only a warning.

import { describe, expect, test } from "bun:test";
import { cardIn } from "./cards.ts";
import { topicLessons } from "./lessons.ts";
import PRICES from "./hosting/prices.json";

const bank = topicLessons("hosting")!;
const card = (id: string) => cardIn(bank, id);
const prices = PRICES as any;

/** Amounts in the lessons that are examples, not prices, and where they come from. */
const EXAMPLE_AMOUNTS: Record<string, { amount: number; card: string; shows: string }> = {
  "the hard limit in the Railway command": { amount: 125, card: "railway-limit", shows: "--hard 125" },
  "an example AWS budget": { amount: 50, card: "", shows: "" },
};

const MAX_AGE_DAYS = 90;
const transpiler = new Bun.Transpiler({ loader: "ts" });

/** Runs cards in one scope; returns the bindings named and every stated result. */
function run(ids: string[], names: string[]) {
  const stated: { expr: string; expected: unknown }[] = [];
  const lines: string[] = [];
  for (const line of ids.flatMap((id) => card(id).code)) {
    const m = /^(?!const |let |function |\/\/|\s)(.+?);\s*\/\/\s*(.+)$/.exec(line);
    if (!m) {
      lines.push(line);
      continue;
    }
    let expected: unknown;
    try {
      expected = JSON.parse(m[2]);
    } catch {
      throw new Error(`card line states something that isn't a value: ${line}`);
    }
    lines.push(`__stated.push(${m[1]});`);
    stated.push({ expr: m[1], expected });
  }
  const js = transpiler.transformSync(lines.join("\n"));
  const out = new Function("__stated", `${js}\nreturn { ${names.join(", ")} };`);
  const got: unknown[] = [];
  const bindings = out(got);
  return { bindings, results: stated.map((s, i) => ({ ...s, actual: got[i] })) };
}

/** A price group without its source. */
function group(path: string): Record<string, number> {
  const g = path.split(".").reduce((o, k) => o?.[k], prices);
  if (!g) throw new Error(`no ${path} in prices.json`);
  const { source: _source, ...values } = g;
  return values;
}

/** Every key the card's object has, with the value prices.json has. */
function sameAs(shown: Record<string, number>, path: string) {
  const want = group(path);
  for (const [key, value] of Object.entries(shown)) {
    expect(Object.hasOwn(want, key), `${path}.${key} isn't in prices.json`).toBe(true);
    expect(value, `${path}.${key}`).toBe(want[key]);
  }
}

const RUNS: { ids: string[]; names: string[]; prices: (b: any) => void }[] = [
  {
    ids: ["netlify-credits"],
    names: ["netlify"],
    prices: (b) => sameAs(b.netlify, "netlify.credits"),
  },
  {
    ids: ["wall-clock-vs-cpu", "front-page-month"],
    names: ["lambda", "workers"],
    prices: (b) => {
      sameAs(b.lambda, "aws.lambda");
      sameAs(b.workers, "cloudflare.workers");
    },
  },
  {
    ids: ["paas-prices"],
    names: ["alwaysOn"],
    prices: (b) => {
      expect(b.alwaysOn).toEqual({
        fly: prices.fly.machine.monthly,
        digitalocean: prices.digitalocean.appPlatform.monthly,
        render: prices.render.instance.monthly,
        heroku: prices.heroku.basic.monthly,
        railway: prices.railway.hobby.monthly,
      });
      expect(prices.railway.hobby.includedUsage).toBe(prices.railway.hobby.monthly);
    },
  },
  {
    ids: ["scale-to-zero-bill"],
    names: ["cloudRun", "containerApps"],
    prices: (b) => {
      sameAs(b.cloudRun, "gcp.cloudRun");
      sameAs(b.containerApps, "azure.containerApps");
    },
  },
  {
    ids: ["busy-cpu-month"],
    names: ["perCpuSecond", "MONTH_SECONDS"],
    prices: (b) => {
      expect(b.perCpuSecond.workers).toBeCloseTo((prices.cloudflare.workers.perMillionCpuMs / 1e6) * 1000, 15);
      expect(b.perCpuSecond.railway).toBe(prices.railway.usage.perVcpuSecond);
      expect(b.perCpuSecond.cloudRun).toBe(prices.gcp.cloudRun.perVcpuSecond);
      // Railway's per-second price is its "$20 per vCPU a month", to the cent.
      expect(Math.round(b.perCpuSecond.railway * b.MONTH_SECONDS)).toBe(prices.railway.usage.perVcpuMonth);
    },
  },
  {
    ids: ["egress-bill"],
    names: ["egress"],
    prices: (b) => {
      sameAs(b.egress.cloudflare, "cloudflare.egress");
      sameAs(b.egress.aws, "aws.egress");
      sameAs(b.egress.fly, "fly.egress");
      sameAs(b.egress.railway, "railway.egress");
      sameAs(b.egress.render, "render.egress");
    },
  },
  {
    ids: ["rows-read-bill"],
    names: ["d1"],
    prices: (b) => sameAs(b.d1, "cloudflare.d1"),
  },
  {
    ids: ["own-server"],
    names: ["servers"],
    prices: (b) => {
      sameAs(b.servers.digitaloceanDroplet, "digitalocean.droplet");
      sameAs(b.servers.lightsail, "aws.lightsail");
      sameAs(b.servers.hetzner, "hetzner.cloud");
    },
  },
];

const ran = RUNS.map((r) => ({ ...r, ...run(r.ids, r.names) }));

describe("hosting lessons: prices", () => {
  test("every price in prices.json has its source", () => {
    const walk = (node: any, path: string) => {
      if ("source" in node) {
        expect(node.source, path).toMatch(/^https:\/\//);
        for (const [key, value] of Object.entries(node)) {
          if (key !== "source") expect(typeof value, `${path}.${key}`).toBe("number");
        }
        return;
      }
      for (const [key, child] of Object.entries(node)) walk(child, path ? `${path}.${key}` : key);
    };
    const { checked: _c, about: _a, ...providers } = prices;
    walk(providers, "");
  });

  test("the prices say when they were checked", () => {
    expect(prices.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const age = (Date.now() - Date.parse(`${prices.checked}T00:00:00Z`)) / 86_400_000;
    expect(age, "checked is in the future").toBeGreaterThan(-1);
    if (age > MAX_AGE_DAYS) {
      const say = `content/lessons/hosting/prices.json was checked ${Math.floor(age)} days ago: recheck its sources`;
      console.warn(process.env.CI ? `::warning::${say}` : say);
    }
  });

  test("each card that dates its prices says the checked date", () => {
    const day = new Date(`${prices.checked}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    const dated = bank.lessons.flatMap((l) => l.cards).filter((c) => c.code.some((line) => /Checked \d/.test(line)));
    expect(dated.length).toBeGreaterThanOrEqual(RUNS.length);
    for (const c of dated) expect(c.code.join("\n"), c.id).toContain(`Checked ${day}: content/lessons/hosting/prices.json`);
    // Every card a run checks prices for is dated.
    for (const r of RUNS) expect(card(r.ids[0]).code.join("\n"), r.ids[0]).toContain(`Checked ${day}`);
  });

  for (const r of ran) {
    test(`${r.ids.join(" + ")}: its prices are prices.json's`, () => r.prices(r.bindings));
  }
});

describe("hosting lessons: stated results", () => {
  for (const r of ran) {
    for (const s of r.results) {
      test(`${s.expr} is ${JSON.stringify(s.expected)}`, () => expect(s.actual).toEqual(s.expected));
    }
  }
});

describe("hosting lessons: every amount is a price or a result", () => {
  const known = new Set<number>();
  const addNumbers = (v: unknown) => {
    if (typeof v === "number") known.add(v);
    else if (v && typeof v === "object") for (const x of Object.values(v)) addNumbers(x);
  };
  addNumbers(prices);
  for (const r of ran) for (const s of r.results) addNumbers(s.expected);
  for (const e of Object.values(EXAMPLE_AMOUNTS)) known.add(e.amount);

  test("example amounts are where they say", () => {
    for (const [what, e] of Object.entries(EXAMPLE_AMOUNTS)) {
      if (e.card) expect(card(e.card).code.join("\n"), what).toContain(e.shows);
    }
  });

  const texts: { where: string; text: string }[] = [];
  for (const lesson of bank.lessons) {
    texts.push({ where: lesson.slug, text: [lesson.title, lesson.summary, lesson.intro].join(" ") });
    for (const c of lesson.cards) texts.push({ where: `${lesson.slug}/${c.id}`, text: [c.title, c.insight, c.warning ?? "", ...c.code].join("\n") });
    lesson.checks.forEach((q, i) =>
      texts.push({ where: `${lesson.slug}/check ${i + 1}`, text: [q.prompt, q.hint, q.explanation, ...q.options, ...(q.code ?? [])].join("\n") }),
    );
  }
  texts.push({ where: "intro and specNote", text: `${bank.intro} ${bank.specNote}` });

  test("there are amounts to check", () => {
    expect(texts.map((t) => t.text.match(/[$€]\d/g)?.length ?? 0).reduce((a, b) => a + b)).toBeGreaterThan(40);
  });

  for (const { where, text } of texts) {
    const amounts = [...text.matchAll(/[$€](\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
    if (amounts.length === 0) continue;
    test(`${where}: every amount is known`, () => {
      for (const a of amounts) expect(known.has(a), `${where} says ${a}, which is no price in prices.json and no stated result`).toBe(true);
    });
  }
});
