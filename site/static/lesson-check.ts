// Progressive enhancement for written lessons (site/pages/lessons.ts):
// 1. Copy buttons on code blocks (hidden without JS or clipboard support).
// 2. Interactive quick checks with immediate grading, clear progress wording,
//    a Try again button, and local-only completion tracking (localStorage).
// 3. Syllabus completion badges and progress bar on /learn/<topic>/.
(function () {
  type SavedLesson = { best: number; total: number };
  const STORAGE_KEY = (topic: string, slug: string) => `dq-lesson:${topic}:${slug}`;

  function loadSaved(topic: string, slug: string): SavedLesson | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY(topic, slug));
      return raw ? (JSON.parse(raw) as SavedLesson) : null;
    } catch {
      return null;
    }
  }

  function saveResult(topic: string, slug: string, right: number, total: number): SavedLesson {
    const prev = loadSaved(topic, slug);
    const next: SavedLesson = { best: Math.max(right, prev?.best ?? 0), total };
    try {
      localStorage.setItem(STORAGE_KEY(topic, slug), JSON.stringify(next));
    } catch {
      /* private mode: fine */
    }
    return next;
  }

  // 1. Code copy buttons on written lesson pages.
  if (navigator.clipboard) {
    document.querySelectorAll<HTMLButtonElement>(".code .code-copy").forEach((button) => {
      const code = button.closest(".code")?.querySelector("code");
      if (!code) return;
      button.hidden = false;
      let timer: number | undefined;
      button.addEventListener("click", () => {
        navigator.clipboard.writeText(code.textContent ?? "").then(() => {
          button.textContent = "Copied!";
          button.classList.add("is-copied");
          window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            button.textContent = "Copy";
            button.classList.remove("is-copied");
          }, 1500);
        }).catch(() => {});
      });
    });
  }

  // 2. Syllabus completion progress on /learn/<topic>/.
  document.querySelectorAll<HTMLOListElement>("[data-topic-lessons]").forEach((syllabus) => {
    const topic = syllabus.dataset.topicLessons;
    const total = Number(syllabus.dataset.lessonTotal) || 0;
    if (!topic || !total) return;
    let doneCount = 0;
    syllabus.querySelectorAll<HTMLLIElement>("[data-lesson-slug]").forEach((li) => {
      const slug = li.dataset.lessonSlug;
      if (!slug) return;
      const saved = loadSaved(topic, slug);
      if (!saved) return;
      doneCount += 1;
      li.classList.add("is-done");
      const badge = li.querySelector<HTMLElement>(".li-done");
      if (badge) {
        badge.textContent = `✓ ${saved.best}/${saved.total}`;
        badge.hidden = false;
      }
    });
    const bar = document.querySelector<HTMLElement>(`[data-lesson-progress="${topic}"]`);
    if (bar && doneCount > 0) {
      const pct = Math.round((doneCount / total) * 100);
      const label = document.createElement("span");
      label.className = "lesson-progress-text";
      label.textContent = doneCount === total
        ? `All ${total} lessons completed on this device`
        : `${doneCount} of ${total} lessons completed on this device`;
      const track = document.createElement("span");
      track.className = "lesson-progress-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("i");
      fill.style.width = `${pct}%`;
      track.append(fill);
      bar.replaceChildren(label, track);
      bar.hidden = false;
    }
  });

  // 3. Interactive quick checks on /learn/<topic>/<slug>/.
  const list = document.querySelector<HTMLElement>("[data-lesson-checks]");
  if (!list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>(".check-item"));
  if (!items.length) return;
  const topic = list.dataset.lessonTopic ?? "";
  const slug = list.dataset.lessonSlug ?? "";
  const footEl = document.querySelector<HTMLElement>("[data-check-foot]");
  const scoreEl = document.querySelector<HTMLElement>("[data-check-score]");
  const retryBtn = document.querySelector<HTMLButtonElement>("[data-check-retry]");
  const LETTERS = ["A", "B", "C", "D"];

  let answered = 0;
  let right = 0;
  const allControls: { item: HTMLElement; buttons: HTMLButtonElement[]; why: HTMLDetailsElement | null; hint: HTMLDetailsElement | null }[] = [];

  function showInitialSaved(): void {
    if (!topic || !slug || !scoreEl || !footEl) return;
    const prev = loadSaved(topic, slug);
    if (!prev) return;
    footEl.hidden = false;
    scoreEl.textContent = `Completed earlier on this device (best: ${prev.best} of ${prev.total}).`;
  }

  function updateScore(): void {
    if (!scoreEl || !footEl) return;
    footEl.hidden = false;
    if (answered === items.length) {
      scoreEl.textContent = `Done: ${right} of ${items.length} checks right${right === items.length ? " ✓" : "."}`;
      if (retryBtn) retryBtn.hidden = false;
      if (topic && slug) saveResult(topic, slug, right, items.length);
    } else {
      scoreEl.textContent = `${answered} of ${items.length} answered · ${right} right`;
    }
  }

  for (const item of items) {
    const answer = Number(item.dataset.answer);
    const optionList = item.querySelector<HTMLOListElement>(".check-options");
    const why = item.querySelector<HTMLDetailsElement>(".quiz-why");
    const hint = item.querySelector<HTMLDetailsElement>(".check-hint");
    if (!optionList || Number.isNaN(answer)) continue;

    const buttons: HTMLButtonElement[] = [];
    const liNodes = Array.from(optionList.querySelectorAll<HTMLLIElement>("li"));
    optionList.classList.add("check-options-live");

    liNodes.forEach((li, index) => {
      const label = li.textContent ?? "";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "check-btn";

      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = LETTERS[index] ?? String(index + 1);

      const text = document.createElement("span");
      text.textContent = label;

      btn.append(letter, text);
      btn.addEventListener("click", () => {
        if (item.dataset.done === "1") return;
        item.dataset.done = "1";
        answered += 1;
        if (index === answer) {
          right += 1;
          btn.classList.add("right");
        } else {
          btn.classList.add("wrong");
          buttons[answer]?.classList.add("right");
        }
        for (const b of buttons) b.disabled = true;
        if (why) why.open = true;
        updateScore();
      });

      buttons.push(btn);
      li.replaceChildren(btn);
    });
    allControls.push({ item, buttons, why, hint });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      answered = 0;
      right = 0;
      for (const ctrl of allControls) {
        delete ctrl.item.dataset.done;
        for (const b of ctrl.buttons) {
          b.disabled = false;
          b.classList.remove("right", "wrong");
        }
        if (ctrl.why) ctrl.why.open = false;
        if (ctrl.hint) ctrl.hint.open = false;
      }
      retryBtn.hidden = true;
      if (scoreEl) scoreEl.textContent = "Ready to try again.";
      allControls[0]?.buttons[0]?.focus({ preventScroll: true });
    });
  }

  showInitialSaved();
})();
