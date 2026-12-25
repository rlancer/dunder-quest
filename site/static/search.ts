// Client-side instant search for /search/ (reads /static/search-index.json).

type Entry = {
  kind: string;
  title: string;
  url: string;
  sub: string;
  meta: string;
  accent: string;
  terms: string;
  img?: string;
  long?: string;
  pop?: { v: string }[];
  tall?: 1;
};

type Indexed = Entry & { tLow: string; sLow: string; mLow: string; all: string };

const form = document.getElementById("dq-search-form") as HTMLFormElement | null;
const input = document.getElementById("dq-search-q") as HTMLInputElement | null;
const filterForm = document.getElementById("dq-search-filter") as HTMLFormElement | null;
const statusEl = document.getElementById("dq-search-status");
const listEl = document.getElementById("dq-search-results");
const moreWrap = document.getElementById("dq-search-more");
const moreBtn = document.getElementById("dq-search-more-btn") as HTMLButtonElement | null;

if (form && input && filterForm && statusEl && listEl) {
  let index: Indexed[] = [];
  let loaded = false;
  let pageLimit = 24;

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function activeKind(): string {
    const checked = filterForm!.querySelector<HTMLInputElement>("input[name=kind]:checked");
    return checked?.value || "all";
  }

  function resetLimit(): void {
    pageLimit = input!.value.trim() ? 40 : 24;
  }

  function score(item: Indexed, words: string[], phrase: string): number {
    if (!words.length) return 1;
    for (const w of words) {
      if (!item.all.includes(w)) return 0;
    }
    let pts = 10;
    if (item.tLow === phrase) pts += 120;
    else if (item.tLow.startsWith(phrase)) pts += 80;
    else if (item.tLow.includes(phrase)) pts += 50;
    for (const w of words) {
      if (item.tLow.includes(w)) pts += 25;
      else if (item.mLow.includes(w)) pts += 12;
      else if (item.sLow.includes(w)) pts += 8;
    }
    if (item.kind === "video") pts += 14;
    else if (item.kind === "topic") pts += 10;
    else if (item.kind === "short") pts += 8;
    return pts;
  }

  function render(): void {
    if (!loaded) return;
    const raw = input!.value.trim();
    const kind = activeKind();
    const phrase = raw.toLowerCase();
    const words = phrase.split(/\s+/).filter(Boolean);

    const hits: { item: Indexed; pts: number }[] = [];
    for (const item of index) {
      if (kind !== "all" && item.kind !== kind) continue;
      const pts = score(item, words, phrase);
      if (pts > 0) hits.push({ item, pts });
    }
    if (words.length) hits.sort((a, b) => b.pts - a.pts);

    const shown = hits.slice(0, pageLimit);
    if (!hits.length) {
      statusEl!.textContent = raw ? `No matches for “${raw}”. Try a broader word like python, sql, flex, git or docker.` : "Nothing in this category yet.";
      listEl!.innerHTML = "";
      if (moreWrap) moreWrap.hidden = true;
      return;
    }
    statusEl!.textContent = raw
      ? `${hits.length} ${hits.length === 1 ? "result" : "results"} for “${raw}”${hits.length > shown.length ? ` (showing ${shown.length})` : ""}.`
      : `Showing ${shown.length} of ${hits.length} items. Type above to search everything.`;

    listEl!.innerHTML = shown.map(({ item }) => `
      <li class="search-item${item.pop ? " search-vid" : ""}" style="--accent:${esc(item.accent)}">
        <a href="${esc(item.url)}"${item.pop ? ` data-yt="${item.pop[0].v}" data-yt-pop="${esc(JSON.stringify(item.pop))}"` : ""}>${item.pop ? `
          <span class="vid-art${item.tall ? " vid-tall" : ""}"><img src="${item.img}" alt="" loading="lazy"><span class="vid-mark" aria-hidden="true"><i>${item.long}</i></span></span>` : ""}
          <span class="search-copy">
            <span class="search-meta">${esc(item.meta)}</span>
            <b>${item.pop ? '<span class="sr">Watch: </span>' : ""}${esc(item.title)}</b>
            <span class="search-sub">${esc(item.sub)}</span>
          </span>
        </a>
      </li>`).join("");

    if (moreWrap && moreBtn) {
      const remaining = hits.length - shown.length;
      if (remaining > 0) {
        moreBtn.textContent = `Show more (${remaining} left)`;
        moreWrap.hidden = false;
      } else {
        moreWrap.hidden = true;
      }
    }
  }

  function syncUrl(): void {
    const params = new URLSearchParams();
    const q = input!.value.trim();
    const kind = activeKind();
    if (q) params.set("q", q);
    if (kind !== "all") params.set("kind", kind);
    const qs = params.toString();
    history.replaceState(null, "", qs ? `${location.pathname}?${qs}` : location.pathname);
  }

  const initialParams = new URLSearchParams(location.search);
  const initialQ = initialParams.get("q");
  const initialKind = initialParams.get("kind");
  if (initialQ) input.value = initialQ;
  if (initialKind) {
    const radio = filterForm.querySelector<HTMLInputElement>(`input[name=kind][value="${CSS.escape(initialKind)}"]`);
    if (radio) radio.checked = true;
  }
  resetLimit();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    resetLimit();
    syncUrl();
    render();
  });
  input.addEventListener("input", () => {
    resetLimit();
    syncUrl();
    render();
  });
  filterForm.addEventListener("change", () => {
    resetLimit();
    syncUrl();
    render();
  });
  moreBtn?.addEventListener("click", () => {
    pageLimit += 40;
    render();
  });

  for (const btn of document.querySelectorAll<HTMLButtonElement>(".search-pick")) {
    btn.addEventListener("click", () => {
      input.value = btn.dataset.q || "";
      resetLimit();
      syncUrl();
      render();
      input.focus();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    e.preventDefault();
    input.focus();
    input.select();
  });

  statusEl.textContent = "Loading index…";
  fetch("/static/search-index.json")
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Entry[]>;
    })
    .then((data) => {
      index = data.map((e) => ({
        ...e,
        tLow: e.title.toLowerCase(),
        sLow: e.sub.toLowerCase(),
        mLow: e.meta.toLowerCase(),
        all: `${e.title} ${e.sub} ${e.meta} ${e.terms}`.toLowerCase(),
      }));
      loaded = true;
      render();
    })
    .catch(() => {
      statusEl.textContent = "Couldn't load the search index. Try refreshing the page.";
    });
}
