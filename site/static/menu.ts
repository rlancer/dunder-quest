// The bar's Games menu (site/static/social/bar.ts). It's a <details>, so it
// opens and shuts on its own; this shuts it the other ways people expect:
// Escape, a click anywhere else, and tabbing out of it.

for (const menu of document.querySelectorAll<HTMLDetailsElement>("details.menu")) {
  document.addEventListener("click", (event) => {
    if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });
  menu.addEventListener("focusout", (event) => {
    const to = event.relatedTarget as Node | null;
    if (to && !menu.contains(to)) menu.open = false;
  });
}
