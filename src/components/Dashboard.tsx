import type { ArchivedGame, Player } from "../types";
import { HistoryPanel } from "./HistoryPanel";
import { NewGameForm } from "./NewGameForm";
import { PlayerManager } from "./PlayerManager";

type DashboardProps = {
  history: ArchivedGame[];
  players: Player[];
  onAddPlayer: (name: string) => void;
  onCreateGame: (name: string, playerIds: string[]) => void;
  onDeletePlayer: (playerId: string) => void;
  onRenamePlayer: (playerId: string, name: string) => void;
  onResumeGame: (archiveId: string) => void;
};

export function Dashboard({
  history,
  players,
  onAddPlayer,
  onCreateGame,
  onDeletePlayer,
  onRenamePlayer,
  onResumeGame,
}: DashboardProps) {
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
        </div>
      </div>
      <div className="dashboard-main">
        <NewGameForm players={players} onCreateGame={onCreateGame} />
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
