import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import type { Player } from "../types";

type PlayerManagerProps = {
  players: Player[];
  onAddPlayer: (name: string) => void;
  onDeletePlayer: (playerId: string) => void;
  onRenamePlayer: (playerId: string, name: string) => void;
};

export function PlayerManager({
  players,
  onAddPlayer,
  onDeletePlayer,
  onRenamePlayer,
}: PlayerManagerProps) {
  const [newPlayerName, setNewPlayerName] = useState("");
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  function handleAddPlayer(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onAddPlayer(newPlayerName);
    setNewPlayerName("");
  }

  function startEditing(player: Player): void {
    setEditingPlayerId(player.id);
    setEditingName(player.name);
  }

  function saveEditing(): void {
    if (!editingPlayerId) {
      return;
    }

    onRenamePlayer(editingPlayerId, editingName);
    setEditingPlayerId(null);
    setEditingName("");
  }

  return (
    <section className="panel">
      <div className="panel-heading accent-cyan">
        <div>
          <p className="panel-kicker">Roster</p>
          <h2>Daftar pemain</h2>
        </div>
        <span className="panel-count">{players.length} pemain</span>
      </div>

      <form className="inline-form" onSubmit={handleAddPlayer}>
        <div className="field-block">
          <label className="field-label" htmlFor="new-player-name">
            Nama pemain baru
          </label>
          <input
            className="field"
            id="new-player-name"
            onChange={(event) => setNewPlayerName(event.target.value)}
            placeholder="Masukkan nama"
            required
            type="text"
            value={newPlayerName}
          />
        </div>
        <button className="icon-action strong" type="submit">
          <Plus size={18} />
          Tambah
        </button>
      </form>

      <div className="player-list">
        {players.length === 0 ? (
          <p className="empty-state">Belum ada pemain.</p>
        ) : (
          players.map((player) => (
            <div className="player-row" key={player.id}>
              <span
                className="color-dot"
                style={{ backgroundColor: player.color }}
              />

              {editingPlayerId === player.id ? (
                <input
                  autoFocus
                  className="field compact"
                  onChange={(event) => setEditingName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      saveEditing();
                    }

                    if (event.key === "Escape") {
                      setEditingPlayerId(null);
                    }
                  }}
                  value={editingName}
                />
              ) : (
                <span className="player-name">{player.name}</span>
              )}

              <div className="row-actions">
                {editingPlayerId === player.id ? (
                  <>
                    <button
                      aria-label="Simpan nama"
                      className="ghost-action success"
                      onClick={saveEditing}
                      type="button"
                    >
                      <Check size={17} />
                    </button>
                    <button
                      aria-label="Batal edit"
                      className="ghost-action"
                      onClick={() => setEditingPlayerId(null)}
                      type="button"
                    >
                      <X size={17} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      aria-label="Edit pemain"
                      className="ghost-action"
                      onClick={() => startEditing(player)}
                      type="button"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      aria-label="Hapus pemain"
                      className="ghost-action danger"
                      onClick={() => onDeletePlayer(player.id)}
                      type="button"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
