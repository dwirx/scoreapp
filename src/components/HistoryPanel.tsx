import { ChevronDown, ChevronUp, Play, Trophy } from "lucide-react";
import { useState } from "react";
import type { ArchivedGame } from "../types";
import { getBadmintonSetWins } from "../lib/badminton";
import { calculateTotals, formatScore, getRanking } from "../lib/score";

type HistoryPanelProps = {
  history: ArchivedGame[];
  onResumeGame: (archiveId: string) => void;
};

export function HistoryPanel({ history, onResumeGame }: HistoryPanelProps) {
  const [expandedArchiveId, setExpandedArchiveId] = useState<string | null>(
    null,
  );
  const orderedHistory = [...history].reverse();

  return (
    <section className="panel history-panel">
      <div className="panel-heading accent-green">
        <div>
          <p className="panel-kicker">Arsip</p>
          <h2>Riwayat permainan</h2>
        </div>
        <span className="panel-count">{history.length} selesai</span>
      </div>

      <div className="history-list">
        {history.length === 0 ? (
          <p className="empty-state">Belum ada riwayat permainan.</p>
        ) : (
          orderedHistory.map((archive) => {
            const isExpanded = expandedArchiveId === archive.id;
            const totals = calculateTotals(archive.game);
            const filledScores = countFilledScores(archive);
            const isBadminton = archive.game.type === "badminton";
            const setWins = isBadminton
              ? getBadmintonSetWins(archive.game)
              : null;

            return (
              <article className="history-card" key={archive.id}>
                <div className="history-card-top">
                  <div>
                    <h3>{archive.name}</h3>
                    <p>{archive.completedAt}</p>
                  </div>
                  <div className="winner-line">
                    <Trophy size={18} />
                    <span>{archive.winner}</span>
                  </div>
                </div>

                <div className="history-stats" aria-label="Statistik riwayat">
                  <div>
                    <span>Pemain</span>
                    <strong>{archive.game.players.length}</strong>
                  </div>
                  <div>
                    <span>{isBadminton ? "Game" : "Ronde"}</span>
                    <strong>{archive.game.scores.length}</strong>
                  </div>
                  <div>
                    <span>{isBadminton ? "Set menang" : "Skor terisi"}</span>
                    <strong>
                      {setWins
                        ? `${setWins.left}-${setWins.right}`
                        : filledScores}
                    </strong>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="history-detail">
                    <div className="history-ranking">
                      {getRanking(archive.game).map((player, index) => (
                        <div className="history-rank-row" key={player.id}>
                          <span>{index + 1}</span>
                          <strong style={{ color: player.color }}>
                            {player.name}
                          </strong>
                          <b
                            className={
                              player.total < 0 ? "score-negative" : undefined
                            }
                          >
                            {formatScore(player.total)}
                          </b>
                        </div>
                      ))}
                    </div>

                    <div className="history-score-scroll">
                      <table className="history-score-table">
                        <thead>
                          <tr>
                            <th>{isBadminton ? "Game" : "Ronde"}</th>
                            {archive.game.players.map((player, index) => (
                              <th key={player.id}>
                                <span style={{ color: player.color }}>
                                  {player.name}
                                </span>
                                <small>{formatScore(totals[index] ?? 0)}</small>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {archive.game.scores.map((round, roundIndex) => (
                            <tr key={`${archive.id}-round-${roundIndex}`}>
                              <td>{roundIndex + 1}</td>
                              {archive.game.players.map((player, index) => (
                                <td
                                  key={`${archive.id}-${roundIndex}-${player.id}`}
                                >
                                  {round[index] || "0"}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                <div className="history-actions">
                  <button
                    className="quiet-action"
                    onClick={() =>
                      setExpandedArchiveId(isExpanded ? null : archive.id)
                    }
                    type="button"
                  >
                    {isExpanded ? (
                      <ChevronUp size={17} />
                    ) : (
                      <ChevronDown size={17} />
                    )}
                    {isExpanded ? "Tutup detail" : "Lihat detail"}
                  </button>
                  <button
                    className="secondary-action"
                    onClick={() => onResumeGame(archive.id)}
                    type="button"
                  >
                    <Play size={17} />
                    Lanjutkan
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

function countFilledScores(archive: ArchivedGame): number {
  return archive.game.scores.flat().filter((score) => score.trim() !== "")
    .length;
}
