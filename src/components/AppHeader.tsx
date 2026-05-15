import { Activity, Club, Spade } from "lucide-react";

export function AppHeader() {
  return (
    <header className="app-header">
      <div className="brand-cluster">
        <div className="brand-mark" aria-hidden="true">
          <Spade size={22} />
          <Club size={22} />
        </div>
        <div>
          <p className="eyebrow">Scorekeeper kartu</p>
          <h1>Hitungan Kartu AM</h1>
        </div>
      </div>
      <div className="app-status" aria-label="Status aplikasi aktif">
        <Activity size={16} />
        <span>Aktif</span>
      </div>
    </header>
  );
}
