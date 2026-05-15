import { Home, X } from "lucide-react";
import type { Game } from "../types";

type TabsProps = {
  activeTab: string;
  games: Game[];
  onChangeTab: (tabId: string) => void;
  onCloseGame: (gameId: string) => void;
};

export function Tabs({
  activeTab,
  games,
  onChangeTab,
  onCloseGame,
}: TabsProps) {
  return (
    <nav className="tabs" aria-label="Navigasi permainan">
      <button
        className={activeTab === "dashboard" ? "tab active" : "tab"}
        type="button"
        onClick={() => onChangeTab("dashboard")}
      >
        <Home size={16} />
        Dashboard
      </button>

      {games.map((game) => (
        <div
          className={
            activeTab === game.id ? "tab game-tab active" : "tab game-tab"
          }
          key={game.id}
        >
          <button
            className="tab-main"
            type="button"
            onClick={() => onChangeTab(game.id)}
          >
            {game.name}
          </button>
          <button
            aria-label={`Tutup ${game.name}`}
            className="tab-close"
            onClick={() => onCloseGame(game.id)}
            type="button"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </nav>
  );
}
