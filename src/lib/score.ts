import type { Game, Player, RankedPlayer, ScoreCell } from "../types";
import { getBadmintonMatchWinner, getBadmintonTotals } from "./badminton";
import { createId } from "./id";

export function createGame(name: string, players: Player[]): Game {
  return {
    id: createId("game"),
    name: name.trim() || `Permainan #${Date.now() % 10000}`,
    players,
    scores: Array.from({ length: 3 }, () => players.map(() => "")),
    zoom: 100,
    isRankingVisible: true,
    type: "cards",
  };
}

export function calculateTotals(game: Game): number[] {
  if (game.type === "badminton") {
    return getBadmintonTotals(game);
  }

  return game.scores.reduce(
    (totals, round) =>
      round.map(
        (score, index) =>
          (totals[index] ?? 0) + (Number.parseFloat(score) || 0),
      ),
    game.players.map(() => 0),
  );
}

export function getRanking(game: Game): RankedPlayer[] {
  const totals = calculateTotals(game);

  return game.players
    .map((player, index) => ({
      ...player,
      total: totals[index] ?? 0,
    }))
    .sort((first, second) => second.total - first.total);
}

export function getWinner(game: Game): string {
  if (game.type === "badminton") {
    const matchWinner = getBadmintonMatchWinner(game);

    if (matchWinner) {
      return matchWinner.name;
    }
  }

  const totals = calculateTotals(game);
  const highestScore = Math.max(...totals);

  return game.players
    .filter((_, index) => totals[index] === highestScore)
    .map((player) => player.name)
    .join(" & ");
}

export function formatScore(score: number): string {
  return Number(score.toFixed(2)).toString();
}

export function normalizeScoreValue(value: string): string {
  if (value === "" || value === "-") {
    return "0";
  }

  return value;
}

export function getAdjacentCell(
  game: Game,
  current: ScoreCell,
  direction: "back" | "next",
): ScoreCell | null {
  const isNext = direction === "next";
  let nextRound = current.roundIndex;
  let nextPlayer = current.playerIndex + (isNext ? 1 : -1);

  if (nextPlayer >= game.players.length) {
    nextPlayer = 0;
    nextRound += 1;
  }

  if (nextPlayer < 0) {
    nextPlayer = game.players.length - 1;
    nextRound -= 1;
  }

  if (nextRound < 0 || nextRound >= game.scores.length) {
    return null;
  }

  return {
    gameId: game.id,
    roundIndex: nextRound,
    playerIndex: nextPlayer,
  };
}

export function updateScore(
  games: Game[],
  target: ScoreCell,
  value: string,
): Game[] {
  return games.map((game) => {
    if (game.id !== target.gameId) {
      return game;
    }

    return {
      ...game,
      scores: game.scores.map((round, roundIndex) => {
        if (roundIndex !== target.roundIndex) {
          return round;
        }

        return round.map((score, playerIndex) =>
          playerIndex === target.playerIndex ? value : score,
        );
      }),
    };
  });
}

export function appendRound(games: Game[], gameId: string): Game[] {
  return games.map((game) => {
    if (game.id !== gameId) {
      return game;
    }

    return {
      ...game,
      scores: [...game.scores, game.players.map(() => "")],
    };
  });
}
