import type { ArchivedGame, BadmintonSide, Game, ScoreCell } from "../types";
import { appendBadmintonSet, updateBadmintonPoint } from "./badminton";
import {
  appendRound,
  getWinner,
  normalizeScoreValue,
  updateScore,
} from "./score";

export type RoomConnectionStatus =
  | "connecting"
  | "error"
  | "live"
  | "offline"
  | "reconnecting";

export type RoomState = {
  roomId: string;
  version: number;
  game: Game;
  history: ArchivedGame[];
  updatedAt: string;
};

export type RoomSummary = {
  createdAt: string;
  isFinished: boolean;
  name: string;
  players: string[];
  roomId: string;
  type: "badminton" | "cards";
  updatedAt: string;
  version: number;
  winner: string | null;
};

export type RoomAction =
  | {
      type: "append-badminton-set";
      gameId: string;
    }
  | {
      type: "append-card-round";
      gameId: string;
    }
  | {
      type: "finish-game";
      gameId: string;
    }
  | {
      type: "set-card-zoom";
      gameId: string;
      zoom: number;
    }
  | {
      type: "toggle-card-ranking";
      gameId: string;
    }
  | {
      type: "update-badminton-score";
      delta: 1 | -1;
      gameId: string;
      side: BadmintonSide;
    }
  | {
      type: "update-card-score";
      cell: ScoreCell;
      value: string;
    };

export type RoomMessage =
  | {
      state: RoomState;
      type: "snapshot";
    }
  | {
      message: string;
      type: "error";
    };

export function createRoomState(
  roomId: string,
  game: Game,
  now = new Date().toISOString(),
): RoomState {
  return {
    roomId,
    version: 1,
    game,
    history: [],
    updatedAt: now,
  };
}

export function createRoomSummary(
  state: RoomState,
  createdAt = state.updatedAt,
): RoomSummary {
  const finishedArchive = state.history.find(
    (archive) => archive.id === state.game.id,
  );

  return {
    createdAt,
    isFinished: Boolean(finishedArchive),
    name: state.game.name,
    players: state.game.players.map((player) => player.name),
    roomId: state.roomId,
    type: state.game.type === "badminton" ? "badminton" : "cards",
    updatedAt: state.updatedAt,
    version: state.version,
    winner: finishedArchive?.winner ?? null,
  };
}

export function applyRoomAction(
  state: RoomState,
  action: RoomAction,
  now = new Date().toISOString(),
): RoomState {
  if (action.type === "update-card-score") {
    if (action.cell.gameId !== state.game.id) {
      return state;
    }
  } else if (action.gameId !== state.game.id) {
    return state;
  }

  const isFinished = state.history.some(
    (archive) => archive.id === state.game.id,
  );

  if (isFinished && action.type !== "set-card-zoom") {
    return state;
  }

  const nextState = reduceRoomState(state, action, now);

  if (nextState === state || isSameRoomPayload(state, nextState)) {
    return state;
  }

  return {
    ...nextState,
    version: state.version + 1,
    updatedAt: now,
  };
}

function reduceRoomState(
  state: RoomState,
  action: RoomAction,
  now: string,
): RoomState {
  switch (action.type) {
    case "append-badminton-set":
      if (state.game.type !== "badminton") {
        return state;
      }

      return {
        ...state,
        game: appendBadmintonSet([state.game], action.gameId)[0] ?? state.game,
      };

    case "append-card-round":
      if (state.game.type === "badminton") {
        return state;
      }

      return {
        ...state,
        game: appendRound([state.game], action.gameId)[0] ?? state.game,
      };

    case "finish-game":
      if (state.history.some((archive) => archive.id === state.game.id)) {
        return state;
      }

      return {
        ...state,
        history: [
          ...state.history,
          {
            id: state.game.id,
            name: state.game.name,
            completedAt: formatArchiveDate(now),
            game: state.game,
            winner: getWinner(state.game),
          },
        ],
      };

    case "set-card-zoom":
      if (state.game.type === "badminton") {
        return state;
      }

      return {
        ...state,
        game: {
          ...state.game,
          zoom: clampZoom(action.zoom),
        },
      };

    case "toggle-card-ranking":
      if (state.game.type === "badminton") {
        return state;
      }

      return {
        ...state,
        game: {
          ...state.game,
          isRankingVisible: !state.game.isRankingVisible,
        },
      };

    case "update-badminton-score":
      if (state.game.type !== "badminton") {
        return state;
      }

      return {
        ...state,
        game:
          updateBadmintonPoint(
            [state.game],
            action.gameId,
            action.side,
            action.delta,
          )[0] ?? state.game,
      };

    case "update-card-score":
      if (state.game.type === "badminton") {
        return state;
      }

      return {
        ...state,
        game:
          updateScore(
            [state.game],
            action.cell,
            normalizeScoreValue(action.value),
          )[0] ?? state.game,
      };
  }
}

function clampZoom(zoom: number): number {
  return Math.min(160, Math.max(70, Math.round(zoom)));
}

function formatArchiveDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function isSameRoomPayload(current: RoomState, next: RoomState): boolean {
  return (
    JSON.stringify(current.game) === JSON.stringify(next.game) &&
    JSON.stringify(current.history) === JSON.stringify(next.history)
  );
}
