import type { BadmintonSet, BadmintonSide, Game, Player } from "../types";
import { createId } from "./id";

const SET_TARGET = 21;
const SET_CAP = 30;
const MATCH_SETS_TO_WIN = 2;

export function createBadmintonMatch(
  name: string,
  players: [Player, Player],
): Game {
  const firstSet = createEmptySet();

  return {
    id: createId("badminton"),
    name: name.trim() || `Badminton #${Date.now() % 10000}`,
    players,
    scores: toScoreRows([firstSet]),
    zoom: 100,
    isRankingVisible: true,
    type: "badminton",
    badminton: {
      bestOf: 3,
      servingSide: "left",
      sets: [firstSet],
    },
  };
}

export function getBadmintonSets(game: Game): BadmintonSet[] {
  return game.badminton?.sets?.length
    ? game.badminton.sets
    : game.scores.map((round) => ({
        left: Number.parseInt(round[0] ?? "0", 10) || 0,
        right: Number.parseInt(round[1] ?? "0", 10) || 0,
      }));
}

export function getBadmintonTotals(game: Game): number[] {
  const totals: [number, number] = [0, 0];

  for (const set of getBadmintonSets(game)) {
    totals[0] += set.left;
    totals[1] += set.right;
  }

  return totals;
}

export function getBadmintonSetWinner(set: BadmintonSet): BadmintonSide | null {
  const topScore = Math.max(set.left, set.right);
  const scoreGap = Math.abs(set.left - set.right);

  if ((topScore >= SET_TARGET && scoreGap >= 2) || topScore === SET_CAP) {
    return set.left > set.right ? "left" : "right";
  }

  return null;
}

export function getBadmintonSetWins(game: Game): Record<BadmintonSide, number> {
  return getBadmintonSets(game).reduce(
    (wins, set) => {
      const winner = getBadmintonSetWinner(set);

      if (winner) {
        wins[winner] += 1;
      }

      return wins;
    },
    { left: 0, right: 0 },
  );
}

export function getBadmintonMatchWinner(game: Game): Player | null {
  const wins = getBadmintonSetWins(game);

  if (wins.left >= MATCH_SETS_TO_WIN) {
    return game.players[0] ?? null;
  }

  if (wins.right >= MATCH_SETS_TO_WIN) {
    return game.players[1] ?? null;
  }

  return null;
}

export function getBadmintonCurrentSet(game: Game): BadmintonSet {
  return getBadmintonSets(game).at(-1) ?? createEmptySet();
}

export function getBadmintonStatus(game: Game): string {
  const winner = getBadmintonMatchWinner(game);

  if (winner) {
    return `Match selesai: ${winner.name}`;
  }

  const currentSet = getBadmintonCurrentSet(game);
  const setWinner = getBadmintonSetWinner(currentSet);

  if (setWinner) {
    return "Game selesai, lanjutkan game berikutnya";
  }

  if (currentSet.left >= 20 && currentSet.right >= 20) {
    return "Deuce, harus unggul 2 poin";
  }

  if (currentSet.left === SET_CAP - 1 || currentSet.right === SET_CAP - 1) {
    return "Game point terakhir";
  }

  return `Game ${getBadmintonSets(game).length}`;
}

export function updateBadmintonPoint(
  games: Game[],
  gameId: string,
  side: BadmintonSide,
  delta: 1 | -1,
): Game[] {
  return games.map((game) => {
    if (game.id !== gameId || game.type !== "badminton") {
      return game;
    }

    if (getBadmintonMatchWinner(game)) {
      return game;
    }

    const sets = getBadmintonSets(game);
    const setIndex = sets.length - 1;
    const currentSet = sets[setIndex] ?? createEmptySet();

    if (delta > 0 && getBadmintonSetWinner(currentSet)) {
      return game;
    }

    const nextSet = {
      ...currentSet,
      [side]: clampScore(currentSet[side] + delta),
    };
    const nextSets = sets.map((set, index) =>
      index === setIndex ? nextSet : set,
    );

    return withBadmintonSets(game, nextSets, side);
  });
}

export function appendBadmintonSet(games: Game[], gameId: string): Game[] {
  return games.map((game) => {
    if (game.id !== gameId || game.type !== "badminton") {
      return game;
    }

    if (getBadmintonMatchWinner(game)) {
      return game;
    }

    const sets = getBadmintonSets(game);
    const currentSet = sets.at(-1);

    if (!currentSet || !getBadmintonSetWinner(currentSet) || sets.length >= 3) {
      return game;
    }

    return withBadmintonSets(game, [...sets, createEmptySet()]);
  });
}

export function normalizeBadmintonGame(game: Game): Game {
  if (game.type !== "badminton") {
    return game;
  }

  const sets = getBadmintonSets(game);

  return withBadmintonSets(
    {
      ...game,
      players: game.players.slice(0, 2),
      badminton: {
        bestOf: 3,
        servingSide: game.badminton?.servingSide ?? "left",
        sets,
      },
    },
    sets.length ? sets : [createEmptySet()],
  );
}

function withBadmintonSets(
  game: Game,
  sets: BadmintonSet[],
  servingSide = game.badminton?.servingSide ?? "left",
): Game {
  return {
    ...game,
    scores: toScoreRows(sets),
    badminton: {
      bestOf: 3,
      servingSide,
      sets,
    },
  };
}

function createEmptySet(): BadmintonSet {
  return { left: 0, right: 0 };
}

function clampScore(score: number): number {
  return Math.min(SET_CAP, Math.max(0, score));
}

function toScoreRows(sets: BadmintonSet[]): string[][] {
  return sets.map((set) => [set.left.toString(), set.right.toString()]);
}
