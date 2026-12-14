// Holds the AI engineering lessons (content/lessons/ai.json) to the real
// thing: every TypeScript card that can run is run and its stated results
// checked, every JSON Schema goes through a real validator (Python's
// jsonschema, the reference implementation), and every Messages API body
// keeps the wire invariants the lessons teach (tool_result ids answer
// tool_use ids, strict schemas close every object, and so on).
//
// The validator is `python3` with jsonschema installed, or the Python named
// by JSONSCHEMA_PYTHON (CI installs one into a venv). In CI a missing
// validator fails the run; elsewhere those checks are skipped with a warning.

import { describe, expect, test } from "bun:test";
import { type LessonCard, topicLessons } from "./lessons.ts";
import { SHORT_LEVELS } from "../shorts/levels.ts";

const bank = topicLessons("ai")!;
const lessons = bank?.lessons ?? [];
const cards = lessons.flatMap((lesson) => lesson.cards.map((card) => ({ lesson: lesson.slug, card })));

function card(id: string): LessonCard {
  const hit = cards.find((c) => c.card.id === id);
  if (!hit) throw new Error(`no card "${id}" in content/lessons/ai.json`);
  return hit.card;
}

const json = (id: string) => JSON.parse(card(id).code.join("\n"));

/** The JSON body of an HTTP card: everything after the blank line. */
function httpBody(id: string): any {
  const lines = card(id).code;
  const blank = lines.indexOf("");
  expect(blank).toBeGreaterThan(0);
  return JSON.parse(lines.slice(blank + 1).join("\n"));
}

const transpiler = new Bun.Transpiler({ loader: "ts" });

/** Runs a TypeScript card with the given globals and returns the named bindings it defines. */
function run<T = any>(ids: string[], names: string[], globals: Record<string, unknown> = {}): T {
  // Drop the cards' example calls (`cosine([1, 0], [0, 1]); // 0`): the tests
  // below make the same calls and check the results, and some throw on purpose.
  const source = ids
    .flatMap((id) => card(id).code)
    .filter((line) => !/^[A-Za-z]\w*\(.*\);?\s*(\/\/.*)?$/.test(line))
    .join("\n");
  const js = transpiler.transformSync(source);
  const fn = new Function(...Object.keys(globals), `${js}\nreturn { ${names.join(", ")} };`);
  return fn(...Object.values(globals));
}

// --- JSON Schema, through a real validator -------------------------------

const PYTHON = process.env.JSONSCHEMA_PYTHON ?? "python3";
const VALIDATE = `
import json, sys
from jsonschema import Draft202012Validator
jobs = json.load(sys.stdin)
out = []
for job in jobs:
    Draft202012Validator.check_schema(job["schema"])
    v = Draft202012Validator(job["schema"])
    out.append([v.is_valid(i) for i in job["instances"]])
print(json.dumps(out))
`;

function haveValidator(): boolean {
  const probe = Bun.spawnSync([PYTHON, "-I", "-c", "import jsonschema"]);
  if (probe.exitCode === 0) return true;
  if (process.env.CI) throw new Error(`${PYTHON} can't import jsonschema: the AI lessons' schemas must be checked in CI`);
  console.warn(`skipping JSON Schema checks: ${PYTHON} can't import jsonschema (pip install jsonschema)`);
  return false;
}

function validate(jobs: { schema: unknown; instances: unknown[] }[]): boolean[][] {
  const proc = Bun.spawnSync([PYTHON, "-I", "-c", VALIDATE], { stdin: Buffer.from(JSON.stringify(jobs)) });
  if (proc.exitCode !== 0) throw new Error(proc.stderr.toString());
  return JSON.parse(proc.stdout.toString());
}

/** Keywords structured outputs don't enforce while generating (the lessons say to check them in code). */
const UNENFORCED = ["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength", "maxLength"];

function expectStrictCompatible(schema: any, where: string) {
  if (!schema || typeof schema !== "object") return;
  for (const key of UNENFORCED) expect(key in schema, `${where} uses ${key}`).toBe(false);
  if (schema.type === "object") {
    expect(schema.additionalProperties, `${where} needs additionalProperties: false`).toBe(false);
    expect(Array.isArray(schema.required), `${where} needs required`).toBe(true);
    for (const name of schema.required) expect(schema.properties, `${where}`).toHaveProperty(name);
  }
  for (const [name, sub] of Object.entries<any>(schema.properties ?? {})) expectStrictCompatible(sub, `${where}.${name}`);
  if (schema.items) expectStrictCompatible(schema.items, `${where}[]`);
}

/** Every schema a card shows: tool input_schemas, output formats, and bare schemas. */
function schemasIn(value: any, where: string, out: { where: string; schema: any }[] = []) {
  if (Array.isArray(value)) value.forEach((v, i) => schemasIn(v, `${where}[${i}]`, out));
  else if (value && typeof value === "object") {
    if (value.input_schema) out.push({ where: `${where}.input_schema`, schema: value.input_schema });
    if (value.type === "json_schema" && value.schema) out.push({ where: `${where}.schema`, schema: value.schema });
    for (const [k, v] of Object.entries(value)) if (k !== "input_schema" && k !== "schema") schemasIn(v, `${where}.${k}`, out);
  }
  return out;
}

describe("content/lessons/ai.json", () => {
  test("has 12 lessons, ordered beginner to advanced, in the AI engineering topic", () => {
    expect(bank).not.toBeNull();
    expect(lessons.length).toBe(12);
    const ranks = lessons.map((l) => SHORT_LEVELS.indexOf(l.level));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    expect(new Set(lessons.map((l) => l.level)).size).toBe(3);
  });

  test("every Messages API body names a current model and keeps the wire rules", () => {
    const bodies: { id: string; body: any }[] = [];
    for (const { card: c } of cards) {
      if (c.lang === "HTTP") {
        expect(c.code).toContain("anthropic-version: 2026-10-21");
        expect(c.code).toContain("Host: api.anthropic.com");
        bodies.push({ id: c.id, body: httpBody(c.id) });
      } else if (c.lang === "JSON") {
        const body = json(c.id);
        if (body && typeof body === "object" && "messages" in body) bodies.push({ id: c.id, body });
      }
    }
    expect(bodies.length).toBeGreaterThanOrEqual(8);
    for (const { id, body } of bodies) {
      expect(body.model, id).toBe("claude-opus-5-5");
      expect(body.messages?.[0]?.role, id).toBe("user");
      body.messages.forEach((m: any, i: number) => {
        if (i > 0) expect(m.role, `${id} message ${i}`).not.toBe(body.messages[i - 1].role);
      });
      if (!id.startsWith("count-tokens")) expect(typeof body.max_tokens, id).toBe("number");
      for (const tool of body.tools ?? []) {
        if (tool.type) continue; // server tools (code execution) have no schema
        expect(typeof tool.name).toBe("string");
        expect(typeof tool.description).toBe("string");
        expect(tool.input_schema.type).toBe("object");
      }
      // Lesson 6: citations and structured outputs can't be combined.
      const usesCitations = JSON.stringify(body.messages).includes('"citations"');
      if (usesCitations) expect(body.output_config?.format, id).toBeUndefined();
      // Lesson 4: Claude Opus 5.5 rejects forced tool choice.
      if (body.tool_choice) expect(["auto", "none"]).toContain(body.tool_choice.type);
    }
  });

  test("tool_result blocks answer the tool_use ids they follow, and parallel results share one message", () => {
    expect(json("tool-use-block").stop_reason).toBe("tool_use");
    const use = json("tool-use-block").content.find((b: any) => b.type === "tool_use");
    const result = json("tool-result-block");
    expect(result.role).toBe("user");
    expect(result.content[0].tool_use_id).toBe(use.id);
    expect(use.input).toEqual({ city: "Lisbon", unit: "celsius" });

    const parallel = json("parallel-results");
    expect(parallel.role).toBe("user");
    const ids = parallel.content.map((b: any) => b.tool_use_id);
    expect(parallel.content.every((b: any) => b.type === "tool_result")).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("strict tools and structured-output schemas close every object and avoid unenforced keywords", () => {
    expect(json("strict-tool").strict).toBe(true);
    expectStrictCompatible(json("strict-tool").input_schema, "strict-tool");
    expectStrictCompatible(json("output-format").output_config.format.schema, "output-format");
    expectStrictCompatible(json("model-grader").output_config.format.schema, "model-grader");
    expect(json("output-format").output_config.format.type).toBe("json_schema");
  });

  test("every schema is valid JSON Schema, and the lessons' verdicts match a real validator", () => {
    if (!haveValidator()) return;
    const all = cards.flatMap(({ card: c }) => {
      if (c.lang === "JSON") return schemasIn(json(c.id), c.id);
      if (c.lang === "HTTP") return schemasIn(httpBody(c.id), c.id);
      return [];
    });
    const weather = json("weather-schema");
    const orders = json("array-of-objects");
    all.push({ where: "weather-schema", schema: weather }, { where: "array-of-objects", schema: orders });
    expect(all.length).toBeGreaterThanOrEqual(7);

    const results = validate([
      ...all.map(({ schema }) => ({ schema, instances: [] })),
      // Lesson 3's card: only the first two pass.
      { schema: weather, instances: json("which-pass") },
      // Lesson 3's checks: "kelvin" isn't in the enum; {} passes without required.
      { schema: weather, instances: [{ city: "Porto", unit: "kelvin" }] },
      { schema: { type: "object", properties: weather.properties }, instances: [{}] },
      { schema: orders, instances: [{ items: [{ sku: "VALVE-60", qty: 2 }] }, { items: [{ sku: "VALVE-60" }] }] },
      // The tool_use input in lesson 4 matches the tool it calls.
      { schema: json("define-tool").tools[0].input_schema, instances: [json("tool-use-block").content[1].input] },
    ]);
    const verdicts = results.slice(all.length);
    expect(verdicts).toEqual([[true, true, false, false, false], [false], [true], [true, false], [true]]);
  });

  test("lesson 2's arithmetic: the cost function, the quiz's $6 and the 97,500-token agent run", () => {
    const { costUsd } = run(["cost"], ["costUsd"]);
    expect(costUsd({ input_tokens: 200_000, output_tokens: 10_000 })).toBe(1);
    expect(costUsd({ input_tokens: 1_000_000, output_tokens: 100_000 })).toBe(6);
    const quiz = lessons.find((l) => l.slug === "tokens-context-and-cost")!.checks[0];
    expect(quiz.options[quiz.answer]).toBe("$6.00");
    const { billedInput, history } = run(["agent-loop-growth"], ["billedInput", "history"]);
    expect(billedInput).toBe(97_500);
    expect(history).toBe(18_000); // after the 10th turn adds its 1,500
  });

  test("lesson 5's agent loop runs parallel tools, returns errors as results, and stops at the turn cap", async () => {
    const handlers = {
      get_weather: async ({ city }: { city: string }) => (city === "Lisbon" ? "19°C" : "16°C"),
      broken: async () => {
        throw new Error("upstream 503");
      },
    };
    const { runTool } = run(["run-tool"], ["runTool"], { handlers });
    expect(await runTool({ id: "t1", name: "nope", input: {} })).toEqual({
      type: "tool_result", tool_use_id: "t1", is_error: true, content: "Unknown tool: nope",
    });
    expect(await runTool({ id: "t2", name: "broken", input: {} })).toMatchObject({ tool_use_id: "t2", is_error: true, content: "Error: upstream 503" });

    const replies = [
      { stop_reason: "tool_use", content: [
        { type: "text", text: "Checking both." },
        { type: "tool_use", id: "toolu_a", name: "get_weather", input: { city: "Lisbon" } },
        { type: "tool_use", id: "toolu_b", name: "get_weather", input: { city: "Porto" } },
      ] },
      { stop_reason: "end_turn", content: [{ type: "text", text: "Lisbon is warmer." }] },
    ];
    const client = { messages: { create: async () => replies.shift() } };
    const { runAgent } = run(["loop"], ["runAgent"], { client, tools: [], runTool });
    const messages: any[] = [{ role: "user", content: "Which is warmer?" }];
    const final = await runAgent(messages);
    expect(final.stop_reason).toBe("end_turn");
    expect(messages.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant"]);
    expect(messages[2].content).toEqual([
      { type: "tool_result", tool_use_id: "toolu_a", content: "19°C" },
      { type: "tool_result", tool_use_id: "toolu_b", content: "16°C" },
    ]);

    const looping = { messages: { create: async () => ({ stop_reason: "tool_use", content: [] }) } };
    const capped = run(["loop"], ["runAgent"], { client: looping, tools: [], runTool }).runAgent;
    await expect(capped([{ role: "user", content: "hi" }], 3)).rejects.toThrow("Agent didn't finish in 3 turns");
  });

  test("lesson 6's parse guard refuses unfinished replies and checks what the schema can't", () => {
    const guard = (response: any) => run(["check-stop-reason"], ["order"], { response }).order;
    expect(guard({ stop_reason: "end_turn", content: [{ type: "text", text: '{"quantity":2}' }] })).toEqual({ quantity: 2 });
    expect(() => guard({ stop_reason: "max_tokens", content: [] })).toThrow("stop_reason was max_tokens");
    expect(() => guard({ stop_reason: "end_turn", content: [{ type: "text", text: '{"quantity":0}' }] })).toThrow("at least 1");
  });

  test("lesson 7's cosine, topK and normalize give the values the cards and checks state", () => {
    const { cosine, topK, normalize } = run(["cosine", "top-k", "normalize"], ["cosine", "topK", "normalize"]);
    expect(cosine([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 12);
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([1, 2], [-1, -2])).toBeCloseTo(-1, 12);
    expect(cosine([3, 4], [6, 8])).toBeCloseTo(1, 12);
    expect(normalize([3, 4])).toEqual([0.6, 0.8]);
    const a = normalize([2, 1]), b = normalize([1, 3]);
    expect(cosine(a, b)).toBeCloseTo(a[0] * b[0] + a[1] * b[1], 12);
    const docs = [
      { id: "north", text: "", vector: [0, 1] },
      { id: "east", text: "", vector: [1, 0] },
      { id: "north-east", text: "", vector: [1, 1] },
    ];
    expect(topK([0.1, 1], docs, 2).map((d: any) => d.id)).toEqual(["north", "north-east"]);
  });

  test("lesson 8's chunker and citation offsets are what the cards say", () => {
    const { chunk } = run(["chunk"], ["chunk"]);
    expect(chunk("a b c d e f g h".split(" "), 4, 1)).toEqual([["a", "b", "c", "d"], ["d", "e", "f", "g"], ["g", "h"]]);
    expect(chunk("a b c d".split(" "), 4, 1)).toEqual([["a", "b", "c", "d"]]);
    const cite = json("cited-answer").citations[0];
    expect(cite.end_char_index - cite.start_char_index).toBe(cite.cited_text.length);
    expect(transpiler.transformSync(card("pipeline").code.join("\n"))).toContain("citations");
  });

  test("lesson 9 follows the Agent Skills specification", () => {
    const { validSkillName } = run(["skill-name-rules"], ["validSkillName"]);
    expect(validSkillName("pdf-processing", "pdf-processing")).toBe(true);
    expect(validSkillName("PDF-Processing", "PDF-Processing")).toBe(false);
    expect(validSkillName("pdf--processing", "pdf--processing")).toBe(false);
    expect(validSkillName("-pdf", "-pdf")).toBe(false);
    expect(validSkillName("pdf-", "pdf-")).toBe(false);
    expect(validSkillName("a".repeat(65), "a".repeat(65))).toBe(false);
    expect(validSkillName("pdf-processing", "pdf")).toBe(false);
    const quiz = lessons.find((l) => l.slug === "agent-skills")!.checks[1];
    quiz.options.forEach((name, i) => expect(validSkillName(name, name)).toBe(i === quiz.answer));

    // The SKILL.md card: frontmatter with a valid name matching the folder card, and a description within 1,024 characters.
    const md = card("skill-md").code;
    expect(md[0]).toBe("---");
    const end = md.indexOf("---", 1);
    const front = Object.fromEntries(md.slice(1, end).map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()]));
    expect(Object.keys(front).sort()).toEqual(["description", "name"]);
    expect(card("skill-folder").code[1]).toBe(`${front.name}/`);
    expect(validSkillName(front.name, front.name)).toBe(true);
    expect(front.description.length).toBeGreaterThan(0);
    expect(front.description.length).toBeLessThanOrEqual(1024);
    for (const ref of md.join("\n").matchAll(/(scripts|references|assets)\/[\w.-]+/g)) {
      expect(card("skill-folder").code.join("\n")).toContain(ref[0].split("/")[1]);
    }
  });

  test("lesson 10's cache fields and lesson 11's grader and pass rate", () => {
    const usage = json("cache-usage").usage;
    expect(Object.keys(usage).sort()).toEqual(["cache_creation_input_tokens", "cache_read_input_tokens", "input_tokens", "output_tokens"]);
    const cached = json("cache-control");
    expect(cached.system.at(-1).cache_control).toEqual({ type: "ephemeral" });

    const cases = json("eval-set");
    const { grade, passRate } = run(["code-grader"], ["grade", "passRate"]);
    expect(grade(cases[0], "Yes, within 30 days.")).toBe(true);
    expect(passRate(cases, { "return-in-time": "Yes!", "return-too-late": "No, sorry.", "off-topic": "Sunny." })).toBeCloseTo(2 / 3, 12);
    const quiz = lessons.find((l) => l.slug === "evals")!.checks[0];
    expect(quiz.options[quiz.answer]).toBe("About 0.67");
  });

  test("lesson 12's approval gate and path check behave as described", async () => {
    let ran = 0;
    const runTool = async (call: any) => (ran++, { type: "tool_result", tool_use_id: call.id, content: "done" });
    const gate = (approve: boolean) => run(["approval-gate"], ["runToolSafely"], { runTool, askHuman: async () => approve }).runToolSafely;
    expect(await gate(false)({ id: "t1", name: "issue_refund", input: {} })).toEqual({
      type: "tool_result", tool_use_id: "t1", is_error: true, content: "The user declined this action.",
    });
    expect(ran).toBe(0);
    expect(await gate(false)({ id: "t2", name: "get_weather", input: {} })).toMatchObject({ content: "done" });
    expect(await gate(true)({ id: "t3", name: "issue_refund", input: {} })).toMatchObject({ content: "done" });

    const { checkPath } = run(["least-privilege"], ["checkPath"]);
    expect(checkPath("notes/todo.md")).toBe("/srv/agent-workspace/notes/todo.md");
    expect(() => checkPath("../../etc/passwd")).toThrow("escapes the workspace");
    expect(() => checkPath("/etc/passwd")).toThrow("escapes the workspace");
  });
});
