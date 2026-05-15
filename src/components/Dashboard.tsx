import { Club, Trophy } from "lucide-react";
import { useState } from "react";
import type { ArchivedGame, Game, Player } from "../types";
import { HistoryPanel } from "./HistoryPanel";
import { NewBadmintonForm } from "./NewBadmintonForm";
import { NewGameForm } from "./NewGameForm";
import { OverallRankingPanel } from "./OverallRankingPanel";
import { PlayerManager } from "./PlayerManager";

type DashboardProps = {
  activeGames: Game[];
  history: ArchivedGame[];
  players: Player[];
  onAddPlayer: (name: string) => void;
  onCreateBadminton: (
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ) => void;
  onCreateGame: (name: string, playerIds: string[]) => void;
  onCreateRealtimeBadminton: (
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ) => Promise<void>;
  onCreateRealtimeGame: (name: string, playerIds: string[]) => Promise<void>;
  onDeletePlayer: (playerId: string) => void;
  onRenamePlayer: (playerId: string, name: string) => void;
  onResumeGame: (archiveId: string) => void;
};

type SetupMode = "badminton" | "cards";

export function Dashboard({
  activeGames,
  history,
  players,
  onAddPlayer,
  onCreateBadminton,
  onCreateGame,
  onCreateRealtimeBadminton,
  onCreateRealtimeGame,
  onDeletePlayer,
  onRenamePlayer,
  onResumeGame,
}: DashboardProps) {
  const [setupMode, setSetupMode] = useState<SetupMode>("cards");
  const activeRounds = activeGames.reduce(
    (total, game) => total + game.scores.length,
    0,
  );

  return (
    <section className="dashboard">
      <div className="dashboard-hero">
        <div>
          <p className="eyebrow">Dashboard meja</p>
          <h2>Atur pemain dan mulai hitung ronde tanpa jeda.</h2>
        </div>
        <div className="dashboard-metrics" aria-label="Ringkasan dashboard">
          <div>
            <span>Pemain</span>
            <strong>{players.length}</strong>
          </div>
          <div>
            <span>Riwayat</span>
            <strong>{history.length}</strong>
          </div>
          <div>
            <span>Aktif</span>
            <strong>{activeGames.length}</strong>
          </div>
          <div>
            <span>Ronde/game</span>
            <strong>{activeRounds}</strong>
          </div>
        </div>
      </div>
      <div className="dashboard-main">
        <section className="panel setup-mode-panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Mode hitung</p>
              <h2>Pilih jenis skor</h2>
            </div>
            <span className="panel-count">
              {setupMode === "cards" ? "Kartu" : "Badminton"}
            </span>
          </div>

          <div className="setup-mode-list" role="list">
            <button
              className={
                setupMode === "cards"
                  ? "setup-mode-option active"
                  : "setup-mode-option"
              }
              onClick={() => setSetupMode("cards")}
              type="button"
            >
              <span className="setup-mode-icon" aria-hidden="true">
                <Club size={20} />
              </span>
              <span>
                <strong>Hitungan kartu</strong>
                <small>Ronde bebas, banyak pemain, total otomatis.</small>
              </span>
            </button>

            <button
              className={
                setupMode === "badminton"
                  ? "setup-mode-option active"
                  : "setup-mode-option"
              }
              onClick={() => setSetupMode("badminton")}
              type="button"
            >
              <span className="setup-mode-icon" aria-hidden="true">
                <Trophy size={20} />
              </span>
              <span>
                <strong>Skor badminton</strong>
                <small>Best of 3, deuce, batas 30, dua pemain.</small>
              </span>
            </button>
          </div>
        </section>

        {setupMode === "badminton" ? (
          <NewBadmintonForm
            players={players}
            onCreateBadminton={onCreateBadminton}
            onCreateRealtimeBadminton={onCreateRealtimeBadminton}
          />
        ) : (
          <NewGameForm
            players={players}
            onCreateGame={onCreateGame}
            onCreateRealtimeGame={onCreateRealtimeGame}
          />
        )}

        <OverallRankingPanel
          activeGames={activeGames}
          history={history}
          players={players}
        />
        <PlayerManager
          players={players}
          onAddPlayer={onAddPlayer}
          onDeletePlayer={onDeletePlayer}
          onRenamePlayer={onRenamePlayer}
        />
      </div>
      <HistoryPanel history={history} onResumeGame={onResumeGame} />
    </section>
  );
}
