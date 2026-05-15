import { describe, expect, test } from "bun:test";
import type { Game } from "../types";
import {
  calculateTotals,
  getRanking,
  getWinner,
  normalizeScoreValue,
} from "./score";

const game: Game = {
  id: "game-test",
  name: "Tes",
  players: [
    { id: "p1", name: "Ani", color: "#38bdf8" },
    { id: "p2", name: "Budi", color: "#fb7185" },
  ],
  scores: [
    ["10", "-2"],
    ["5.5", "20"],
  ],
  zoom: 100,
  isRankingVisible: true,
};

describe("score helpers", () => {
  test("calculates player totals", () => {
    expect(calculateTotals(game)).toEqual([15.5, 18]);
  });

  test("sorts ranking by total score", () => {
    expect(getRanking(game).map((player) => player.name)).toEqual([
      "Budi",
      "Ani",
    ]);
  });

  test("finds the winner", () => {
    expect(getWinner(game)).toBe("Budi");
  });

  test("normalizes empty keypad values", () => {
    expect(normalizeScoreValue("")).toBe("0");
    expect(normalizeScoreValue("-")).toBe("0");
  });
});
