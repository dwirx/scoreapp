import { Minus, Plus, Trophy } from "lucide-react";
import type { Game, ScoreCell } from "../types";
import { formatScore, getRanking } from "../lib/score";
import { RankingPanel } from "./RankingPanel";
import { ScoreTable } from "./ScoreTable";

type GamePanelProps = {
  activeCell: ScoreCell | null;
  game: Game;
  onAddRound: (gameId: string) => void;
  onChangeZoom: (gameId: string, zoom: number) => void;
  onFinishGame: (gameId: string) => void;
  onOpenCell: (target: ScoreCell) => void;
  onToggleRanking: (gameId: string) => void;
};

export function GamePanel({
  activeCell,
  game,
  onAddRound,
  onChangeZoom,
  onFinishGame,
  onOpenCell,
  onToggleRanking,
}: GamePanelProps) {
  const ranking = getRanking(game);
  const leader = ranking[0];
  const filledScores = game.scores
    .flat()
    .filter((score) => score.trim() !== "").length;

  return (
    <section className="game-panel">
      <div className="game-command">
        <div>
          <p className="eyebrow">Permainan aktif</p>
          <h2>{game.name}</h2>
        </div>
        <div className="game-command-meta" aria-label="Ringkasan permainan">
          <span>{game.players.length} pemain</span>
          <span>{game.scores.length} ronde</span>
          <span>{filledScores} skor terisi</span>
        </div>
      </div>

      {leader ? (
        <div className="game-insight">
          <span>Pemimpin sementara</span>
          <strong style={{ color: leader.color }}>{leader.name}</strong>
          <b className={leader.total < 0 ? "score-negative" : undefined}>
            {formatScore(leader.total)}
          </b>
        </div>
      ) : null}

      <div className="tool-strip">
        <label>
          <span>Skala tabel</span>
          <strong>{game.zoom}%</strong>
        </label>
        <input
          max="160"
          min="70"
          onChange={(event) =>
            onChangeZoom(game.id, Number(event.target.value))
          }
          type="range"
          value={game.zoom}
        />
      </div>

      <ScoreTable activeCell={activeCell} game={game} onOpenCell={onOpenCell} />

      <RankingPanel game={game} onToggleRanking={onToggleRanking} />

      <div className="game-actions">
        <button
          className="secondary-action"
          onClick={() => onAddRound(game.id)}
          type="button"
        >
          <Plus size={18} />
          Tambah ronde
        </button>
        <button
          className="danger-action"
          onClick={() => onFinishGame(game.id)}
          type="button"
        >
          <Trophy size={18} />
          Selesaikan
        </button>
        <button
          className="quiet-action"
          onClick={() => onToggleRanking(game.id)}
          type="button"
        >
          <Minus size={18} />
          Ranking
        </button>
      </div>
    </section>
  );
}
