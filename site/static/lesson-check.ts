// Enhance the topic picker, syllabus and lessons without a sign-in or network request.
import { courseProgress, loadSaved, saveResult } from "./lessons/progress.ts";

function bindCourse(course: HTMLElement) {
  const topic = course.dataset.topicLessons!;
  const checks: [string, number][] = JSON.parse(course.dataset.checkCounts!);
  if (course instanceof HTMLAnchorElement) {
    const hub = course.closest(".topic-card")!.querySelector<HTMLAnchorElement>(".topic-hub")!;
    return () => {
      const { done, next, target, label } = courseProgress(topic, checks);
      course.hidden = !done;
      if (!done) return;
      const path = target < 0 ? "#learn-lessons" : checks[target][0] + (next < 0 ? "/#check" : "/");
      course.href = hub.href + path;
      course.querySelector("[data-resume-label]")!.textContent = label;
      course.querySelector("[data-resume-count]")!.textContent = `${done}/${checks.length}`;
    };
  }

  const links = Array.from(course.querySelectorAll<HTMLAnchorElement>("li > a"));
  const start = document.querySelector<HTMLAnchorElement>("[data-course-start]");
  const summary = document.querySelector<HTMLElement>("[data-course-summary]");
  const intro = summary?.textContent;
  const bar = document.querySelector<HTMLElement>("[data-lesson-progress]");
  const map = document.querySelector<HTMLElement>("[data-map-progress]");

  return () => {
    const { scores, done, next, review, target, label } = courseProgress(topic, checks);
    const status = `${done} of ${checks.length} completed in this browser`;
    links.forEach((link, i) => {
      const score = scores[i];
      const badge = link.querySelector<HTMLElement>(".li-done")!;
      link.parentElement!.classList.toggle("is-done", !!score);
      badge.hidden = !score;
      if (score) {
        const perfect = score.best === score.total;
        badge.classList.toggle("needs-review", !perfect);
        badge.textContent = `${perfect ? "✓" : "Review"} ${score.best}/${score.total}`;
      }
    });
    if (map) map.textContent = done ? status : "";
    if (!bar || !start || !summary) return;
    bar.hidden = !done;
    bar.querySelector(".lesson-progress-text")!.textContent = status;
    bar.querySelector("progress")!.value = done;
    const retry = bar.querySelector<HTMLAnchorElement>("[data-lesson-review]")!;
    retry.hidden = review < 0;
    if (review >= 0) {
      retry.href = links[review].href + "#check";
      retry.textContent = `Review lesson ${review + 1} →`;
    }

    if (!done) {
      start.href = links[0].href;
      start.textContent = "Start Lesson 1";
      summary.textContent = intro ?? "";
    } else if (target < 0) {
      start.href = links[0].href;
      start.textContent = "Revisit lesson 1";
      summary.textContent = "Course complete! Full marks on every quick check in this browser.";
    } else {
      start.href = links[target].href + (next < 0 ? "#check" : "");
      start.textContent = label;
      summary.textContent = `${done} of ${checks.length} complete · ${links[target].querySelector(".li-topic")!.textContent}`;
    }
  };
}

(function () {

  // Code copy buttons on written lesson pages.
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

  // A lesson can be completed in a second tab or just before pressing Back.
  const courses = Array.from(document.querySelectorAll<HTMLElement>("[data-topic-lessons][data-check-counts]"), bindCourse);
  function refreshCourses() { courses.forEach(refresh => refresh()); }
  refreshCourses();
  window.addEventListener("pageshow", event => { if (event.persisted) refreshCourses(); });
  window.addEventListener("storage", event => {
    if (!event.key || event.key.startsWith("dq-lesson:")) refreshCourses();
  });

  // Interactive quick checks on /learn/<topic>/<slug>/.
  const list = document.querySelector<HTMLElement>("[data-lesson-checks]");
  if (!list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>(".check-item"));
  if (!items.length) return;
  const topic = list.dataset.lessonTopic ?? "";
  const slug = list.dataset.lessonSlug ?? "";
  const footEl = document.querySelector<HTMLElement>("[data-check-foot]");
  const scoreEl = document.querySelector<HTMLElement>("[data-check-score]");
  const retryBtn = document.querySelector<HTMLButtonElement>("[data-check-retry]");
  const missedBtn = document.querySelector<HTMLButtonElement>("[data-check-missed]");
  const LETTERS = ["A", "B", "C", "D"];

  let answered = 0;
  let right = 0;
  const allControls: { item: HTMLElement; buttons: HTMLButtonElement[]; why: HTMLDetailsElement | null; hint: HTMLDetailsElement | null }[] = [];

  function showInitialSaved(): void {
    if (!topic || !slug || !scoreEl || !footEl) return;
    const prev = loadSaved(topic, slug, items.length);
    footEl.hidden = !prev;
    scoreEl.textContent = prev ? `Best in this browser · ${prev.best} of ${prev.total} right` : "";
  }

  function updateScore(): void {
    if (!scoreEl || !footEl) return;
    footEl.hidden = false;
    if (answered === items.length) {
      scoreEl.textContent = `${right} of ${items.length} right${right === items.length ? " ✓" : "."}`;
      if (retryBtn) retryBtn.hidden = false;
      if (missedBtn) missedBtn.hidden = right === 0 || right === items.length;
      if (topic && slug) {
        if (saveResult(topic, slug, right, items.length)) refreshCourses();
        else scoreEl.textContent += " Score couldn’t be saved in this browser.";
      }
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
        if (item.dataset.done) return;
        item.dataset.done = index === answer ? "right" : "wrong";
        answered += 1;
        if (index === answer) {
          right += 1;
          btn.classList.add("right");
        } else {
          btn.classList.add("wrong");
          buttons[answer]?.classList.add("right");
        }
        for (const b of buttons) b.disabled = true;
        if (why) {
          why.querySelector("summary")!.textContent = index === answer
            ? "Correct! Here’s why" : `You chose ${LETTERS[index]}. ${LETTERS[answer]} is correct.`;
          why.open = true;
        }
        updateScore();
      });

      buttons.push(btn);
      li.replaceChildren(btn);
    });
    allControls.push({ item, buttons, why, hint });
  }

  function retry(missedOnly: boolean) {
    const reset = allControls.filter(ctrl => !missedOnly || ctrl.item.dataset.done === "wrong");
    if (!reset.length) return;
    if (!missedOnly) right = 0;
    answered = right;
    for (const ctrl of reset) {
      delete ctrl.item.dataset.done;
      for (const b of ctrl.buttons) {
        b.disabled = false;
        b.classList.remove("right", "wrong");
      }
      if (ctrl.why) {
        ctrl.why.open = false;
        ctrl.why.querySelector("summary")!.textContent = "Show the answer";
      }
      if (ctrl.hint) ctrl.hint.open = false;
    }
    if (retryBtn) retryBtn.hidden = true;
    if (missedBtn) missedBtn.hidden = true;
    if (scoreEl) scoreEl.textContent = missedOnly
      ? `${right} correct · ${reset.length} left to retry` : "Ready to try again.";
    reset[0].buttons[0].focus({ preventScroll: true });
    reset[0].item.scrollIntoView({ block: "start" });
  }

  retryBtn?.addEventListener("click", () => retry(false));
  missedBtn?.addEventListener("click", () => retry(true));

  courses.push(() => { if (!answered) showInitialSaved(); });
  showInitialSaved();
})();
