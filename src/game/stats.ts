import {
  DAILY_STORAGE_PREFIX,
  DAY_MS,
  findOrgan,
  loadDaily,
  storageKey,
  utcDay,
  type Round,
} from "./index";
import organs from "../organs.json";
import { discoverOrgan, readDiscoveries } from "./discoveries";

const practicePrefix = "organ-guesser:practice-result:v1:";
const practicePatientKey = "organ-guesser:practice-patients:v1";

export type Result = { day: number; won: boolean; guesses: number };

type PracticeRecord = Omit<Result, "won"> & {
  won: boolean | null;
  organGuesses?: string[];
  answer?: string;
};

export type OrganStats = {
  guesses: number;
  answers: number;
  solved: number;
  losses: number;
};

const practiceKeys = new WeakMap<Round, string>();

export function savePracticeRound(round: Round) {
  if (round.day !== null) return;

  const playing = round.status === "playing";
  const record: PracticeRecord = {
    day: utcDay(),
    won: playing ? null : round.status === "won",
    guesses: round.history.length,
    organGuesses: round.history.map(({ i }) => organs[i].name),
    answer: playing ? undefined : organs[round.target].name,
  };
  try {
    let key = practiceKeys.get(round);
    if (!key) {
      key =
        practicePrefix + crypto.getRandomValues(new Uint32Array(4)).join("-");
      practiceKeys.set(round, key);
    }
    localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // The round remains playable if browser storage is unavailable.
  }
}

function readPracticeRecord(key: string): PracticeRecord | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      value &&
      Number.isSafeInteger(value.day) &&
      (typeof value.won === "boolean" || value.won === null) &&
      Number.isInteger(value.guesses) &&
      value.guesses > 0 &&
      value.guesses <= organs.length
    ) {
      return value;
    }
  } catch {
    // Ignore damaged entries.
  }
}

export function nextPracticePatientNumber(previous: number): number {
  let next = previous + 1;
  try {
    const saved = Number(localStorage.getItem(practicePatientKey));
    if (Number.isSafeInteger(saved) && saved > 0) {
      next = Math.max(next, saved + 1);
    } else {
      let recordedRuns = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(practicePrefix) && readPracticeRecord(key)) {
          recordedRuns++;
        }
      }
      next = Math.max(next, recordedRuns + 1);
    }
    localStorage.setItem(practicePatientKey, String(next));
  } catch {
    // Keep counting during this visit if browser storage is unavailable.
  }
  return next;
}

export function readStats() {
  const daily: Result[] = [];
  const practice: Result[] = [];
  const organStats = organs.map<OrganStats>(() => ({
    guesses: 0,
    answers: 0,
    solved: 0,
    losses: 0,
  }));
  const discovered = readDiscoveries();
  const recovered = new Set<number>();

  function trackGuess(index: number) {
    organStats[index].guesses++;
    if (!discovered.has(index)) recovered.add(index);
  }

  function trackAnswer(index: number, won: boolean) {
    const stats = organStats[index];
    stats.answers++;
    if (won) stats.solved++;
    else stats.losses++;
  }

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(DAILY_STORAGE_PREFIX)) {
        const day = Number(key.slice(DAILY_STORAGE_PREFIX.length));
        if (!Number.isSafeInteger(day) || key !== storageKey(day)) continue;

        const round = loadDaily(day);
        for (const { i } of round.history) trackGuess(i);
        if (round.status === "playing") continue;
        const won = round.status === "won";
        daily.push({ day, won, guesses: round.history.length });
        trackAnswer(round.target, won);
      } else if (key?.startsWith(practicePrefix)) {
        const record = readPracticeRecord(key);
        if (!record) continue;
        if (Array.isArray(record.organGuesses)) {
          const guesses = new Set(
            record.organGuesses
              .filter((name) => typeof name === "string")
              .map(findOrgan),
          );
          for (const index of guesses) {
            if (index >= 0) trackGuess(index);
          }
        }
        if (record.won === null) continue;
        practice.push({
          day: record.day,
          won: record.won,
          guesses: record.guesses,
        });
        const answer =
          typeof record.answer === "string" ? findOrgan(record.answer) : -1;
        if (answer >= 0) trackAnswer(answer, record.won);
      }
    }
  } catch {
    // Show the stats already read if browser storage is unavailable.
  }
  daily.sort((a, b) => a.day - b.day);
  for (const index of recovered) {
    discoverOrgan(index);
    discovered.add(index);
  }
  return { daily, practice, discovered, organStats };
}

export function summarize(results: Result[]) {
  const winning = results.filter(({ won }) => won);
  const guesses = results.reduce((sum, result) => sum + result.guesses, 0);
  const distribution = new Map<number, number>();
  let winGuesses = 0;
  for (const { guesses } of winning) {
    distribution.set(guesses, (distribution.get(guesses) ?? 0) + 1);
    winGuesses += guesses;
  }
  return {
    games: results.length,
    wins: winning.length,
    losses: results.length - winning.length,
    winRate: results.length
      ? Math.round((winning.length / results.length) * 100)
      : 0,
    guesses,
    average: winning.length ? winGuesses / winning.length : 0,
    distribution,
  };
}

export function dailyStreaks(results: Result[]) {
  let run = 0;
  let best = 0;
  let previous: number | undefined;
  for (const { day, won } of results) {
    run = won ? (previous === day - 1 ? run + 1 : 1) : 0;
    best = Math.max(run, best);
    previous = day;
  }
  const today = utcDay();
  return {
    current: previous === today || previous === today - 1 ? run : 0,
    best,
  };
}

export function rollingAverage(results: Result[]) {
  const days = new Map<number, { total: number; wins: number }>();
  for (const { day, guesses, won } of results) {
    if (!won) continue;
    const bucket = days.get(day) ?? { total: 0, wins: 0 };
    bucket.total += guesses;
    bucket.wins++;
    days.set(day, bucket);
  }

  return [...days.keys()]
    .sort((a, b) => a - b)
    .map((day) => {
      let total = 0;
      let wins = 0;
      for (let i = day - 6; i <= day; i++) {
        const bucket = days.get(i);
        if (bucket) {
          total += bucket.total;
          wins += bucket.wins;
        }
      }
      return { date: new Date(day * DAY_MS), average: total / wins };
    });
}
