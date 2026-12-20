import "./style.css";
import organs from "./organs.json";
import {
  applyGuess,
  dailyPatientNumber,
  dailyTarget,
  DAY_MS,
  loadDaily,
  MAX_LIVES,
  money,
  newRound,
  priceBand,
  saveDaily,
  storageKey,
  utcDay,
  type Round,
} from "./game";
import { discoverOrgan } from "./game/discoveries";
import { nextPracticePatientNumber, savePracticeRound } from "./game/stats";
import { renderAnatomy } from "./ui/anatomy";
import { setupAutocomplete } from "./ui/autocomplete";
import { $ } from "./ui/dom";
import { closeResult, showResult } from "./ui/result";

let round: Round | undefined;
let daily: Round | undefined;
let lastPractice: number | undefined;
let practicePatientNumber = 0;
const practicePage = document.body.dataset.mode === "practice";
const { input, close: closeSuggestions } = setupAutocomplete(
  () => round,
  submitGuess,
);
const submitButton = $<HTMLButtonElement>("submitGuess");
const range = $("range");
const history = $("history");
const feedback = $("feedback");

function element(tag: string, text: string, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function render(state: Round, animate = false) {
  const lost = state.status === "lost";
  const playing = state.status === "playing";
  const mistakes = MAX_LIVES - state.lives;
  range.replaceChildren(
    money(state.low) + " ",
    element("span", "\u2013", "dash"),
    " " + money(state.high),
  );
  $("fill").style.setProperty("--left", state.low / 2 + "%");
  $("fill").style.setProperty("--width", (state.high - state.low) / 2 + "%");

  input.disabled = submitButton.disabled = !playing;
  $("guessActive").classList.toggle("inactive", !playing);
  $("guessActive").setAttribute("aria-hidden", String(!playing));
  $("finishedActions").classList.toggle("hidden", playing);

  $("historyCount").textContent =
    state.history.length + (state.history.length === 1 ? " guess" : " guesses");
  const rows = state.history.map(({ i, n, result }) => {
    const organ = organs[i];
    const row = element("div", "", "row");
    const detail = element("span", "");
    detail.append(
      element("strong", organ.name),
      element("div", priceBand(organ), "price"),
    );
    const badge =
      result === "OUT OF RANGE"
        ? "result bad"
        : result === "CORRECT"
          ? "result win"
          : "result";
    row.append(
      element("span", String(n).padStart(2, "0"), "num"),
      detail,
      element("span", result, badge),
    );
    return row;
  });
  if (lost) {
    const answer = element("div", "Answer: ", "answer-reveal");
    answer.append(element("strong", organs[state.target].name));
    rows.unshift(answer);
  }
  history.replaceChildren(
    ...(rows.length ? rows : [element("div", "No guesses yet.", "empty")]),
  );
  history.scrollTop = 0;

  $("lifeCount").replaceChildren(
    String(state.lives),
    element("small", " / " + MAX_LIVES),
  );
  $("pips").replaceChildren(
    ...Array.from({ length: MAX_LIVES }, (_, i) =>
      element("span", "", i >= state.lives ? "pip used" : "pip"),
    ),
  );
  $("removed").textContent =
    mistakes + (mistakes === 1 ? " organ lost" : " organs lost");
  $("patientMessage").textContent = state.speech
    ? '"' + state.speech + '"'
    : "";
  $("patientMessage").classList.toggle("idle", !state.speech);
  $("bpm").textContent = lost
    ? "0 BPM"
    : state.status === "won"
      ? "72 BPM"
      : 76 + mistakes * 11 + " BPM";
  $("monitor").classList.toggle("dead", lost);
  renderAnatomy(state, animate);
}

function setFeedback(message = "") {
  feedback.textContent = message;
  feedback.classList.toggle("hidden", !message);
}

function enterRound(state: Round, openSavedResult = true, focus = true) {
  closeResult();
  round = state;
  if (!practicePage) {
    $("welcome").classList.add("hidden");
    $("practiceNav").classList.remove("hidden");
  }
  $("game").classList.remove("hidden");
  $("roundLabel").textContent =
    state.day === null ? "Practice" : "Daily puzzle";
  const patient =
    state.day === null ? practicePatientNumber : dailyPatientNumber(state.day);
  $("patientId").textContent = "Patient #" + String(patient).padStart(3, "0");
  setFeedback();
  input.value = "";
  closeSuggestions();
  render(state);
  if (state.status === "playing") {
    if (focus) input.focus();
  } else {
    $("showResult").focus();
    if (openSavedResult) showResult(state, false);
  }
}

function startDaily() {
  const day = utcDay();
  if (daily?.day !== day) daily = loadDaily(day);
  enterRound(daily);
}

function startPractice(focus = true) {
  const answer = dailyTarget(utcDay());
  const candidates = organs
    .map((_, i) => i)
    .filter((i) => i !== answer && i !== lastPractice);
  lastPractice = candidates[Math.floor(Math.random() * candidates.length)];
  try {
    sessionStorage.setItem(
      "organ-guesser:last-practice",
      organs[lastPractice].name,
    );
  } catch {
    // The in-memory choice still prevents back-to-back repeats during this visit.
  }
  practicePatientNumber = nextPracticePatientNumber(practicePatientNumber);
  enterRound(newRound(lastPractice), true, focus);
}

function showDailyRoute(focus = true) {
  if (location.hash === "#daily") {
    startDaily();
    return;
  }
  closeResult();
  round = undefined;
  closeSuggestions();
  const day = utcDay();
  if (daily?.day !== day) daily = loadDaily(day);
  $("start").textContent =
    daily.status !== "playing"
      ? "View daily result"
      : daily.history.length
        ? "Continue daily game"
        : "Start daily game";
  $("game").classList.add("hidden");
  $("practiceNav").classList.add("hidden");
  $("welcome").classList.remove("hidden");
  if (focus) $("start").focus();
}

function checkDay() {
  if (practicePage || daily?.day === utcDay()) return false;
  showDailyRoute(false);
  return true;
}

function submitGuess(index: number) {
  if (!round || checkDay() || round.status !== "playing") return;
  const before = round.removed.length;
  const error =
    index === -2 ? "Type an organ first." : applyGuess(round, index);
  setFeedback(error);
  if (error) {
    input.focus();
    return;
  }

  input.value = "";
  closeSuggestions();
  discoverOrgan(index);
  if (round.day === null) savePracticeRound(round);
  else saveDaily(round);
  render(round, round.removed.length > before);
  if (round.status === "playing") input.focus();
  else {
    $("showResult").focus();
    showResult(round, true);
  }
}

if (practicePage) {
  try {
    const previous = sessionStorage.getItem("organ-guesser:last-practice");
    lastPractice = organs.findIndex(({ name }) => name === previous);
  } catch {
    // Practice is still available when session storage is disabled.
  }
  startPractice(false);
  for (const id of ["newPatient", "practiceResult", "playagain"]) {
    $(id).addEventListener("click", () => startPractice());
  }
} else {
  showDailyRoute(false);
  window.addEventListener("hashchange", () => showDailyRoute());
}

$("showResult").addEventListener("click", () => {
  if (!checkDay() && round && round.status !== "playing")
    showResult(round, false);
});

window.addEventListener("storage", (event) => {
  const day = utcDay();
  if (practicePage || event.key !== storageKey(day)) return;
  daily = loadDaily(day);
  if (round?.day === day) enterRound(daily, false);
  else if (!round) showDailyRoute(false);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkDay();
});

function scheduleRollover() {
  const delay = DAY_MS - (Date.now() % DAY_MS);
  setTimeout(() => {
    checkDay();
    scheduleRollover();
  }, delay + 20);
}
scheduleRollover();
