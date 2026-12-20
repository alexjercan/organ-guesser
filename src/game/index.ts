import organs from "../organs.json";
import { reactions } from "./reactions";

export const MAX_LIVES = 5;
export const DAY_MS = 86_400_000;
const FIRST_DAILY_DAY = Date.UTC(2026, 11, 20) / DAY_MS;

export type RoundStatus = "playing" | "won" | "lost";
export type GuessResult = "CORRECT" | "IN RANGE" | "OUT OF RANGE";
export type Guess = { i: number; n: number; result: GuessResult };
export type Round = {
  target: number;
  day: number | null;
  low: number;
  high: number;
  lives: number;
  history: Guess[];
  removed: number[];
  status: RoundStatus;
  speech: string;
  seenReactions: Partial<Record<keyof typeof reactions, Set<string>>>;
};

const organTerms = organs.map((organ) => [
  organ.name.toLowerCase(),
  ...organ.aliases,
]);

export const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^(the|a|an) /, "");

export const money = (amount: number) =>
  amount === 0 ? "$0" : "$" + amount + "K";

export function priceBand({
  price,
  spread,
}: {
  price: number;
  spread: number;
}) {
  return money(price - spread) + "\u2013" + money(price + spread);
}

export function findOrgan(raw: string): number {
  const name = normalize(raw);
  return organTerms.findIndex((terms) => terms.includes(name));
}

export function matchOrgans(raw: string, history: Guess[]): number[] {
  const query = normalize(raw);
  if (!query) return [];

  const rank = (terms: string[]) =>
    terms.includes(query)
      ? 0
      : terms.some((term) => term.startsWith(query))
        ? 1
        : 2;

  return organTerms
    .map((terms, i) => ({ terms, i }))
    .filter(
      ({ terms, i }) =>
        !history.some((guess) => guess.i === i) &&
        terms.some((term) => term.includes(query)),
    )
    .sort(
      (a, b) =>
        rank(a.terms) - rank(b.terms) ||
        organs[a.i].name.localeCompare(organs[b.i].name),
    )
    .map(({ i }) => i);
}

export const utcDay = () => Math.floor(Date.now() / DAY_MS);

export function dailyPatientNumber(day: number): number {
  return Math.max(1, day - FIRST_DAILY_DAY + 1);
}

export function dailyTarget(day: number): number {
  // A step of 13 visits every entry in the 33-organ launch lineup before returning.
  const index = (day * 13 + 7) % organs.length;
  return (index + organs.length) % organs.length;
}

export function newRound(target: number, day: number | null = null): Round {
  return {
    target,
    day,
    low: 0,
    high: 200,
    lives: MAX_LIVES,
    history: [],
    removed: [],
    status: "playing",
    speech: "",
    seenReactions: {},
  };
}

function reaction(round: Round, kind: keyof typeof reactions): string {
  const pool = reactions[kind];
  const used = (round.seenReactions[kind] ??= new Set());
  if (used.size === pool.length) used.clear();
  const available = pool.filter((line) => !used.has(line));
  const line = available[Math.floor(Math.random() * available.length)];
  used.add(line);
  return line;
}

export function applyGuess(round: Round, i: number): string {
  if (round.status !== "playing") return "";
  if (i < 0 || !organs[i]) return "Organ not recognized.";
  if (round.history.some((guess) => guess.i === i)) return "Already guessed.";

  const price = organs[i].price;
  const correct = i === round.target;
  const inside = price >= round.low && price <= round.high;
  const result = correct ? "CORRECT" : inside ? "IN RANGE" : "OUT OF RANGE";
  const n = round.history.length + 1;
  round.history.unshift({ i, result, n });

  if (correct) {
    round.status = "won";
    round.speech = reaction(round, "won");
  } else if (inside) {
    const size = Math.floor((round.high - round.low) * 0.48);
    const variation =
      round.day === null
        ? Math.random()
        : ((((round.day * 137 + n * 59 + i * 31) % 101) + 101) % 101) / 101;
    const offset = Math.round(size * (0.25 + variation * 0.5));
    const low = Math.max(round.low, organs[round.target].price - offset);
    round.high = Math.min(round.high, low + size);
    round.low = low;
    round.speech = reaction(round, "inRange");
  } else {
    round.lives--;
    round.removed.push(i);
    if (!round.lives) round.status = "lost";
    round.speech = reaction(
      round,
      round.status === "lost" ? "lost" : "outOfRange",
    );
  }
  return "";
}

export const DAILY_STORAGE_PREFIX = "organ-guesser:daily:v1:";
export const storageKey = (day: number) => DAILY_STORAGE_PREFIX + day;

export function loadDaily(day: number): Round {
  const round = newRound(dailyTarget(day), day);
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(storageKey(day)) ?? "null",
    );
    if (Array.isArray(saved)) {
      for (const name of saved) {
        if (typeof name === "string") applyGuess(round, findOrgan(name));
      }
    }
  } catch {
    // The puzzle remains playable if browser storage is unavailable.
  }
  return round;
}

export function saveDaily(round: Round): void {
  if (round.day === null) return;
  const names = round.history.map(({ i }) => organs[i].name).reverse();
  try {
    localStorage.setItem(storageKey(round.day), JSON.stringify(names));
  } catch {
    // Keep progress in memory for this visit.
  }
}
