import { describe, expect, test } from "bun:test";
import type { Player } from "../types";
import { createBadmintonMatch } from "./badminton";
import { createGame } from "./score";
import {
  applyRoomAction,
  createRoomState,
  createRoomSummary,
} from "./realtime";

const players: [Player, Player] = [
  { id: "p1", name: "Ani", color: "#38bdf8" },
  { id: "p2", name: "Budi", color: "#fb7185" },
];

describe("realtime room reducer", () => {
  test("updates card score and increments version", () => {
    const game = createGame("Tes kartu", players);
    const state = createRoomState("ROOM1", game, "2026-05-16T00:00:00.000Z");
    const next = applyRoomAction(
      state,
      {
        type: "update-card-score",
        cell: { gameId: game.id, playerIndex: 0, roundIndex: 0 },
        value: "12",
      },
      "2026-05-16T00:00:01.000Z",
    );

    expect(next.game.scores[0]?.[0]).toBe("12");
    expect(next.version).toBe(2);
  });

  test("appends card round", () => {
    const game = createGame("Tes kartu", players);
    const state = createRoomState("ROOM1", game);
    const next = applyRoomAction(state, {
      type: "append-card-round",
      gameId: game.id,
    });

    expect(next.game.scores).toHaveLength(4);
  });

  test("updates badminton score", () => {
    const game = createBadmintonMatch("Tes badminton", players);
    const state = createRoomState("ROOM1", game);
    const next = applyRoomAction(state, {
      type: "update-badminton-score",
      delta: 1,
      gameId: game.id,
      side: "left",
    });

    expect(next.game.badminton?.sets[0]?.left).toBe(1);
  });

  test("appends badminton set after set is finished", () => {
    const game = {
      ...createBadmintonMatch("Tes badminton", players),
      badminton: {
        bestOf: 3 as const,
        servingSide: "left" as const,
        sets: [{ left: 21, right: 19 }],
      },
      scores: [["21", "19"]],
    };
    const state = createRoomState("ROOM1", game);
    const next = applyRoomAction(state, {
      type: "append-badminton-set",
      gameId: game.id,
    });

    expect(next.game.badminton?.sets).toHaveLength(2);
  });

  test("archives finished room and locks later score changes", () => {
    const game = createGame("Tes kartu", players);
    const state = createRoomState("ROOM1", game);
    const finished = applyRoomAction(state, {
      type: "finish-game",
      gameId: game.id,
    });
    const afterScore = applyRoomAction(finished, {
      type: "update-card-score",
      cell: { gameId: game.id, playerIndex: 0, roundIndex: 0 },
      value: "99",
    });

    expect(finished.history).toHaveLength(1);
    expect(finished.version).toBe(2);
    expect(afterScore).toBe(finished);
  });

  test("summarizes room state for admin listing", () => {
    const game = createGame("Tes kartu", players);
    const state = createRoomState("ROOM1", game, "2026-05-16T00:00:00.000Z");
    const finished = applyRoomAction(
      state,
      {
        type: "finish-game",
        gameId: game.id,
      },
      "2026-05-16T00:01:00.000Z",
    );

    expect(createRoomSummary(finished, state.updatedAt)).toEqual({
      createdAt: "2026-05-16T00:00:00.000Z",
      isFinished: true,
      name: "Tes kartu",
      players: ["Ani", "Budi"],
      roomId: "ROOM1",
      type: "cards",
      updatedAt: "2026-05-16T00:01:00.000Z",
      version: 2,
      winner: "Ani & Budi",
    });
  });
});
