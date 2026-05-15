import { useEffect } from "react";
import type { Game, ScoreCell } from "../types";
import { calculateTotals, formatScore } from "../lib/score";

type ScoreTableProps = {
  activeCell: ScoreCell | null;
  game: Game;
  onOpenCell: (target: ScoreCell) => void;
};

function isActiveCell(
  activeCell: ScoreCell | null,
  gameId: string,
  roundIndex: number,
  playerIndex: number,
): boolean {
  return (
    activeCell?.gameId === gameId &&
    activeCell.roundIndex === roundIndex &&
    activeCell.playerIndex === playerIndex
  );
}

export function ScoreTable({ activeCell, game, onOpenCell }: ScoreTableProps) {
  const totals = calculateTotals(game);

  useEffect(() => {
    if (!activeCell || activeCell.gameId !== game.id) {
      return;
    }

    const activeRow = document.querySelector(
      `[data-cell-key="${game.id}-${activeCell.roundIndex}-${activeCell.playerIndex}"]`,
    );

    activeRow?.closest("tr")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [activeCell, game.id]);

  return (
    <div className="score-shell">
      <div className="score-scroll">
        <table
          className="score-table"
          style={{ transform: `scale(${game.zoom / 100})` }}
        >
          <thead>
            <tr className="top-total-row">
              <th>Total</th>
              {game.players.map((player, index) => (
                <th key={player.id}>
                  <span
                    className="total-score"
                    style={{
                      color:
                        (totals[index] ?? 0) < 0 ? "#f43f5e" : player.color,
                    }}
                  >
                    {formatScore(totals[index] ?? 0)}
                  </span>
                  <small>{player.name}</small>
                </th>
              ))}
            </tr>
            <tr className="name-row">
              <th>Ronde</th>
              {game.players.map((player, index) => (
                <th
                  className={
                    activeCell?.gameId === game.id &&
                    activeCell.playerIndex === index
                      ? "column-active"
                      : undefined
                  }
                  key={player.id}
                  style={{ borderColor: player.color, color: player.color }}
                >
                  {player.name}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {game.scores.map((round, roundIndex) => (
              <tr
                className={
                  activeCell?.gameId === game.id &&
                  activeCell.roundIndex === roundIndex
                    ? "round-active"
                    : undefined
                }
                key={`${game.id}-round-${roundIndex}`}
              >
                <td>{roundIndex + 1}</td>
                {game.players.map((player, playerIndex) => {
                  const active = isActiveCell(
                    activeCell,
                    game.id,
                    roundIndex,
                    playerIndex,
                  );

                  return (
                    <td
                      className={
                        activeCell?.gameId === game.id &&
                        activeCell.playerIndex === playerIndex
                          ? "column-active"
                          : undefined
                      }
                      key={`${game.id}-${roundIndex}-${player.id}`}
                    >
                      <button
                        className={
                          active ? "score-input active" : "score-input"
                        }
                        data-cell-key={`${game.id}-${roundIndex}-${playerIndex}`}
                        onClick={() =>
                          onOpenCell({
                            gameId: game.id,
                            roundIndex,
                            playerIndex,
                          })
                        }
                        type="button"
                      >
                        {round[playerIndex] || "0"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <th>Total</th>
              {game.players.map((player, index) => (
                <td
                  className={
                    activeCell?.gameId === game.id &&
                    activeCell.playerIndex === index
                      ? "column-active"
                      : undefined
                  }
                  key={`${game.id}-bottom-${player.id}`}
                >
                  <span
                    className="bottom-total"
                    style={{
                      color:
                        (totals[index] ?? 0) < 0 ? "#f43f5e" : player.color,
                    }}
                  >
                    {formatScore(totals[index] ?? 0)}
                  </span>
                  <small>{player.name}</small>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
