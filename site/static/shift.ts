// The day shift on the Blood lessons (site/pages/shift.ts says what it is). Stamp the bats' program, see what Blood said
// about it, then change its pieces: every version was run ahead of time, so this only looks up which one you've made.
// And the last lesson's hearses, where Blood compiled to WebAssembly works the answers out here and now.
import { type Changes, SLOT, orders } from "../../content/lessons/blood/versions.ts";

type Did = { runs: { cmd: string; out: string[] }[]; refused?: { line: number } };
type Data = Changes & { which: number[]; did: Did[]; won: number[]; says: [who: string, line: string][]; names: Record<string, string> };

function el(tag: string, cls = "", ...kids: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...kids);
  return node;
}

function shift(root: HTMLElement): void {
  const find = <T extends HTMLElement>(what: string) => root.querySelector<T>(`[data-shift-${what}]`)!;
  const { code, slots = {}, moves, which, did, won, says, names }: Data = JSON.parse(find("data").textContent!);
  const paper = root.querySelector<HTMLElement>(".shift-paper code")!;
  const names_ = Object.keys(slots), [from, to] = moves ?? [0, -1], allOrders = orders(to - from + 1), each = names_.reduce((n, name) => n * slots[name].length, 1);
  let at: Record<string, number>, order: number[], stamped = false;
  const fresh = () => { at = Object.fromEntries(names_.map((name) => [name, 0])); order = allOrders[0]; };
  // The same numbering as versions(): the order first, then each slot in turn.
  const version = () => allOrders.findIndex((o) => o.join() === order.join()) * each + names_.reduce((n, name) => n * slots[name].length + at[name], 0);

  const verdict = () => { find("called").textContent = did[which[version()]].refused ? "Blood sends it back." : "Blood lets it in."; };

  /** A change to one piece or one line. Everything's drawn again, so the button that did it gets the focus back. */
  const change = (key: string, fn: () => void) => { fn(); verdict(); draw(); (root.querySelector<HTMLElement>(`[data-key="${key}"]:not(:disabled)`) ?? paper.querySelector<HTMLElement>(`[data-key^="${key.split(":")[0]}:"]:not(:disabled)`))?.focus({ preventScroll: true }); };

  function piece(name: string, text: string, row: number): (Node | string)[] {
    const shown = text.trimEnd(), indent = shown.match(/^\s*/)![0], many = slots[name].length;
    const button = el("button", `shift-slot${shown ? "" : " is-empty"}`, shown.trim() || "+") as HTMLButtonElement;
    button.type = "button";
    button.dataset.key = `slot:${name}:${row}`;
    button.setAttribute("aria-label", `${shown.trim() || "Nothing here"}. Choice ${at[name] + 1} of ${many}. Press to change it.`);
    button.addEventListener("click", () => change(`slot:${name}:0`, () => { at[name] = (at[name] + 1) % many; }));
    return [indent, button, text.slice(shown.length)];
  }

  function draw(): void {
    const v = version(), now = did[which[v]], rows: HTMLElement[] = [];
    code.forEach((_, i) => {
      const moving = i >= from && i <= to, line = moving ? code[from + order[i - from]] : code[i];
      let row = el("span"), parts = line.split(SLOT);
      const add = () => {
        const n = rows.length + 1, out = el("span", `shift-line${now.refused?.line === n && stamped ? " is-refused" : ""}`, el("i", "", String(n)), row);
        out.firstElementChild!.setAttribute("aria-hidden", "true");
        rows.push(out);
        return out;
      };
      // split() with the slot's name captured gives text, name, text, name, text.
      parts.forEach((part, k) => {
        if (k % 2 === 0) { row.append(part); return; }
        const text = slots[part][at[part]];
        text.split("\n").forEach((t, r) => {
          if (r) { add(); row = el("span"); }
          row.append(...(stamped ? piece(part, t, r) : [t]));
        });
      });
      const last = add();
      if (moving && stamped) {
        const where = i - from, arrows = el("span", "shift-arrows");
        for (const [by, sign, word] of [[-1, "↑", "up"], [1, "↓", "down"]] as const) {
          const b = el("button", "", sign) as HTMLButtonElement;
          b.type = "button";
          b.disabled = where + by < 0 || where + by > to - from;
          b.dataset.key = `line${order[where]}:${word}`;
          b.setAttribute("aria-label", `Move ${row.textContent!.trim()} ${word}`);
          b.addEventListener("click", () => change(b.dataset.key!, () => { order = [...order]; [order[where], order[where + by]] = [order[where + by], order[where]]; }));
          arrows.append(b);
        }
        last.append(arrows);
      }
    });
    paper.replaceChildren(...rows);
    if (!stamped) return;
    find("screen").replaceChildren(...now.runs.flatMap((r) => [el("b", "", `$ ${r.cmd}\n`), `${r.out.join("\n")}\n`]));
    const [who, line] = says[v], img = el("img") as HTMLImageElement;
    img.src = `${root.dataset.static}img/blood/${who}.svg`;
    img.alt = "";
    img.width = img.height = 72;
    find("says").replaceChildren(el("figure", "shift-says", img, el("blockquote", "", el("p", "", line), el("footer", "", names[who]))));
    find("signed").hidden = !won[v];
    find("goal").classList.toggle("is-won", !!won[v]);
  }

  root.querySelectorAll<HTMLButtonElement>("[data-stamp]").forEach((b) => b.addEventListener("click", () => {
    const letIn = !did[which[0]].refused, said = b.dataset.stamp === "in";
    stamped = true;
    find("ask").hidden = true;
    find("told").hidden = find("how").hidden = false;
    const called = find("called");
    called.textContent = letIn === said ? (letIn ? "Right. Blood lets it in." : "Right. Blood sends it back.") : letIn ? "Blood lets it in. That doesn’t mean it’s right." : "Blood sends it back.";
    called.tabIndex = -1;
    draw();
    called.focus({ preventScroll: true });
  }));
  find("again").addEventListener("click", () => { fresh(); verdict(); draw(); });
  find("plain").remove();
  find("ask").hidden = false;
  fresh();
  draw();
}

// The hearses --------------------------------------------------------------

async function hearses(root: HTMLElement): Promise<void> {
  const input = root.querySelector("input")!, MAX = 2n ** 64n - 1n;
  const res = await fetch(`${root.dataset.static}vendor/blood/hearses.wasm`);
  if (!res.ok) return;
  const module = await WebAssembly.compile(await res.arrayBuffer());
  type Sums = Record<string, (...args: bigint[]) => bigint | number>;
  const draw = () => {
    const typed = input.value.replace(/[\s,]/g, ""), guests = /^\d+$/.test(typed) ? BigInt(typed) : null, bad = guests === null || guests > MAX;
    input.setAttribute("aria-invalid", String(bad));
    root.querySelectorAll<HTMLElement>("[data-sum]").forEach((row) => {
      const count = row.querySelector("[data-hearses]")!, how = row.querySelector("[data-verdict]")!;
      row.classList.remove("is-right", "is-wrong");
      if (bad) { count.textContent = ""; how.textContent = guests === null ? "How many guests? Digits only." : "That’s more than a u64 can hold."; return; }
      // After a trap an instance can't be used again, so each row has its own.
      const blood = new WebAssembly.Instance(module, {}).exports as unknown as Sums;
      try {
        const n = BigInt.asUintN(64, BigInt(blood[row.dataset.sum!](guests))), left = BigInt.asUintN(64, BigInt(blood.left_behind(guests, n))), empty = Boolean(blood.empty(guests, n));
        count.textContent = n.toLocaleString("en");
        how.textContent = left ? `${left.toLocaleString("en")} left behind` : empty ? "One drives empty" : "Everybody’s in";
        row.classList.add(left || empty ? "is-wrong" : "is-right");
      } catch {
        count.textContent = "none";
        how.textContent = "It stopped: the sum doesn’t fit in a u64";
        row.classList.add("is-wrong");
      }
    });
  };
  input.addEventListener("input", draw);
  root.querySelectorAll<HTMLButtonElement>("[data-guests]").forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.guests!; draw(); }));
  draw();
  root.hidden = false;
}

document.querySelectorAll<HTMLElement>("[data-shift]").forEach(shift);
document.querySelectorAll<HTMLElement>("[data-hearses-box]").forEach((root) => { hearses(root).catch(() => {}); });
