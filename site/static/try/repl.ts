// What the JavaScript playground decides about a line before running it.

/**
 * Whether the input is finished: every bracket closed, no string, template or
 * comment left open. If not, Enter starts a new line instead of running it,
 * as Node's REPL waits with "...".
 */
export function isComplete(code: string): boolean {
  const stack: string[] = [];
  const close: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    const top = stack[stack.length - 1];
    if (top === "`") {
      if (c === "\\") { i += 2; continue; }
      if (c === "`") { stack.pop(); i++; continue; }
      if (c === "$" && code[i + 1] === "{") { stack.push("${"); i += 2; continue; }
      i++; continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < code.length && code[j] !== c && code[j] !== "\n") j += code[j] === "\\" ? 2 : 1;
      if (j >= code.length || code[j] === "\n") return true; // an unclosed quote is an error for the engine to name, not a wait
      i = j + 1; continue;
    }
    if (c === "/" && code[i + 1] === "/") { const nl = code.indexOf("\n", i); if (nl < 0) return true; i = nl; continue; }
    if (c === "/" && code[i + 1] === "*") { const end = code.indexOf("*/", i + 2); if (end < 0) return false; i = end + 2; continue; }
    if (c === "`") { stack.push("`"); i++; continue; }
    if (c in close) { stack.push(c); i++; continue; }
    if (c === "}" && top === "${") { stack.pop(); i++; continue; }
    if (c === ")" || c === "]" || c === "}") {
      if (top && close[top] === c) stack.pop();
      else return true; // a stray closer: let the engine say what's wrong
      i++; continue;
    }
    i++;
  }
  return stack.length === 0;
}

/**
 * A line that declares with let, const or class. Those are run as a script of
 * their own, so the name stays for the lines after it, as it does in Node's
 * REPL; anything else goes through eval, so its value can be shown.
 */
export const DECLARES = /^\s*(let|const|class)\s*[\w$[{]/;
