import { Medal, TrendingUp } from "lucide-react";
import type { ArchivedGame, Game, Player } from "../types";
import { getBadmintonSetWins } from "../lib/badminton";
import { calculateTotals, formatScore } from "../lib/score";

type OverallRankingPanelProps = {
  activeGames: Game[];
  history: ArchivedGame[];
  players: Player[];
};

type OverallRanking = Player & {
  gamesPlayed: number;
  roundsPlayed: number;
  total: number;
  wins: number;
};

export function OverallRankingPanel({
  activeGames,
  history,
  players,
}: OverallRankingPanelProps) {
  const ranking = getOverallRanking(players, activeGames, history);
  const leader = ranking[0];

  return (
    <section className="panel overall-ranking-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Ranking keseluruhan</p>
          <h2>Performa pemain</h2>
        </div>
        <span className="panel-count">{ranking.length} pemain</span>
      </div>

      {leader ? (
        <div className="overall-leader">
          <div className="leader-icon" aria-hidden="true">
            <Medal size={22} />
          </div>
          <div>
            <span>Peringkat teratas</span>
            <strong style={{ color: leader.color }}>{leader.name}</strong>
          </div>
          <b className={leader.total < 0 ? "score-negative" : undefined}>
            {formatScore(leader.total)}
          </b>
        </div>
      ) : null}

      <div className="overall-ranking-list">
        {ranking.length === 0 ? (
          <p className="empty-state">
            Tambahkan pemain dan selesaikan permainan untuk melihat ranking.
          </p>
        ) : (
          ranking.slice(0, 5).map((player, index) => (
            <article className="overall-rank-row" key={player.id}>
              <span className="rank-number">{index + 1}</span>
              <div className="overall-rank-main">
                <strong style={{ color: player.color }}>{player.name}</strong>
                <span>
                  {player.gamesPlayed} main - {player.roundsPlayed} game
                </span>
              </div>
              <div className="overall-rank-score">
                <strong
                  className={player.total < 0 ? "score-negative" : undefined}
                >
                  {formatScore(player.total)}
                </strong>
                <span>
                  <TrendingUp size={13} />
                  {player.wins} menang
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function getOverallRanking(
  players: Player[],
  activeGames: Game[],
  history: ArchivedGame[],
): OverallRanking[] {
  const rankings = new Map<string, OverallRanking>();

  for (const player of players) {
    rankings.set(player.id, createRankingEntry(player));
  }

  for (const game of activeGames) {
    applyGameToRanking(rankings, game, 0);
  }

  for (const archive of history) {
    applyGameToRanking(rankings, archive.game, getWinCount(archive));
  }

  return [...rankings.values()]
    .filter((player) => player.gamesPlayed > 0 || players.length > 0)
    .sort((first, second) => {
      if (second.total !== first.total) {
        return second.total - first.total;
      }

      if (second.wins !== first.wins) {
        return second.wins - first.wins;
      }

      return second.gamesPlayed - first.gamesPlayed;
    });
}

function applyGameToRanking(
  rankings: Map<string, OverallRanking>,
  game: Game,
  winCounts: Map<string, number> | number,
): void {
  const totals = calculateTotals(game);
  const badmintonWins =
    game.type === "badminton" ? getBadmintonSetWins(game) : null;

  game.players.forEach((player, index) => {
    const entry = getRankingEntry(rankings, player);

    entry.total += totals[index] ?? 0;
    entry.gamesPlayed += 1;
    entry.roundsPlayed += game.scores.length;
    if (badmintonWins) {
      entry.wins += index === 0 ? badmintonWins.left : badmintonWins.right;
      return;
    }

    entry.wins +=
      typeof winCounts === "number"
        ? winCounts
        : (winCounts.get(player.id) ?? winCounts.get(player.name) ?? 0);
  });
}

function getRankingEntry(
  rankings: Map<string, OverallRanking>,
  player: Player,
): OverallRanking {
  const existing = rankings.get(player.id);

  if (existing) {
    return existing;
  }

  const entry = createRankingEntry(player);
  rankings.set(player.id, entry);

  return entry;
}

function createRankingEntry(player: Player): OverallRanking {
  return {
    ...player,
    gamesPlayed: 0,
    roundsPlayed: 0,
    total: 0,
    wins: 0,
  };
}

function getWinCount(archive: ArchivedGame): Map<string, number> {
  const winners = archive.winner
    .split("&")
    .map((winner) => winner.trim())
    .filter(Boolean);
  const counts = new Map<string, number>();

  for (const player of archive.game.players) {
    if (winners.includes(player.name)) {
      counts.set(player.id, 1);
      counts.set(player.name, 1);
    }
  }

  return counts;
}
