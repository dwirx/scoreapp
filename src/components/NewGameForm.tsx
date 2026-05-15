import { Plus } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import type { Player } from "../types";

type NewGameFormProps = {
  players: Player[];
  onCreateGame: (name: string, playerIds: string[]) => void;
  onCreateRealtimeGame?: (name: string, playerIds: string[]) => Promise<void>;
};

export function NewGameForm({
  players,
  onCreateGame,
  onCreateRealtimeGame,
}: NewGameFormProps) {
  const [gameName, setGameName] = useState("");
  const [isCreatingRealtime, setIsCreatingRealtime] = useState(false);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);

  function togglePlayer(playerId: string): void {
    setSelectedPlayers((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (selectedPlayers.length < 2) {
      alert("Pilih minimal 2 pemain.");
      return;
    }

    onCreateGame(gameName, selectedPlayers);
    setGameName("");
    setSelectedPlayers([]);
  }

  async function handleRealtimeCreate(): Promise<void> {
    if (!onCreateRealtimeGame) {
      return;
    }

    if (selectedPlayers.length < 2) {
      alert("Pilih minimal 2 pemain.");
      return;
    }

    setIsCreatingRealtime(true);

    try {
      await onCreateRealtimeGame(gameName, selectedPlayers);
      setGameName("");
      setSelectedPlayers([]);
    } finally {
      setIsCreatingRealtime(false);
    }
  }

  return (
    <section className="panel new-game-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Setup</p>
          <h2>Buat permainan baru</h2>
        </div>
        <span className="panel-count">{selectedPlayers.length} dipilih</span>
      </div>

      <form className="stack" onSubmit={handleSubmit}>
        <div className="field-block">
          <label className="field-label" htmlFor="game-name">
            Nama permainan
          </label>
          <input
            className="field"
            id="game-name"
            onChange={(event) => setGameName(event.target.value)}
            placeholder="Contoh: Meja Jumat"
            type="text"
            value={gameName}
          />
        </div>

        <div className="picker-block">
          <div className="picker-head">
            <span>Pilih pemain</span>
            <span>{players.length} tersedia</span>
          </div>
          <div className="player-picker">
            {players.length === 0 ? (
              <p className="empty-state">Belum ada pemain.</p>
            ) : (
              players.map((player) => (
                <label className="choice" key={player.id}>
                  <input
                    checked={selectedPlayers.includes(player.id)}
                    onChange={() => togglePlayer(player.id)}
                    type="checkbox"
                  />
                  <span
                    className="color-dot"
                    style={{ backgroundColor: player.color }}
                  />
                  <span>{player.name}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="form-actions">
          <button className="primary-action" type="submit">
            <Plus size={18} />
            Buat lokal
          </button>
          {onCreateRealtimeGame ? (
            <button
              className="secondary-action"
              disabled={isCreatingRealtime}
              onClick={handleRealtimeCreate}
              type="button"
            >
              <Plus size={18} />
              {isCreatingRealtime ? "Membuat..." : "Buat realtime"}
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
