import { describe, expect, test } from "bun:test";
import type { Player } from "../types";
import {
  appendBadmintonSet,
  createBadmintonMatch,
  getBadmintonMatchWinner,
  getBadmintonSetWinner,
  getBadmintonSetWins,
  updateBadmintonPoint,
} from "./badminton";

const players: [Player, Player] = [
  { id: "p1", name: "Ani", color: "#38bdf8" },
  { id: "p2", name: "Budi", color: "#fb7185" },
];

describe("badminton helpers", () => {
  test("uses 21 points with 2-point lead", () => {
    expect(getBadmintonSetWinner({ left: 21, right: 19 })).toBe("left");
    expect(getBadmintonSetWinner({ left: 21, right: 20 })).toBeNull();
  });

  test("uses 30 as the score cap", () => {
    expect(getBadmintonSetWinner({ left: 30, right: 29 })).toBe("left");
  });

  test("tracks set wins and match winner", () => {
    const match = {
      ...createBadmintonMatch("Tes", players),
      badminton: {
        bestOf: 3 as const,
        servingSide: "left" as const,
        sets: [
          { left: 21, right: 18 },
          { left: 20, right: 22 },
          { left: 30, right: 29 },
        ],
      },
      scores: [
        ["21", "18"],
        ["20", "22"],
        ["30", "29"],
      ],
    };

    expect(getBadmintonSetWins(match)).toEqual({ left: 2, right: 1 });
    expect(getBadmintonMatchWinner(match)?.name).toBe("Ani");
  });

  test("updates active set points", () => {
    const match = createBadmintonMatch("Tes", players);
    const updatedMatch = updateBadmintonPoint([match], match.id, "left", 1)[0];

    expect(updatedMatch?.badminton?.sets[0]?.left).toBe(1);
  });

  test("appends next set only after current set finishes", () => {
    const match = {
      ...createBadmintonMatch("Tes", players),
      badminton: {
        bestOf: 3 as const,
        servingSide: "left" as const,
        sets: [{ left: 21, right: 19 }],
      },
      scores: [["21", "19"]],
    };

    const updatedMatch = appendBadmintonSet([match], match.id)[0];

    expect(updatedMatch?.badminton?.sets).toHaveLength(2);
  });
});
