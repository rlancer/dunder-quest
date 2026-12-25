// Every video on the site starts as a plain link to YouTube with its picture, so
// nobody downloads YouTube's scripts just for opening a page. Pressing one plays
// it here, in the privacy-enhanced player:
//   data-yt="<id>"            the player takes the picture's place
//   data-yt-pop="[...]"       it plays over the page instead, and "Next" goes on
//                             through the list (Queued in site/pages/watch.ts). A
//                             card with just its own video goes on to the cards
//                             after it in its [data-yt-list].
//   data-watch                a topic page's course: the episodes beside the
//                             player, and chapters that jump to their moment
// One listener for the page, so search results that arrive later work too.
(function () {
  type Queued = { v: string; t: string; s?: 1; p?: string; l?: string };

  const plain = (event: MouseEvent) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) && event.button === 0;

  function player(id: string, title: string, start = 0): HTMLIFrameElement {
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ""}`;
    frame.title = title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    return frame;
  }

  /** Swap a picture (or the player that's already in its place) for the player, at `start`. */
  function playInPlace(el: HTMLElement, start = Number(el.dataset.ytStart ?? 0)): void {
    const title = el.dataset.title ?? el.querySelector(".sr")?.textContent?.replace(/^Play (the )?/, "") ?? "Video";
    // The same classes as the link, so a Short's player stays as tall as its poster.
    const box = Object.assign(document.createElement("div"), { className: el.className });
    box.dataset.playing = el.dataset.yt ?? el.dataset.playing!;
    box.dataset.title = title;
    box.appendChild(player(box.dataset.playing, title, start));
    el.replaceWith(box);
  }

  // The player over the page. Made the first time it's wanted.
  let dialog: HTMLDialogElement | null = null;
  let queue: Queued[] = [];
  let at = 0;
  function show(): void {
    const now = queue[at];
    dialog!.classList.toggle("is-short", Boolean(now.s));
    dialog!.setAttribute("aria-label", now.t);
    dialog!.querySelector(".pop-screen")!.replaceChildren(player(now.v, now.t));
    dialog!.querySelector(".pop-title")!.textContent = now.t;
    const more = dialog!.querySelector<HTMLAnchorElement>(".pop-more")!;
    more.hidden = !now.p;
    more.href = now.p ?? "";
    more.textContent = now.l ?? "More about it";
    dialog!.querySelector<HTMLButtonElement>(".pop-next")!.hidden = at + 1 >= queue.length;
  }
  function open(list: Queued[]): void {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "pop";
      dialog.innerHTML = `<div class="pop-screen"></div>
        <div class="pop-foot"><p class="pop-title"></p><a class="pop-more"></a>
        <span class="pop-act"><button type="button" class="btn pop-next">Next video</button><button type="button" class="btn btn-ghost pop-close">Close</button></span></div>`;
      dialog.querySelector(".pop-close")!.addEventListener("click", () => dialog!.close());
      dialog.querySelector(".pop-next")!.addEventListener("click", () => { at += 1; show(); });
      // Its page may be this one, behind the player.
      dialog.querySelector(".pop-more")!.addEventListener("click", () => dialog!.close());
      dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog!.close(); });
      dialog.addEventListener("close", () => dialog!.querySelector(".pop-screen")!.replaceChildren());
      document.body.append(dialog);
    }
    queue = list;
    at = 0;
    show();
    dialog.showModal();
    dialog.querySelector<HTMLElement>(".pop-close")!.focus({ preventScroll: true });
  }
  const parse = (link: HTMLElement): Queued[] => JSON.parse(link.dataset.ytPop!);
  function popFrom(link: HTMLElement): void {
    const list = parse(link);
    const row = link.closest("[data-yt-list]");
    if (list.length === 1 && row) {
      const links = [...row.querySelectorAll<HTMLElement>("[data-yt-pop]")].filter((el) => el.offsetParent !== null);
      list.push(...links.slice(links.indexOf(link) + 1).map((el) => parse(el)[0]));
    }
    open(list);
  }

  /** A course: show an episode in the player, and play it unless we're only arriving at its address. */
  function episode(watch: HTMLElement, slug: string, play: boolean): void {
    for (const ep of watch.querySelectorAll<HTMLElement>("[data-watch-ep]")) {
      const on = ep.dataset.watchEp === slug;
      ep.hidden = !on;
      const box = ep.querySelector<HTMLElement>(".trailer")!;
      if (on && play && box.dataset.yt) playInPlace(box);
      else if (!on && box.dataset.playing) box.replaceWith(posters.get(ep)!);
    }
    for (const go of watch.querySelectorAll<HTMLElement>("[data-watch-go]")) {
      if (go.dataset.watchGo === slug) go.setAttribute("aria-current", "true");
      else go.removeAttribute("aria-current");
    }
  }
  // Each episode's picture, to put back when another one's on.
  const posters = new Map<HTMLElement, HTMLElement>();
  for (const ep of document.querySelectorAll<HTMLElement>("[data-watch-ep]")) posters.set(ep, ep.querySelector<HTMLElement>(".trailer")!);

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || !plain(event)) return;
    const link = (event.target as Element).closest<HTMLElement>("[data-yt], [data-watch-go], [data-yt-seek]");
    if (!link) return;
    event.preventDefault();
    if (link.dataset.watchGo) {
      const watch = link.closest<HTMLElement>("[data-watch]")!;
      episode(watch, link.dataset.watchGo, true);
      const top = watch.getBoundingClientRect().top;
      if (top < 0 || innerWidth <= 860) watch.scrollIntoView({ block: "start" });
    } else if (link.dataset.ytSeek) playInPlace(link.closest("[data-watch-ep]")!.querySelector<HTMLElement>(".trailer")!, Number(link.dataset.ytSeek));
    else if (link.dataset.ytPop) popFrom(link);
    else playInPlace(link);
  });

  /** /learn/mcp/#mcp-resources-and-prompts, from search or an old link: that episode, ready to play. */
  const arrive = () => {
    const slug = location.hash.slice(1);
    const go = slug && document.querySelector<HTMLElement>(`[data-watch-go="${CSS.escape(slug)}"]`);
    if (!go) return;
    const watch = go.closest<HTMLElement>("[data-watch]")!;
    episode(watch, slug, false);
    watch.scrollIntoView({ block: "start" });
  };
  arrive();
  addEventListener("hashchange", arrive);
})();
