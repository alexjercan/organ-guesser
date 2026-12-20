import "./style.css";
import "./partials/profile.css";
import {
  dailyStreaks,
  readStats,
  rollingAverage,
  summarize,
} from "./game/stats";
import { $ } from "./ui/dom";
import { renderEncyclopedia } from "./ui/encyclopedia";

const dailyButton = $("dailyStats");
const practiceButton = $("practiceStats");
let mode: "daily" | "practice" =
  location.hash === "#practice" ? "practice" : "daily";

let data: ReturnType<typeof readStats>;

function refreshProfile() {
  data = readStats();
  drawPerformance();
  renderEncyclopedia(data.discovered, data.organStats);
}

function drawPerformance() {
  const isDaily = mode === "daily";
  const results = data[mode];
  const stats = summarize(results);
  const streaks = dailyStreaks(data.daily);

  dailyButton.setAttribute("aria-pressed", String(isDaily));
  practiceButton.setAttribute("aria-pressed", String(!isDaily));

  const metrics = [
    ["Games played", stats.games],
    ["Win rate", stats.winRate + "%"],
    ["Wins", stats.wins],
    ["Losses", stats.losses],
    ["Total guesses", stats.guesses],
    ["Average guesses per win", stats.wins ? stats.average.toFixed(1) : "0"],
  ];
  if (isDaily)
    metrics.push(
      ["Current streak", streaks.current],
      ["Best streak", streaks.best],
    );

  $("metrics").replaceChildren(
    ...metrics.map(([label, value]) => {
      const item = document.createElement("div");
      const term = document.createElement("dt");
      const figure = document.createElement("dd");
      term.textContent = String(label);
      figure.textContent = String(value);
      item.append(term, figure);
      return item;
    }),
  );

  drawDistribution(stats.distribution);
  drawAverage(rollingAverage(results));
}

function drawDistribution(distribution: Map<number, number>) {
  const container = $("guessDistribution");
  if (!distribution.size) {
    container.textContent = "No wins yet.";
    return;
  }
  const maxGuesses = Math.max(...distribution.keys());
  const maxCount = Math.max(...distribution.values());
  const list = document.createElement("ol");
  list.className = "guess-distribution";
  for (let guesses = 1; guesses <= maxGuesses; guesses++) {
    const count = distribution.get(guesses) ?? 0;
    const row = document.createElement("li");
    const label = document.createElement("span");
    const bar = document.createElement("span");
    const value = document.createElement("strong");
    label.textContent = guesses + (guesses === 1 ? " guess" : " guesses");
    bar.className = "distribution-bar";
    bar.style.setProperty("--count", (100 * count) / maxCount + "%");
    bar.setAttribute("aria-hidden", "true");
    value.textContent = count + (count === 1 ? " win" : " wins");
    row.append(label, bar, value);
    list.append(row);
  }
  container.replaceChildren(list);
}

function drawAverage(points: ReturnType<typeof rollingAverage>) {
  const canvas = $<HTMLCanvasElement>("averageChart");
  const ctx = canvas.getContext("2d");
  const last = points.at(-1);
  canvas.classList.toggle("hidden", !last);
  $("averageSummary").textContent = last
    ? "Latest average: " + last.average.toFixed(1) + " guesses per win."
    : "No wins yet.";
  if (!ctx || !last) return;
  const date = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  canvas.setAttribute(
    "aria-label",
    "7-day average guesses for wins from " +
      date.format(points[0].date) +
      " to " +
      date.format(last.date),
  );

  const { width, height } = canvas;
  const left = 36;
  const right = width - 18;
  const top = 14;
  const bottom = height - 33;
  const max = Math.max(
    4,
    Math.ceil(Math.max(...points.map(({ average }) => average)) / 4) * 4,
  );
  const x = (index: number) =>
    points.length === 1
      ? (left + right) / 2
      : left + (index / (points.length - 1)) * (right - left);
  const y = (average: number) => bottom - (average / max) * (bottom - top);
  ctx.clearRect(0, 0, width, height);
  ctx.font = "16px Arial";
  ctx.fillStyle = "#52645a";
  ctx.strokeStyle = "#d9ded0";
  ctx.lineWidth = 1;
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const value = (i * max) / 4;
    ctx.fillText(String(value), left - 8, y(value) + 5);
    ctx.beginPath();
    ctx.moveTo(left, y(value));
    ctx.lineTo(right, y(value));
    ctx.stroke();
  }
  ctx.textAlign = points.length === 1 ? "center" : "left";
  ctx.fillText(date.format(points[0].date), x(0), height - 8);
  if (points.length > 1) {
    ctx.textAlign = "right";
    ctx.fillText(date.format(last.date), right, height - 8);
  }
  ctx.strokeStyle = ctx.fillStyle = "#417a5a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach(({ average }, i) =>
    i === 0 ? ctx.moveTo(x(i), y(average)) : ctx.lineTo(x(i), y(average)),
  );
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x(points.length - 1), y(last.average), 5, 0, 2 * Math.PI);
  ctx.fill();
}

dailyButton.addEventListener("click", () => {
  mode = "daily";
  drawPerformance();
});
practiceButton.addEventListener("click", () => {
  mode = "practice";
  drawPerformance();
});
window.addEventListener("storage", refreshProfile);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshProfile();
});
refreshProfile();
