import { ChevronDown, ChevronUp } from "lucide-react";
import type { Game } from "../types";
import { formatScore, getRanking } from "../lib/score";

type RankingPanelProps = {
  game: Game;
  onToggleRanking: (gameId: string) => void;
};

export function RankingPanel({ game, onToggleRanking }: RankingPanelProps) {
  const ranking = getRanking(game);

  return (
    <section className="ranking-panel">
      <div className="ranking-heading">
        <div>
          <p className="panel-kicker">Live total</p>
          <h2>Papan peringkat</h2>
        </div>
        <button
          className="quiet-action"
          onClick={() => onToggleRanking(game.id)}
          type="button"
        >
          {game.isRankingVisible ? (
            <ChevronUp size={17} />
          ) : (
            <ChevronDown size={17} />
          )}
          {game.isRankingVisible ? "Sembunyikan" : "Tampilkan"}
        </button>
      </div>

      {game.isRankingVisible ? (
        <div className="ranking-list">
          {ranking.map((player, index) => (
            <div className="ranking-row" key={player.id}>
              <span className="rank-number">{index + 1}</span>
              <span className="rank-name" style={{ color: player.color }}>
                {player.name}
              </span>
              <strong
                className={player.total < 0 ? "score-negative" : undefined}
              >
                {formatScore(player.total)}
              </strong>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
