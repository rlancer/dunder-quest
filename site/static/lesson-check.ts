// Progressive enhancement for written lesson quick checks (site/pages/lessons.ts).
// Without JavaScript, each question shows its options and a native <details> answer.
// With JavaScript, clicking an option grades it immediately and reveals the explanation.
(function () {
  const list = document.querySelector<HTMLElement>("[data-lesson-checks]");
  if (!list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>(".check-item"));
  if (!items.length) return;
  const scoreEl = document.querySelector<HTMLElement>("[data-check-score]");
  const LETTERS = ["A", "B", "C", "D"];

  let answered = 0;
  let right = 0;

  function updateScore(): void {
    if (!scoreEl) return;
    scoreEl.hidden = false;
    scoreEl.textContent = answered === items.length
      ? `Done: ${right} of ${items.length} checks right.`
      : `${right} of ${answered} checked right (${items.length - answered} left).`;
  }

  for (const item of items) {
    const answer = Number(item.dataset.answer);
    const optionList = item.querySelector<HTMLOListElement>(".check-options");
    const why = item.querySelector<HTMLDetailsElement>(".quiz-why");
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
  }
})();
