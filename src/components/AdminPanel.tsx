import { LogOut, RefreshCw, Shield, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { RoomSummary } from "../lib/realtime";

type AdminPanelProps = {
  apiBase: string;
};

type AdminSession = {
  email: string;
  ok: boolean;
};

export function AdminPanel({ apiBase }: AdminPanelProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [password, setPassword] = useState("");
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [session, setSession] = useState<AdminSession | null>(null);

  useEffect(() => {
    void loadSession();
  }, []);

  async function loadSession(): Promise<void> {
    setIsLoading(true);

    try {
      const response = await adminFetch(apiBase, "/api/admin/session");

      if (!response.ok) {
        setSession(null);
        return;
      }

      setSession((await response.json()) as AdminSession);
      await loadRooms();
    } finally {
      setIsLoading(false);
    }
  }

  async function loadRooms(): Promise<void> {
    const response = await adminFetch(apiBase, "/api/admin/rooms");

    if (!response.ok) {
      setRooms([]);
      return;
    }

    const payload = (await response.json()) as { rooms: RoomSummary[] };
    setRooms(payload.rooms);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setIsMutating(true);

    try {
      const response = await adminFetch(apiBase, "/api/admin/login", {
        body: JSON.stringify({ email, password }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        setError("Email atau password admin salah.");
        return;
      }

      setSession((await response.json()) as AdminSession);
      setPassword("");
      await loadRooms();
    } finally {
      setIsMutating(false);
    }
  }

  async function handleLogout(): Promise<void> {
    await adminFetch(apiBase, "/api/admin/logout", { method: "POST" });
    setSession(null);
    setRooms([]);
  }

  async function deleteRoom(roomId: string): Promise<void> {
    if (!confirm(`Hapus room realtime ${roomId}?`)) {
      return;
    }

    setIsMutating(true);

    try {
      const response = await adminFetch(apiBase, `/api/admin/rooms/${roomId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        setError("Room gagal dihapus.");
        return;
      }

      await loadRooms();
    } finally {
      setIsMutating(false);
    }
  }

  async function clearRooms(): Promise<void> {
    if (!confirm("Hapus semua room realtime yang tercatat di database?")) {
      return;
    }

    setIsMutating(true);

    try {
      const response = await adminFetch(apiBase, "/api/admin/rooms", {
        method: "DELETE",
      });

      if (!response.ok) {
        setError("Database gagal dibersihkan.");
        return;
      }

      await loadRooms();
    } finally {
      setIsMutating(false);
    }
  }

  if (isLoading) {
    return (
      <section className="admin-panel">
        <p className="empty-state">Memuat super admin...</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="admin-panel">
        <div className="admin-hero">
          <div className="admin-shield">
            <Shield size={24} />
          </div>
          <div>
            <p className="eyebrow">Super admin</p>
            <h2>Masuk untuk kelola database realtime.</h2>
          </div>
        </div>

        <form className="panel admin-login" onSubmit={handleLogin}>
          <div className="field-block">
            <label className="field-label" htmlFor="admin-email">
              Email
            </label>
            <input
              className="field"
              id="admin-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Masukkan email admin"
              type="email"
              value={email}
            />
          </div>
          <div className="field-block">
            <label className="field-label" htmlFor="admin-password">
              Password
            </label>
            <input
              className="field"
              id="admin-password"
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              value={password}
            />
          </div>
          {error ? <p className="room-error">{error}</p> : null}
          <button
            className="primary-action"
            disabled={isMutating}
            type="submit"
          >
            <Shield size={18} />
            {isMutating ? "Masuk..." : "Masuk admin"}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-hero">
        <div>
          <p className="eyebrow">Super admin</p>
          <h2>Manajemen permainan realtime.</h2>
        </div>
        <div className="admin-actions">
          <button className="quiet-action" onClick={loadRooms} type="button">
            <RefreshCw size={17} />
            Refresh
          </button>
          <button className="quiet-action" onClick={handleLogout} type="button">
            <LogOut size={17} />
            Keluar
          </button>
        </div>
      </div>

      <section className="panel admin-summary">
        <div>
          <span>Admin</span>
          <strong>{session.email}</strong>
        </div>
        <div>
          <span>Total room</span>
          <strong>{rooms.length}</strong>
        </div>
        <div>
          <span>Selesai</span>
          <strong>{rooms.filter((room) => room.isFinished).length}</strong>
        </div>
        <button
          className="danger-action"
          disabled={isMutating || rooms.length === 0}
          onClick={clearRooms}
          type="button"
        >
          <Trash2 size={18} />
          Clear database
        </button>
      </section>

      {error ? <p className="room-error">{error}</p> : null}

      <section className="admin-room-list" aria-label="Daftar room realtime">
        {rooms.length === 0 ? (
          <p className="empty-state">Belum ada room realtime yang tercatat.</p>
        ) : (
          rooms.map((room) => (
            <article className="admin-room-card" key={room.roomId}>
              <div>
                <p className="panel-kicker">{room.type}</p>
                <h3>{room.name}</h3>
                <span>{room.players.join(" vs ")}</span>
              </div>
              <div className="admin-room-meta">
                <strong>{room.roomId}</strong>
                <span>v{room.version}</span>
                <span>
                  {room.isFinished ? `Winner: ${room.winner}` : "Aktif"}
                </span>
              </div>
              <div className="admin-room-actions">
                <a
                  className="secondary-action"
                  href={`/r/${room.roomId}`}
                  target="_blank"
                >
                  Buka
                </a>
                <button
                  className="danger-action"
                  disabled={isMutating}
                  onClick={() => deleteRoom(room.roomId)}
                  type="button"
                >
                  <Trash2 size={17} />
                  Hapus
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </section>
  );
}

function adminFetch(
  apiBase: string,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(`${apiBase}${path}`, {
    ...init,
    credentials: "include",
  });
}
