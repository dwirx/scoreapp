import { ArrowLeft, ArrowRight, Delete, X } from "lucide-react";
import type { Game, ScoreCell } from "../types";
import { calculateTotals, formatScore } from "../lib/score";

type VirtualKeypadProps = {
  activeCell: ScoreCell | null;
  games: Game[];
  onClose: () => void;
  onKeyPress: (key: string) => void;
};

const KEY_ROWS = [
  ["1", "2", "3", "hapus"],
  ["4", "5", "6", "-"],
  ["7", "8", "9", "."],
  ["back", "0", "next"],
];

export function VirtualKeypad({
  activeCell,
  games,
  onClose,
  onKeyPress,
}: VirtualKeypadProps) {
  const activeGame = games.find((game) => game.id === activeCell?.gameId);
  const totals = activeGame ? calculateTotals(activeGame) : [];

  return (
    <div className={activeCell ? "keypad" : "keypad hidden"}>
      <div className="keypad-shell">
        <div className="live-totals">
          {activeGame?.players.map((player, index) => (
            <div className="live-total" key={player.id}>
              <span>{player.name}</span>
              <strong
                style={{
                  color: (totals[index] ?? 0) < 0 ? "#f43f5e" : player.color,
                }}
              >
                {formatScore(totals[index] ?? 0)}
              </strong>
            </div>
          ))}
        </div>

        <div className="key-grid">
          {KEY_ROWS.flatMap((row) =>
            row.map((key) => (
              <button
                className={getKeyClassName(key)}
                key={key}
                onClick={() => onKeyPress(key)}
                type="button"
              >
                {renderKey(key)}
              </button>
            )),
          )}
        </div>

        <button className="done-action" onClick={onClose} type="button">
          <X size={17} />
          Selesai
        </button>
      </div>
    </div>
  );
}

function getKeyClassName(key: string): string {
  if (key === "0") {
    return "key-button wide";
  }

  if (key === "next") {
    return "key-button highlight";
  }

  if (key === "hapus") {
    return "key-button danger-key";
  }

  return "key-button";
}

function renderKey(key: string) {
  if (key === "hapus") {
    return <Delete size={20} />;
  }

  if (key === "back") {
    return <ArrowLeft size={20} />;
  }

  if (key === "next") {
    return <ArrowRight size={20} />;
  }

  return key;
}
