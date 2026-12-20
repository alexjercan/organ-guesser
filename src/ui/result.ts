import confetti from "canvas-confetti";
import { DAY_MS, MAX_LIVES, type Round } from "../game";
import organs from "../organs.json";
import { drawOrganPiece } from "./anatomy";
import { $ } from "./dom";

const dialog = $<HTMLDialogElement>("resultDialog");
const burst = confetti.create($<HTMLCanvasElement>("resultConfetti"), {
  resize: true,
});
const shareButton = $<HTMLButtonElement>("shareResult");
const fallback = $("shareFallback");
const copyField = $<HTMLTextAreaElement>("shareText");
const status = $("shareStatus");
let animation = 0;
let copyTimer: number | undefined;
let presentation = 0;
let shareText = "";

const tiles = {
  CORRECT: { square: "\u{1f7e9}", tone: "green", label: "Correct" },
  "IN RANGE": { square: "\u{1f7e8}", tone: "yellow", label: "In range" },
  "OUT OF RANGE": { square: "\u{1f7e5}", tone: "red", label: "Out of range" },
};

export function showResult(round: Round, animate: boolean) {
  const won = round.status === "won";
  const mode =
    round.day === null
      ? "Practice"
      : new Date(round.day * DAY_MS).toISOString().slice(0, 10);
  const guesses = round.history.length;
  const mistakes = MAX_LIVES - round.lives;
  const sequence = round.history
    .slice()
    .reverse()
    .map(({ result }) => tiles[result]);
  const shareHeadline = won ? "Patient saved!" : "Game over";
  const guessCount = guesses + (guesses === 1 ? " guess" : " guesses");
  const score = guessCount + " | " + mistakes + "/" + MAX_LIVES + " mistakes";
  shareText = [
    "Organ Guesser.io | " + mode,
    shareHeadline + " " + score,
    sequence.map(({ square }) => square).join(""),
    $<HTMLAnchorElement>("home").href,
  ].join("\n");

  dialog.dataset.outcome = round.status;
  $("resultBpm").textContent = won ? "72" : "0";
  $("resultKicker").textContent = won
    ? "Discharge report"
    : "Cause of death: five mistakes";
  $("resultTitle").textContent = won ? "Patient saved!" : "Patient died.";
  $("resultQuote").textContent = round.speech
    ? "\u201c" + round.speech + "\u201d"
    : "";
  $("resultAnswer").textContent = organs[round.target].name;
  $("resultGuesses").textContent = String(guesses);
  $("resultMistakes").textContent = String(mistakes);
  $("resultMistakeLimit").textContent = " / " + MAX_LIVES;
  $("nextPuzzle").classList.toggle("hidden", round.day === null);
  $("resultSequence").replaceChildren(
    ...sequence.map(({ tone, label }) => {
      const tile = document.createElement("li");
      tile.dataset.tone = tone;
      tile.title = label;
      const text = document.createElement("span");
      text.className = "sr-only";
      text.textContent = label;
      tile.append(text);
      return tile;
    }),
  );
  drawResultArt(round.target, won);

  presentation++;
  resetShare();
  if (!dialog.open) dialog.showModal();
  if (won && animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    celebrate();
}

function drawResultArt(target: number, won: boolean) {
  const organ = $<HTMLCanvasElement>("resultOrgan");
  const art = organ.getContext("2d");
  if (art) {
    art.clearRect(0, 0, organ.width, organ.height);
    drawOrganPiece(art, target, organ.width / 2, organ.height / 2, 78, 68);
  }

  const ecg = $<HTMLCanvasElement>("resultEcg");
  const trace = ecg.getContext("2d");
  if (!trace) return;

  trace.clearRect(0, 0, ecg.width, ecg.height);
  trace.strokeStyle = won ? "#b6e2ae" : "#ff8b79";
  trace.lineWidth = 2.5;
  trace.beginPath();
  trace.moveTo(0, 27);
  if (won) {
    const wave = [
      [10, 27],
      [18, 20],
      [24, 27],
      [28, 32],
      [34, 4],
      [39, 44],
      [46, 27],
      [76, 27],
    ];
    for (let x = 0; x < ecg.width; x += 76) {
      for (const [offset, y] of wave) trace.lineTo(x + offset, y);
    }
  } else {
    trace.lineTo(ecg.width, 27);
  }
  trace.stroke();
}

function resetShare() {
  window.clearTimeout(copyTimer);
  shareButton.removeAttribute("data-copied");
  shareButton.textContent = "Share result";
  fallback.classList.add("hidden");
  status.textContent = "";
}

function stopResultEffects() {
  cancelAnimationFrame(animation);
  burst.reset();
  resetShare();
}

export function closeResult() {
  stopResultEffects();
  if (dialog.open) dialog.close();
}

dialog.addEventListener("close", () => {
  if (!dialog.open) stopResultEffects();
});

function celebrate() {
  const colors = ["#eb664e", "#8db994", "#ffd887", "#fff4db"];
  const options = { colors, disableForReducedMotion: true };
  const end = performance.now() + 1800;
  burst({ ...options, particleCount: 85, spread: 72, origin: { y: 0.6 } });

  let nextBurst = 0;
  const frame = (time: number) => {
    if (time >= end) return;
    if (time >= nextBurst) {
      burst({
        ...options,
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
      });
      burst({
        ...options,
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
      });
      nextBurst = time + 55;
    }
    animation = requestAnimationFrame(frame);
  };
  animation = requestAnimationFrame(frame);
}

shareButton.addEventListener("click", async () => {
  const current = presentation;
  const text = shareText;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    if (current !== presentation || !dialog.open) return;
    status.textContent = "Copy the result below.";
    copyField.value = text;
    fallback.classList.remove("hidden");
    copyField.focus();
    copyField.select();
    return;
  }

  if (current !== presentation || !dialog.open) return;
  resetShare();
  shareButton.setAttribute("data-copied", "");
  shareButton.textContent = "\u2713 Result copied";
  status.textContent = "Result copied to clipboard.";
  copyTimer = window.setTimeout(resetShare, 2500);
});
