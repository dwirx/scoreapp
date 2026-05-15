import { Copy, Radio, WifiOff } from "lucide-react";
import type { RoomConnectionStatus, RoomState } from "../lib/realtime";

type RoomToolbarProps = {
  error: string | null;
  roomState: RoomState;
  status: RoomConnectionStatus;
  onCopyLink: () => void;
};

export function RoomToolbar({
  error,
  roomState,
  status,
  onCopyLink,
}: RoomToolbarProps) {
  const statusLabel = getStatusLabel(status);

  return (
    <section className="room-toolbar" aria-label="Kontrol room realtime">
      <div className="room-toolbar-main">
        <span
          className={
            status === "live"
              ? "room-status-pill live"
              : "room-status-pill offline"
          }
        >
          {status === "live" ? <Radio size={16} /> : <WifiOff size={16} />}
          {statusLabel}
        </span>
        <div>
          <p className="panel-kicker">Room realtime</p>
          <h2>{roomState.roomId}</h2>
        </div>
      </div>

      <div className="room-toolbar-actions">
        <span className="room-version">v{roomState.version}</span>
        <button className="secondary-action" onClick={onCopyLink} type="button">
          <Copy size={17} />
          Salin link
        </button>
      </div>

      {error ? <p className="room-error">{error}</p> : null}
    </section>
  );
}

function getStatusLabel(status: RoomConnectionStatus): string {
  switch (status) {
    case "connecting":
      return "Menghubungkan";
    case "error":
      return "Error";
    case "live":
      return "Realtime aktif";
    case "offline":
      return "Offline";
    case "reconnecting":
      return "Menghubungkan ulang";
  }
}
