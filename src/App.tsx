import { useEffect, useMemo, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { BadmintonPanel } from "./components/BadmintonPanel";
import { Dashboard } from "./components/Dashboard";
import { GamePanel } from "./components/GamePanel";
import { Tabs } from "./components/Tabs";
import { VirtualKeypad } from "./components/VirtualKeypad";
import {
  appendBadmintonSet,
  createBadmintonMatch,
  updateBadmintonPoint,
} from "./lib/badminton";
import { PLAYER_COLORS } from "./lib/constants";
import { createId } from "./lib/id";
import {
  appendRound,
  createGame,
  getAdjacentCell,
  getWinner,
  normalizeScoreValue,
  updateScore,
} from "./lib/score";
import {
  loadActiveGames,
  loadActiveTab,
  loadHistory,
  loadPlayers,
  saveActiveGames,
  saveActiveTab,
  saveHistory,
  savePlayers,
} from "./lib/storage";
import type {
  ArchivedGame,
  BadmintonSide,
  Game,
  Player,
  ScoreCell,
} from "./types";

export function App() {
  const [players, setPlayers] = useState<Player[]>(loadPlayers);
  const [games, setGames] = useState<Game[]>(loadActiveGames);
  const [history, setHistory] = useState<ArchivedGame[]>(loadHistory);
  const [activeTab, setActiveTab] = useState(loadActiveTab);
  const [activeCell, setActiveCell] = useState<ScoreCell | null>(null);

  const activeGame = useMemo(
    () => games.find((game) => game.id === activeTab),
    [activeTab, games],
  );

  useEffect(() => savePlayers(players), [players]);
  useEffect(() => saveActiveGames(games), [games]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveActiveTab(activeTab), [activeTab]);

  useEffect(() => {
    if (
      activeTab !== "dashboard" &&
      !games.some((game) => game.id === activeTab)
    ) {
      setActiveTab("dashboard");
    }
  }, [activeTab, games]);

  function addPlayer(name: string): void {
    const trimmedName = name.trim();

    if (!trimmedName) {
      alert("Nama pemain tidak boleh kosong.");
      return;
    }

    if (
      players.some(
        (player) => player.name.toLowerCase() === trimmedName.toLowerCase(),
      )
    ) {
      alert("Nama pemain sudah ada.");
      return;
    }

    setPlayers((current) => [
      ...current,
      {
        id: createId("player"),
        name: trimmedName,
        color:
          PLAYER_COLORS[current.length % PLAYER_COLORS.length] ??
          PLAYER_COLORS[0] ??
          "#38bdf8",
      },
    ]);
  }

  function renamePlayer(playerId: string, name: string): void {
    const currentPlayer = players.find((player) => player.id === playerId);
    const trimmedName = name.trim();

    if (!trimmedName) {
      alert("Nama pemain tidak boleh kosong.");
      return;
    }

    if (
      players.some(
        (player) =>
          player.id !== playerId &&
          player.name.toLowerCase() === trimmedName.toLowerCase(),
      )
    ) {
      alert("Nama pemain sudah ada.");
      return;
    }

    setPlayers((current) =>
      current.map((player) =>
        player.id === playerId ? { ...player, name: trimmedName } : player,
      ),
    );
    setGames((current) =>
      current.map((game) => ({
        ...game,
        players: game.players.map((player) =>
          player.id === playerId || player.name === currentPlayer?.name
            ? { ...player, name: trimmedName }
            : player,
        ),
      })),
    );
  }

  function deletePlayer(playerId: string): void {
    const player = players.find((item) => item.id === playerId);

    if (!player || !confirm(`Yakin ingin menghapus pemain "${player.name}"?`)) {
      return;
    }

    setPlayers((current) => current.filter((item) => item.id !== playerId));
  }

  function startGame(name: string, playerIds: string[]): void {
    const selectedPlayers = playerIds
      .map((playerId) => players.find((player) => player.id === playerId))
      .filter((player): player is Player => Boolean(player));

    if (selectedPlayers.length < 2) {
      alert("Pilih minimal 2 pemain.");
      return;
    }

    const game = createGame(name, selectedPlayers);
    setGames((current) => [...current, game]);
    setActiveTab(game.id);
  }

  function startBadmintonMatch(
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ): void {
    const leftPlayer = players.find((player) => player.id === leftPlayerId);
    const rightPlayer = players.find((player) => player.id === rightPlayerId);

    if (!leftPlayer || !rightPlayer) {
      alert("Pilih 2 pemain badminton.");
      return;
    }

    if (leftPlayer.id === rightPlayer.id) {
      alert("Pemain kiri dan kanan harus berbeda.");
      return;
    }

    const match = createBadmintonMatch(name, [leftPlayer, rightPlayer]);
    setGames((current) => [...current, match]);
    setActiveCell(null);
    setActiveTab(match.id);
  }

  function closeGame(gameId: string): void {
    if (!confirm("Tutup permainan aktif ini tanpa mengarsipkan?")) {
      return;
    }

    setGames((current) => current.filter((game) => game.id !== gameId));
    setActiveCell((current) => (current?.gameId === gameId ? null : current));
    setActiveTab("dashboard");
  }

  function addRound(gameId: string): void {
    setGames((current) => appendRound(current, gameId));
  }

  function changeZoom(gameId: string, zoom: number): void {
    setGames((current) =>
      current.map((game) => (game.id === gameId ? { ...game, zoom } : game)),
    );
  }

  function toggleRanking(gameId: string): void {
    setGames((current) =>
      current.map((game) =>
        game.id === gameId
          ? { ...game, isRankingVisible: !game.isRankingVisible }
          : game,
      ),
    );
  }

  function changeBadmintonScore(
    gameId: string,
    side: BadmintonSide,
    delta: 1 | -1,
  ): void {
    setGames((current) => updateBadmintonPoint(current, gameId, side, delta));
  }

  function addBadmintonSet(gameId: string): void {
    setGames((current) => appendBadmintonSet(current, gameId));
  }

  function finishGame(gameId: string): void {
    const game = games.find((item) => item.id === gameId);

    if (
      !game ||
      !confirm("Yakin ingin menyelesaikan dan mengarsipkan permainan ini?")
    ) {
      return;
    }

    setHistory((current) => [
      ...current,
      {
        id: game.id,
        name: game.name,
        completedAt: new Date().toLocaleString("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        game,
        winner: getWinner(game),
      },
    ]);
    setGames((current) => current.filter((item) => item.id !== gameId));
    setActiveCell(null);
    setActiveTab("dashboard");
  }

  function resumeArchivedGame(archiveId: string): void {
    const archivedGame = history.find((item) => item.id === archiveId);

    if (!archivedGame) {
      return;
    }

    const resumedGame = {
      ...archivedGame.game,
      id: createId("game"),
      name: `${archivedGame.name} (lanjutan)`,
      isRankingVisible: true,
    };

    setGames((current) => [...current, resumedGame]);
    setActiveTab(resumedGame.id);
  }

  function closeKeypad(): void {
    if (activeCell) {
      const activeValue =
        games.find((game) => game.id === activeCell.gameId)?.scores[
          activeCell.roundIndex
        ]?.[activeCell.playerIndex] ?? "";

      setGames((current) =>
        updateScore(current, activeCell, normalizeScoreValue(activeValue)),
      );
    }

    setActiveCell(null);
  }

  function handleKeypad(key: string): void {
    if (!activeCell) {
      return;
    }

    const game = games.find((item) => item.id === activeCell.gameId);
    const currentValue =
      game?.scores[activeCell.roundIndex]?.[activeCell.playerIndex] ?? "";

    if (!game) {
      return;
    }

    if (key === "next" || key === "back") {
      const normalizedValue = normalizeScoreValue(currentValue);
      setGames((current) => updateScore(current, activeCell, normalizedValue));

      const nextCell = getAdjacentCell(game, activeCell, key);
      const isLastCell =
        key === "next" &&
        activeCell.roundIndex === game.scores.length - 1 &&
        activeCell.playerIndex === game.players.length - 1;

      if (nextCell) {
        setActiveCell(nextCell);
        return;
      }

      if (isLastCell) {
        setGames((current) => appendRound(current, game.id));
        setActiveCell({
          gameId: game.id,
          roundIndex: activeCell.roundIndex + 1,
          playerIndex: 0,
        });
      }

      return;
    }

    const nextValue = getNextInputValue(currentValue, key);
    setGames((current) => updateScore(current, activeCell, nextValue));
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <AppHeader />
        <Tabs
          activeTab={activeTab}
          games={games}
          onChangeTab={setActiveTab}
          onCloseGame={closeGame}
        />

        <div className="content-surface">
          {activeTab === "dashboard" || !activeGame ? (
            <Dashboard
              activeGames={games}
              history={history}
              players={players}
              onAddPlayer={addPlayer}
              onCreateBadminton={startBadmintonMatch}
              onCreateGame={startGame}
              onDeletePlayer={deletePlayer}
              onRenamePlayer={renamePlayer}
              onResumeGame={resumeArchivedGame}
            />
          ) : activeGame.type === "badminton" ? (
            <BadmintonPanel
              game={activeGame}
              onAddSet={addBadmintonSet}
              onChangeScore={changeBadmintonScore}
              onFinishGame={finishGame}
            />
          ) : (
            <GamePanel
              activeCell={activeCell}
              game={activeGame}
              onAddRound={addRound}
              onChangeZoom={changeZoom}
              onFinishGame={finishGame}
              onOpenCell={setActiveCell}
              onToggleRanking={toggleRanking}
            />
          )}
        </div>
      </section>

      <VirtualKeypad
        activeCell={activeCell}
        games={games}
        onClose={closeKeypad}
        onKeyPress={handleKeypad}
      />
    </main>
  );
}

function getNextInputValue(currentValue: string, key: string): string {
  if (key === "hapus") {
    return currentValue.slice(0, -1);
  }

  if (key === "-") {
    return currentValue.length === 0 ? "-" : currentValue;
  }

  if (key === ".") {
    return currentValue.includes(".") ? currentValue : `${currentValue}.`;
  }

  return `${currentValue}${key}`;
}
