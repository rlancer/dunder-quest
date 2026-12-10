// The truth check for dq-is-vs-equals, run by content/shorts/render.ts before it
// draws a frame (bun content/shorts/dunder-quest/dq-is-vs-equals/verify.ts, from the repo root).
// Everything the Short shows or says about Python is run through the real
// python3 here, the way it's shown, and it fails unless Python agrees:
//
//   - each REPL on screen (short.json `repl`) is typed, line by line, into a
//     real interactive python3 (`python3 -i -q`, stdin piped, so every line is
//     compiled on its own, as at the prompt): it must print exactly the
//     answers on screen, in order, with no warning or error;
//   - the same lines through code.InteractiveConsole (the REPL's own
//     machinery), one at a time, rebuild the transcript on screen line for
//     line, so each answer sits under the line that printed it;
//   - "is asks: same object?": for every `x is y` on screen, the answer is
//     id(x) == id(y) in that same session;
//   - "one copy of each small number, -5 to 256. Past that, each one is new":
//     numbers made at run time (int(str(n))) are the same object exactly from
//     -5 to 256, and the caption says the same range;
//   - "But my script said 257 is 257 was True ... In a script, it can": the
//     first REPL's lines run as a script file print True for 257;
//   - the description's code gives the answers its comments say, and the
//     lesson on /shorts/ is the REPLs on screen.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const short = JSON.parse(readFileSync(join(HERE, "short.json"), "utf8"));
const work = mkdtempSync(join(tmpdir(), "dq-is-vs-equals-"));
const problems: string[] = [];
const PROMPT = ">>> ";
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONWARNINGS: "default", PYTHON_BASIC_REPL: "1" };

const py = (args: string[], input?: string) => {
  const r = spawnSync("python3", args, { cwd: work, encoding: "utf8", input, env });
  return { out: r.stdout ?? "", err: r.stderr ?? "", status: r.status };
};

console.log(`verify: ${py(["--version"]).out.trim()}`);

// The REPL's own machinery, one line at a time: the transcript it makes, and
// for every `x is y`, whether id(x) == id(y).
const CONSOLE = `
import code, contextlib, io, json, re, sys
lines = json.load(sys.stdin)
con = code.InteractiveConsole()
out = []
for line in lines:
    buf, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(err):
        more = con.push(line)
    if more or err.getvalue():
        raise SystemExit(f"{line!r}: {'incomplete' if more else err.getvalue()}")
    out.append(">>> " + line)
    out.extend(buf.getvalue().splitlines())
    m = re.fullmatch(r"(\\w+) is (\\w+)", line)
    if m and m.group(2) != "None":
        same = eval(f"id({m.group(1)}) == id({m.group(2)})", con.locals)
        out.append(f"#id {same}")
print(json.dumps(out))
`;
writeFileSync(join(work, "console.py"), CONSOLE);

for (const [scene, shown] of Object.entries(short.repl) as [string, string[]][]) {
  const inputs = shown.filter((l) => l.startsWith(PROMPT)).map((l) => l.slice(PROMPT.length));
  const answers = shown.filter((l) => !l.startsWith(PROMPT));

  // Typed into a real interactive python3.
  const r = py(["-i", "-q"], inputs.join("\n") + "\n");
  const want = answers.join("\n") + "\n";
  if (r.status !== 0 || r.out !== want) problems.push(`REPL "${scene}": python3 -i printed ${JSON.stringify(r.out)}, the Short shows ${JSON.stringify(want)}`);
  if (r.err.replaceAll(PROMPT, "").trim() !== "") problems.push(`REPL "${scene}": python3 -i also said ${JSON.stringify(r.err)}`);

  // Line for line, through code.InteractiveConsole.
  const c = py(["-I", join(work, "console.py")], JSON.stringify(inputs));
  if (c.status !== 0) { problems.push(`REPL "${scene}": ${c.err || c.out}`); continue; }
  const got: string[] = JSON.parse(c.out);
  const transcript = got.filter((l) => !l.startsWith("#id "));
  if (JSON.stringify(transcript) !== JSON.stringify(shown)) problems.push(`REPL "${scene}": the console's transcript is ${JSON.stringify(transcript)}, the Short shows ${JSON.stringify(shown)}`);
  got.forEach((l, i) => {
    if (!l.startsWith("#id ")) return;
    const answer = got[i - 1];
    if (`#id ${answer}` !== l) problems.push(`REPL "${scene}": ${got[i - 2]} printed ${answer}, but id() equality is ${l.slice(4)}`);
  });
  console.log(`  ${scene}: ${answers.join(" / ")}`);
}

// "One copy of each small number, -5 to 256. Past that, each one is new."
{
  const r = py(["-c", "s = [n for n in range(-1000, 1000) if int(str(n)) is int(str(n))]; print(s[0], s[-1], len(s))"]);
  if (r.out !== "-5 256 262\n") problems.push(`the small-number cache: python3 says ${JSON.stringify(r.out + r.err)}, the Short says -5 to 256`);
  const said = short.beats.map((b: any) => b.text).join("\n");
  if (!said.includes("-5 to 256")) problems.push("the caption doesn't say -5 to 256");
}

// "But my script said 257 is 257 was True!" "In a script, it can."
{
  const lines: string[] = short.repl.numbers.filter((l: string) => l.startsWith(PROMPT)).map((l: string) => l.slice(PROMPT.length));
  writeFileSync(join(work, "quest.py"), lines.map((l) => (/ is /.test(l) ? `print(${l})` : l)).join("\n") + "\n");
  const r = py(["quest.py"]);
  if (r.out !== "True\nTrue\n" || r.err) problems.push(`as a script, the first REPL's lines printed ${JSON.stringify(r.out + r.err)}, the Short says 257 is 257 can be True there`);
  else console.log("  as a script: 256 is 256 True / 257 is 257 True");
}

// The description's code says what python3 says.
{
  const d: string = short.youtube.description;
  const block = d.split("\n\n").find((p) => p.startsWith("a = 257"))!;
  const lines = block.split("\n");
  const inputs = lines.map((l) => l.replace(/\s*#.*$/, ""));
  const wants = lines.filter((l) => l.includes("#")).map((l) => /#\s*(True|False)/.exec(l)![1]);
  const r = py(["-i", "-q"], inputs.join("\n") + "\n");
  if (r.out !== wants.join("\n") + "\n") problems.push(`the description's REPL lines printed ${JSON.stringify(r.out)}, it says ${JSON.stringify(wants)}`);
  if (!block.includes("typed into the REPL")) problems.push("the description's False isn't labelled as the REPL's");
  const none = d.split("\n\n").find((p) => p.startsWith("if x is None"))!;
  const n = py(["-c", `x = None\n${none}\nprint(x)`]);
  if (n.out !== "[]\n") problems.push(`the description's None check printed ${JSON.stringify(n.out + n.err)}`);
  if (/[<>]/.test(d + short.youtube.title)) problems.push("YouTube refuses < or > in a title or description");
}

// The lesson on /shorts/ is what's on screen.
{
  const lesson = short.lesson.map((b: any) => JSON.stringify(b.code));
  for (const [scene, shown] of Object.entries(short.repl)) if (!lesson.includes(JSON.stringify(shown))) problems.push(`the lesson doesn't hold REPL "${scene}"`);
}

if (problems.length) {
  console.error("verify.ts: the Short would show something untrue:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("verify: python3 agrees with everything the Short shows");
