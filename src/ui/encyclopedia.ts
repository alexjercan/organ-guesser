import { priceBand } from "../game";
import type { OrganStats } from "../game/stats";
import organs from "../organs.json";
import { drawAnatomyMap, drawOrganPiece } from "./anatomy";
import { $ } from "./dom";

const list = $("organCollection");
const inspector = $("organInspector");
const progress = $<HTMLProgressElement>("discoveryProgress");
const art = $<HTMLCanvasElement>("organArt");
const map = $<HTMLCanvasElement>("organMap");
let shown: ReadonlySet<number> | undefined;
let selected: number | null = null;
let selectedButton: HTMLButtonElement | undefined;
let counts: readonly OrganStats[] = [];

function drawSpecimen(canvas: HTMLCanvasElement, index: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  drawOrganPiece(
    ctx,
    index,
    width / 2,
    height / 2,
    width * 0.76,
    height * 0.74,
  );
}

function showOrganStats() {
  const stats = selected === null ? undefined : counts[selected];
  $("organGuessCount").textContent = stats ? String(stats.guesses) : "";
  $("organAnswerCount").textContent = stats ? String(stats.answers) : "";
  $("organSolveCount").textContent = stats ? String(stats.solved) : "";
  $("organLossCount").textContent = stats ? String(stats.losses) : "";
}

function showEntry(index: number | null, discovered: ReadonlySet<number>) {
  selected = index;
  showOrganStats();
  const organ = index === null ? undefined : organs[index];
  $("organName").textContent = organ?.name ?? "Undiscovered";
  $("organStatus").textContent = organ ? "Discovered" : "Locked";
  inspector.toggleAttribute("data-discovered", Boolean(organ));
  $("organDetail").classList.toggle("hidden", !organ);
  $("organLocked").classList.toggle("hidden", Boolean(organ));

  if (index === null || !organ) {
    $("organPrice").textContent = "";
    map.removeAttribute("aria-label");
    return;
  }
  $("organPrice").textContent = priceBand(organ);
  map.setAttribute(
    "aria-label",
    organ.name + " highlighted on patient anatomy",
  );
  drawSpecimen(art, index);
  drawAnatomyMap(map, index, discovered);
}

export function renderEncyclopedia(
  discovered: ReadonlySet<number>,
  stats: readonly OrganStats[],
) {
  counts = stats;
  if (
    shown?.size === discovered.size &&
    [...discovered].every((index) => shown?.has(index))
  ) {
    showOrganStats();
    return;
  }
  shown = discovered;
  const known = organs.flatMap((_, index) =>
    discovered.has(index) ? [index] : [],
  );
  const locked = Array<null>(organs.length - known.length).fill(null);
  const defaultEntry =
    selected !== null && discovered.has(selected)
      ? selected
      : (known[0] ?? null);
  const scroll = list.scrollTop;
  selectedButton = undefined;
  progress.max = organs.length;
  progress.value = discovered.size;
  $("discoveryCount").textContent =
    discovered.size + " / " + organs.length + " discovered";

  list.replaceChildren(
    ...[...known, ...locked].map((index) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "organ-entry";
      button.setAttribute("aria-controls", "organInspector");
      button.setAttribute("aria-pressed", "false");
      const label = document.createElement("strong");
      if (index === null) {
        button.classList.add("organ-entry-locked");
        const question = document.createElement("span");
        question.className = "organ-question";
        question.setAttribute("aria-hidden", "true");
        question.textContent = "?";
        button.append(question);
        label.textContent = "Undiscovered";
      } else {
        const thumbnail = document.createElement("canvas");
        thumbnail.width = 80;
        thumbnail.height = 78;
        thumbnail.setAttribute("aria-hidden", "true");
        drawSpecimen(thumbnail, index);
        button.append(thumbnail);
        label.textContent = organs[index].name;
      }
      button.append(label);
      row.append(button);
      if (!selectedButton && defaultEntry === index) {
        button.setAttribute("aria-pressed", "true");
        selectedButton = button;
      }
      button.addEventListener("click", (event) => {
        selectedButton?.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        selectedButton = button;
        showEntry(index, discovered);
        if (event.detail > 0 && matchMedia("(max-width: 700px)").matches) {
          inspector.scrollIntoView({ block: "nearest" });
        }
      });
      return row;
    }),
  );
  list.scrollTop = scroll;
  showEntry(defaultEntry, discovered);
}
