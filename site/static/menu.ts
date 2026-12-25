// The bar's dropdown menus (site/static/social/bar.ts).

const menus = [...document.querySelectorAll<HTMLDetailsElement>("details.menu")];
for (const menu of menus) {
  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    for (const other of menus) if (other !== menu) other.open = false;
  });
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
