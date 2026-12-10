// What the game pages' playthings (site/pages/<game>/fun.ts) share in the
// browser: the checks every one makes before it moves anything, and a layer
// to put things in.

/** Somebody who has asked for less motion: nothing should move for them. Check `.matches` when it matters, as it can change. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** A mouse (or trackpad), as against a finger: what follows the pointer only follows this. */
export const mouse = matchMedia("(hover: hover) and (pointer: fine)");

/** A layer over (or, with `behind`, under) the whole page for decoration: fixed,
 * hidden from readers, and it never takes the pointer unless a child asks for it. */
export function layer(className: string, behind = false): HTMLDivElement {
  const el = document.createElement("div");
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, { position: "fixed", inset: "0", pointerEvents: "none", overflow: "hidden", zIndex: behind ? "-1" : "30" });
  document.body.append(el);
  return el;
}
