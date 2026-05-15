import { Plus } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import type { Player } from "../types";

type NewBadmintonFormProps = {
  players: Player[];
  onCreateBadminton: (
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ) => void;
  onCreateRealtimeBadminton?: (
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ) => Promise<void>;
};

export function NewBadmintonForm({
  players,
  onCreateBadminton,
  onCreateRealtimeBadminton,
}: NewBadmintonFormProps) {
  const [matchName, setMatchName] = useState("");
  const [isCreatingRealtime, setIsCreatingRealtime] = useState(false);
  const [leftPlayerId, setLeftPlayerId] = useState("");
  const [rightPlayerId, setRightPlayerId] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (!leftPlayerId || !rightPlayerId) {
      alert("Pilih 2 pemain badminton.");
      return;
    }

    if (leftPlayerId === rightPlayerId) {
      alert("Pemain kiri dan kanan harus berbeda.");
      return;
    }

    onCreateBadminton(matchName, leftPlayerId, rightPlayerId);
    setMatchName("");
    setLeftPlayerId("");
    setRightPlayerId("");
  }

  async function handleRealtimeCreate(): Promise<void> {
    if (!onCreateRealtimeBadminton) {
      return;
    }

    if (!leftPlayerId || !rightPlayerId) {
      alert("Pilih 2 pemain badminton.");
      return;
    }

    if (leftPlayerId === rightPlayerId) {
      alert("Pemain kiri dan kanan harus berbeda.");
      return;
    }

    setIsCreatingRealtime(true);

    try {
      await onCreateRealtimeBadminton(matchName, leftPlayerId, rightPlayerId);
      setMatchName("");
      setLeftPlayerId("");
      setRightPlayerId("");
    } finally {
      setIsCreatingRealtime(false);
    }
  }

  return (
    <section className="panel badminton-form-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Badminton</p>
          <h2>Buat skor badminton</h2>
        </div>
        <span className="panel-count">Best of 3</span>
      </div>

      <form className="stack" onSubmit={handleSubmit}>
        <div className="field-block">
          <label className="field-label" htmlFor="badminton-name">
            Nama match
          </label>
          <input
            className="field"
            id="badminton-name"
            onChange={(event) => setMatchName(event.target.value)}
            placeholder="Contoh: Lapangan 1"
            type="text"
            value={matchName}
          />
        </div>

        <div className="badminton-player-grid">
          <div className="field-block">
            <label className="field-label" htmlFor="badminton-left">
              Pemain kiri
            </label>
            <select
              className="field"
              id="badminton-left"
              onChange={(event) => setLeftPlayerId(event.target.value)}
              value={leftPlayerId}
            >
              <option value="">Pilih pemain</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field-block">
            <label className="field-label" htmlFor="badminton-right">
              Pemain kanan
            </label>
            <select
              className="field"
              id="badminton-right"
              onChange={(event) => setRightPlayerId(event.target.value)}
              value={rightPlayerId}
            >
              <option value="">Pilih pemain</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button
            className="primary-action"
            disabled={players.length < 2}
            type="submit"
          >
            <Plus size={18} />
            Mulai lokal
          </button>
          {onCreateRealtimeBadminton ? (
            <button
              className="secondary-action"
              disabled={players.length < 2 || isCreatingRealtime}
              onClick={handleRealtimeCreate}
              type="button"
            >
              <Plus size={18} />
              {isCreatingRealtime ? "Membuat..." : "Mulai realtime"}
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
