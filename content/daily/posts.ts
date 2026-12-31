// Writes a batch of YouTube quiz posts for the daily code review, one a day, straight from reviews.ts so the code and
// the answers can't be typed wrong:
//   bun content/daily/posts.ts 2026-12-31 14        # writes youtube/2026-12-31.md
// The explanation is the one in EXPLAIN, or failing that what the code returned and the review's own `why`.
import { join } from "node:path";
import { dateLabel, isoDay, publishedDay, reviewPath } from "./calendar.ts";
import { type Result, type Review, reviews } from "./reviews.ts";

/** Written for YouTube, by review ID: what it returned, then why, in plain words. */
const EXPLAIN: Record<string, string> = {
  pairs: "The first example returns 2, not 1. The join finds (1, 2), then finds (2, 1) and is just as pleased with itself. a.id < b.id keeps one of the two.",
  unicode: "size(\"A🚀\") returns 3, not 2. length counts UTF-16 units, and a rocket takes up two of them. [...name].length counts code points, so the rocket gets one seat like everybody else.",
  routing: "The code works. dict.get only uses its fallback when the key isn’t there. A stored 0 is there, so 0 is what you get. (It’s “or” that would have thrown it away.)",
  refunds: "(40), (40) returns 40, not 80. DISTINCT sees two refunds of the same amount and decides one of them never happened. Your accountant will not agree.",
  latency: "slowest([9, 100]) returns 9, not 100. sort() compares numbers as text unless you tell it not to, and “9” comes after “100” in the dictionary.",
  callbacks: "run([1, 2]) returns [2, 2], not [1, 2]. Every lambda looks up i when it runs, not when it’s made, and by then the loop has moved on to 2. lambda i=i: i makes each one write its number down.",
  priority: "(2, 0, 1) returns 1, not 0. AND goes before OR, so this counts team 1’s urgent tickets, or anyone’s overdue ones. You’ve just been paged for another team. Put brackets round the OR.",
  patch: "saved(200, 500) returns 500, not 200. The spread copies the outside of the object only, so both configs share one http inside. Changing the preview changed the real thing.",
  uploads: "clean(\"tmp_map\") returns \"ap\", not \"map\". lstrip doesn’t take a prefix. It takes a set of letters, and keeps eating t, m, p and _ until it meets one it doesn’t like. removeprefix has better table manners.",
  gaps: "(8), (NULL) returns 4, not 8. COALESCE turned “we don’t know” into “zero”, and dragged the average down with it. AVG already skips NULL if you leave it alone.",
  balance: "The code works. That little 0 at the end is why: it’s the answer for an account with nothing in it. Take it out and an empty list throws a TypeError.",
  mismatch: "match([1], [1, 2]) returns True, not False. zip stops when the shorter list runs out, so the extra record is never even looked at. It’s the marking scheme where you only grade the questions they answered. a == b checks the length too.",
  latest: "(7, 90), (8, 80) returns 8, not 7. MAX(id) finds the build that started last. The question was who finished last. Ask any marathon. ORDER BY done DESC LIMIT 1 looks at the clock instead of the bib number.",
  flags: "enabled(\"false\") returns true, not false. Boolean(\"false\") is true, because it’s a string with something in it, and that’s all Boolean checks. It didn’t read it. value === \"true\" does.",
};

const literal = (topic: Review["topic"], v: Result): string =>
  topic === "python" && (v === null || typeof v === "boolean") ? (v === null ? "None" : v ? "True" : "False") : v === null && topic === "sql" ? "NULL" : JSON.stringify(v).replace(/,(?=\S)/g, ", ");
const NAMES = { python: "Python", javascript: "JavaScript", sql: "SQLite" };
const day = (n: number) => new Date(`${isoDay(n)}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

export function post(n: number): string {
  const r = reviews[n % reviews.length], bad = r.tests.findIndex((t) => t.length === 3), name = NAMES[r.topic];
  const url = `https://dunderquest.com${reviewPath(n)}`;
  const answers = [...r.tests.map(([input, want]) => `${input} should return ${literal(r.topic, want)}`), "None. The code gets all three right."];
  const why = EXPLAIN[r.id] ?? (bad < 0 ? `The code works. ${r.why}` : `${r.tests[bad][0]} returns ${literal(r.topic, r.tests[bad][2]!)}, not ${literal(r.topic, r.tests[bad][1])}. ${r.why}`);
  for (const a of answers) if (a.length > 80) throw new Error(`${r.id}: an answer over 80 characters: ${a}`);
  if (why.length > 500) throw new Error(`${r.id}: an explanation over 500 characters`);
  const rows = r.topic === "sql" ? ` Each one lists the rows in ${r.table}.` : "";
  return `## ${day(n)}, ${dateLabel(n).replace(/, \d{4}$/, "")}: ${r.title} (${name})

Post:

\`\`\`text
Does this AI’s ${name} code work?

What it should do: ${r.task}

${r.code}

Which example does it get wrong?${rows}

Then choose the version that works and predict what it does next: ${url}
\`\`\`

Answers (the one marked ✓ is correct):

${answers.map((a, i) => `${i + 1}. \`${a}\`${i === (bad < 0 ? 3 : bad) ? " ✓" : ""}`).join("\n")}

Explanation:

\`\`\`text
${why}
\`\`\`
`;
}

if (import.meta.main) {
  const [from, count = "14"] = process.argv.slice(2), first = publishedDay(from ?? "", 1e6);
  if (first === null) throw new Error("say the first day, like 2026-12-31, and how many");
  const last = first + Number(count) - 1, short = (n: number) => dateLabel(n).replace(/, \d{4}$/, "");
  const text = `# YouTube quiz posts, ${dateLabel(first)} to ${dateLabel(last)}

One quiz post a day for the daily code review, written by \`content/daily/posts.ts\` from \`content/daily/reviews.ts\`, which \`site/pages/daily.test.ts\` runs for real. Each asks the review's first question and links to that day's page for the other two. To change one, change the review or its explanation there and run it again.

To schedule one: on YouTube, choose **Create → Create post → Quiz**. Paste the post, add the four answers, mark the correct one and paste the explanation. Then open the arrow beside **Post** and choose **Schedule post**: 9:00 AM Eastern on its day. Never earlier than midnight Eastern, because the page it links to doesn't open until then.

YouTube allows 4 answers of up to 80 characters and an explanation of up to 500. Subscribers can get one post notification every 3 days, so most of these are seen in feeds.

${Array.from({ length: Number(count) }, (_, i) => post(first + i)).join("\n")}`;
  const out = join(import.meta.dir, "youtube", `${from}.md`);
  await Bun.write(out, text);
  console.log(`${count} posts, ${short(first)} to ${short(last)}: ${out}`);
}
