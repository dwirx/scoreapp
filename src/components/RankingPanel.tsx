import { ChevronDown, ChevronUp } from "lucide-react";
import type { Game } from "../types";
import { formatScore, getRanking } from "../lib/score";

type RankingPanelProps = {
  game: Game;
  onToggleRanking: (gameId: string) => void;
};

export function RankingPanel({ game, onToggleRanking }: RankingPanelProps) {
  const ranking = getRanking(game);
  const leaderTotal = ranking[0]?.total ?? 0;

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
          {ranking.map((player, index) => {
            const playerIndex = game.players.findIndex(
              (gamePlayer) => gamePlayer.id === player.id,
            );
            const filledScores = game.scores.filter(
              (round) => round[playerIndex]?.trim() !== "",
            ).length;
            const gap = leaderTotal - player.total;

            return (
              <div className="ranking-row" key={player.id}>
                <span className="rank-number">{index + 1}</span>
                <div className="rank-player">
                  <span className="rank-name" style={{ color: player.color }}>
                    {player.name}
                  </span>
                  <small>
                    {filledScores}/{game.scores.length} ronde terisi
                  </small>
                </div>
                <div className="ranking-score-block">
                  <strong
                    className={player.total < 0 ? "score-negative" : undefined}
                  >
                    {formatScore(player.total)}
                  </strong>
                  <span>{gap === 0 ? "Pimpinan" : `-${formatScore(gap)}`}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
