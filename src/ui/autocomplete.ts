import organs from "../organs.json";
import { findOrgan, matchOrgans, normalize, type Round } from "../game";
import { $ } from "./dom";

export function setupAutocomplete(
  currentRound: () => Round | undefined,
  guess: (i: number) => void,
) {
  const input = $<HTMLInputElement>("guessInput");
  const suggestionBox = $("suggestions");
  const submitButton = $("submitGuess");
  let matches: number[] = [];
  let active = -1;

  function close() {
    matches = [];
    active = -1;
    suggestionBox.classList.add("hidden");
    suggestionBox.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function draw() {
    if (!matches.length) {
      close();
      return;
    }

    suggestionBox.classList.remove("hidden");
    input.setAttribute("aria-expanded", "true");
    const options = matches.map((organ, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = i === active ? "suggestion active" : "suggestion";
      button.id = "suggestion-" + i;
      button.dataset.index = String(i);
      button.tabIndex = -1;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(i === active));
      button.textContent = organs[organ].name;
      if (i === active) {
        const completion = document.createElement("span");
        completion.className = "completion";
        completion.setAttribute("aria-hidden", "true");
        completion.textContent = "\u21b5";
        button.append(completion);
      }
      return button;
    });
    suggestionBox.replaceChildren(...options);
    input.setAttribute("aria-activedescendant", options[active].id);
    const option = options[active];
    if (option.offsetTop < suggestionBox.scrollTop) {
      suggestionBox.scrollTop = option.offsetTop;
    } else if (
      option.offsetTop + option.offsetHeight >
      suggestionBox.scrollTop + suggestionBox.clientHeight
    ) {
      suggestionBox.scrollTop =
        option.offsetTop + option.offsetHeight - suggestionBox.clientHeight;
    }
  }

  function refresh() {
    const round = currentRound();
    matches =
      round?.status === "playing"
        ? matchOrgans(input.value, round.history)
        : [];
    active = matches.length ? 0 : -1;
    draw();
  }

  function choose(i: number) {
    if (matches[i] === undefined) return;
    input.value = organs[matches[i]].name;
    input.focus();
    close();
  }

  function submit() {
    if (currentRound()?.status !== "playing") return;
    if (!normalize(input.value)) {
      guess(-2);
      return;
    }
    const exact = findOrgan(input.value);
    const selected = matches[active];
    const index =
      selected !== undefined && (exact < 0 || active !== 0) ? selected : exact;
    close();
    guess(index);
  }

  input.addEventListener("input", refresh);
  input.addEventListener("focus", () => {
    if (input.value) refresh();
  });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) refresh();
      if (!matches.length) return;
      event.preventDefault();
      active =
        (active + (event.key === "ArrowDown" ? 1 : -1) + matches.length) %
        matches.length;
      draw();
    } else if (event.key === "Escape") {
      close();
    } else if (event.key === "Tab" && active >= 0) {
      choose(active);
    }
  });
  suggestionBox.addEventListener("pointerdown", (event) =>
    event.preventDefault(),
  );
  suggestionBox.addEventListener("click", (event) => {
    const option = (event.target as Element).closest<HTMLElement>(
      "[data-index]",
    );
    if (option) choose(Number(option.dataset.index));
  });
  document.addEventListener("pointerdown", (event) => {
    if (!(event.target as Element).closest(".autocomplete, #submitGuess"))
      close();
  });
  input.addEventListener("blur", (event) => {
    if (event.relatedTarget !== submitButton) close();
  });
  submitButton.addEventListener("click", submit);

  return { close, input };
}
