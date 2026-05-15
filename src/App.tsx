import { useEffect, useMemo, useRef, useState } from "react";
import { AdminPanel } from "./components/AdminPanel";
import { AppHeader } from "./components/AppHeader";
import { BadmintonPanel } from "./components/BadmintonPanel";
import { Dashboard } from "./components/Dashboard";
import { GamePanel } from "./components/GamePanel";
import { RoomToolbar } from "./components/RoomToolbar";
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
  type RoomAction,
  type RoomConnectionStatus,
  type RoomMessage,
  type RoomState,
} from "./lib/realtime";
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

type CreateRoomResponse = {
  roomId: string;
  state: RoomState;
  url: string;
};

const PRODUCTION_ORIGIN = "https://score.4han.my.id";

export function App() {
  const [players, setPlayers] = useState<Player[]>(loadPlayers);
  const [games, setGames] = useState<Game[]>(loadActiveGames);
  const [history, setHistory] = useState<ArchivedGame[]>(loadHistory);
  const [activeTab, setActiveTab] = useState(loadActiveTab);
  const [activeCell, setActiveCell] = useState<ScoreCell | null>(null);
  const [path, setPath] = useState(() => window.location.pathname);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [roomStatus, setRoomStatus] =
    useState<RoomConnectionStatus>("connecting");
  const [roomError, setRoomError] = useState<string | null>(null);
  const roomSocketRef = useRef<WebSocket | null>(null);

  const roomId = getRoomIdFromPath(path);
  const isAdminMode = path === "/admin";
  const isRoomMode = Boolean(roomId);

  const activeGame = useMemo(
    () => games.find((game) => game.id === activeTab),
    [activeTab, games],
  );
  const roomGame = roomState?.game ?? null;

  useEffect(() => {
    function handlePopState(): void {
      setPath(window.location.pathname);
    }

    window.addEventListener("popstate", handlePopState);

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!isRoomMode) {
      savePlayers(players);
    }
  }, [isRoomMode, players]);

  useEffect(() => {
    if (!isRoomMode) {
      saveActiveGames(games);
    }
  }, [games, isRoomMode]);

  useEffect(() => {
    if (!isRoomMode) {
      saveHistory(history);
    }
  }, [history, isRoomMode]);

  useEffect(() => {
    if (!isRoomMode) {
      saveActiveTab(activeTab);
    }
  }, [activeTab, isRoomMode]);

  useEffect(() => {
    if (
      !isRoomMode &&
      activeTab !== "dashboard" &&
      !games.some((game) => game.id === activeTab)
    ) {
      setActiveTab("dashboard");
    }
  }, [activeTab, games, isRoomMode]);

  useEffect(() => {
    if (isAdminMode && isLocalDevelopmentHost()) {
      window.location.assign(`${PRODUCTION_ORIGIN}/admin`);
    }
  }, [isAdminMode]);

  useEffect(() => {
    if (!roomId) {
      roomSocketRef.current?.close();
      roomSocketRef.current = null;
      setRoomState(null);
      setRoomError(null);
      setRoomStatus("connecting");
      return;
    }

    const currentRoomId = roomId;
    let isCancelled = false;
    let reconnectTimer: number | null = null;

    async function loadAndConnect(): Promise<void> {
      setRoomStatus((current) =>
        current === "live" || roomState ? "reconnecting" : "connecting",
      );

      try {
        const snapshot = await fetchRoomState(currentRoomId);

        if (isCancelled) {
          return;
        }

        setRoomState(snapshot);
        setActiveCell(null);
        setRoomError(null);

        const socket = new WebSocket(getRoomSocketUrl(currentRoomId));
        roomSocketRef.current = socket;

        socket.onopen = () => {
          if (!isCancelled) {
            setRoomStatus("live");
            setRoomError(null);
          }
        };

        socket.onmessage = (event) => {
          const message = parseRoomMessage(event.data);

          if (!message || isCancelled) {
            return;
          }

          if (message.type === "snapshot") {
            setRoomState(message.state);
            setRoomError(null);
            return;
          }

          setRoomError(message.message);
        };

        socket.onerror = () => {
          if (!isCancelled) {
            setRoomStatus("error");
            setRoomError("Koneksi realtime bermasalah.");
          }
        };

        socket.onclose = () => {
          if (isCancelled) {
            return;
          }

          setRoomStatus("offline");
          reconnectTimer = window.setTimeout(loadAndConnect, 1200);
        };
      } catch {
        if (!isCancelled) {
          setRoomStatus("error");
          setRoomError("Room tidak bisa dimuat.");
          reconnectTimer = window.setTimeout(loadAndConnect, 1800);
        }
      }
    }

    void loadAndConnect();

    return () => {
      isCancelled = true;

      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
      }

      roomSocketRef.current?.close();
      roomSocketRef.current = null;
    };
  }, [roomId]);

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
    const selectedPlayers = getSelectedPlayers(playerIds);

    if (selectedPlayers.length < 2) {
      alert("Pilih minimal 2 pemain.");
      return;
    }

    const game = createGame(name, selectedPlayers);
    setGames((current) => [...current, game]);
    setActiveTab(game.id);
  }

  async function startRealtimeGame(
    name: string,
    playerIds: string[],
  ): Promise<void> {
    const selectedPlayers = getSelectedPlayers(playerIds);

    if (selectedPlayers.length < 2) {
      alert("Pilih minimal 2 pemain.");
      return;
    }

    await createRealtimeRoom(createGame(name, selectedPlayers));
  }

  function startBadmintonMatch(
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ): void {
    const selectedPlayers = getBadmintonPlayers(leftPlayerId, rightPlayerId);

    if (!selectedPlayers) {
      return;
    }

    const match = createBadmintonMatch(name, selectedPlayers);
    setGames((current) => [...current, match]);
    setActiveCell(null);
    setActiveTab(match.id);
  }

  async function startRealtimeBadmintonMatch(
    name: string,
    leftPlayerId: string,
    rightPlayerId: string,
  ): Promise<void> {
    const selectedPlayers = getBadmintonPlayers(leftPlayerId, rightPlayerId);

    if (!selectedPlayers) {
      return;
    }

    await createRealtimeRoom(createBadmintonMatch(name, selectedPlayers));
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
    if (isRoomMode) {
      sendRoomAction({ type: "append-card-round", gameId });
      return;
    }

    setGames((current) => appendRound(current, gameId));
  }

  function changeZoom(gameId: string, zoom: number): void {
    if (isRoomMode) {
      sendRoomAction({ type: "set-card-zoom", gameId, zoom });
      return;
    }

    setGames((current) =>
      current.map((game) => (game.id === gameId ? { ...game, zoom } : game)),
    );
  }

  function toggleRanking(gameId: string): void {
    if (isRoomMode) {
      sendRoomAction({ type: "toggle-card-ranking", gameId });
      return;
    }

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
    if (isRoomMode) {
      sendRoomAction({ type: "update-badminton-score", delta, gameId, side });
      return;
    }

    setGames((current) => updateBadmintonPoint(current, gameId, side, delta));
  }

  function addBadmintonSet(gameId: string): void {
    if (isRoomMode) {
      sendRoomAction({ type: "append-badminton-set", gameId });
      return;
    }

    setGames((current) => appendBadmintonSet(current, gameId));
  }

  function finishGame(gameId: string): void {
    if (isRoomMode) {
      if (confirm("Yakin ingin menyelesaikan permainan realtime ini?")) {
        sendRoomAction({ type: "finish-game", gameId });
      }

      return;
    }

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
      const game = getCurrentGame();
      const activeValue =
        game?.scores[activeCell.roundIndex]?.[activeCell.playerIndex] ?? "";

      commitScoreValue(activeCell, normalizeScoreValue(activeValue));
    }

    setActiveCell(null);
  }

  function handleKeypad(key: string): void {
    if (!activeCell) {
      return;
    }

    const game = getCurrentGame();
    const currentValue =
      game?.scores[activeCell.roundIndex]?.[activeCell.playerIndex] ?? "";

    if (!game) {
      return;
    }

    if (key === "next" || key === "back") {
      const normalizedValue = normalizeScoreValue(currentValue);
      commitScoreValue(activeCell, normalizedValue);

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
        addRound(game.id);
        setActiveCell({
          gameId: game.id,
          roundIndex: activeCell.roundIndex + 1,
          playerIndex: 0,
        });
      }

      return;
    }

    const nextValue = getNextInputValue(currentValue, key);
    commitScoreValue(activeCell, nextValue);
  }

  function commitScoreValue(target: ScoreCell, value: string): void {
    if (isRoomMode) {
      sendRoomAction({
        cell: target,
        type: "update-card-score",
        value,
      });
      return;
    }

    setGames((current) => updateScore(current, target, value));
  }

  function getCurrentGame(): Game | null {
    return isRoomMode ? roomGame : (activeGame ?? null);
  }

  function getSelectedPlayers(playerIds: string[]): Player[] {
    return playerIds
      .map((playerId) => players.find((player) => player.id === playerId))
      .filter((player): player is Player => Boolean(player));
  }

  function getBadmintonPlayers(
    leftPlayerId: string,
    rightPlayerId: string,
  ): [Player, Player] | null {
    const leftPlayer = players.find((player) => player.id === leftPlayerId);
    const rightPlayer = players.find((player) => player.id === rightPlayerId);

    if (!leftPlayer || !rightPlayer) {
      alert("Pilih 2 pemain badminton.");
      return null;
    }

    if (leftPlayer.id === rightPlayer.id) {
      alert("Pemain kiri dan kanan harus berbeda.");
      return null;
    }

    return [leftPlayer, rightPlayer];
  }

  async function createRealtimeRoom(game: Game): Promise<void> {
    const response = await fetch(`${getRealtimeHttpBase()}/api/rooms`, {
      body: JSON.stringify({ game }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    if (!response.ok) {
      alert("Room realtime gagal dibuat.");
      return;
    }

    const payload = (await response.json()) as CreateRoomResponse;
    setRoomState(payload.state);
    navigateToRoom(payload.url);
  }

  function sendRoomAction(action: RoomAction): void {
    const socket = roomSocketRef.current;

    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ action, type: "action" }));
      return;
    }

    if (!roomId) {
      return;
    }

    setRoomStatus("reconnecting");
    void fetch(`${getRealtimeHttpBase()}/api/rooms/${roomId}/actions`, {
      body: JSON.stringify({ action }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("HTTP action failed");
        }

        setRoomState((await response.json()) as RoomState);
      })
      .catch(() => {
        setRoomStatus("offline");
        setRoomError("Aksi belum tersimpan. Coba lagi setelah koneksi pulih.");
      });
  }

  function navigateTo(nextPath: string): void {
    window.history.pushState(null, "", nextPath);
    setPath(window.location.pathname);
  }

  function navigateToRoom(roomUrl: string): void {
    const target = new URL(roomUrl, window.location.origin);

    if (target.origin !== window.location.origin) {
      window.location.assign(target.href);
      return;
    }

    navigateTo(`${target.pathname}${target.search}${target.hash}`);
  }

  async function copyRoomLink(): Promise<void> {
    await navigator.clipboard.writeText(window.location.href);
  }

  const currentGame = getCurrentGame();
  const keypadGames = currentGame ? [currentGame] : [];

  return (
    <main className="app-shell">
      <section className="workspace">
        <AppHeader />

        {isRoomMode || isAdminMode ? null : (
          <Tabs
            activeTab={activeTab}
            games={games}
            onChangeTab={setActiveTab}
            onCloseGame={closeGame}
          />
        )}

        <div className="content-surface">
          {isAdminMode ? (
            <AdminPanel apiBase={getRealtimeHttpBase()} />
          ) : isRoomMode ? (
            <RealtimeRoomContent
              activeCell={activeCell}
              game={roomGame}
              roomError={roomError}
              roomState={roomState}
              roomStatus={roomStatus}
              onAddBadmintonSet={addBadmintonSet}
              onAddRound={addRound}
              onChangeBadmintonScore={changeBadmintonScore}
              onChangeZoom={changeZoom}
              onCopyRoomLink={copyRoomLink}
              onFinishGame={finishGame}
              onOpenCell={setActiveCell}
              onToggleRanking={toggleRanking}
            />
          ) : activeTab === "dashboard" || !activeGame ? (
            <Dashboard
              activeGames={games}
              history={history}
              players={players}
              onAddPlayer={addPlayer}
              onCreateBadminton={startBadmintonMatch}
              onCreateGame={startGame}
              onCreateRealtimeBadminton={startRealtimeBadmintonMatch}
              onCreateRealtimeGame={startRealtimeGame}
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
        games={keypadGames}
        onClose={closeKeypad}
        onKeyPress={handleKeypad}
      />
    </main>
  );
}

type RealtimeRoomContentProps = {
  activeCell: ScoreCell | null;
  game: Game | null;
  roomError: string | null;
  roomState: RoomState | null;
  roomStatus: RoomConnectionStatus;
  onAddBadmintonSet: (gameId: string) => void;
  onAddRound: (gameId: string) => void;
  onChangeBadmintonScore: (
    gameId: string,
    side: BadmintonSide,
    delta: 1 | -1,
  ) => void;
  onChangeZoom: (gameId: string, zoom: number) => void;
  onCopyRoomLink: () => void;
  onFinishGame: (gameId: string) => void;
  onOpenCell: (target: ScoreCell) => void;
  onToggleRanking: (gameId: string) => void;
};

function RealtimeRoomContent({
  activeCell,
  game,
  roomError,
  roomState,
  roomStatus,
  onAddBadmintonSet,
  onAddRound,
  onChangeBadmintonScore,
  onChangeZoom,
  onCopyRoomLink,
  onFinishGame,
  onOpenCell,
  onToggleRanking,
}: RealtimeRoomContentProps) {
  if (!roomState || !game) {
    return (
      <section className="panel">
        <p className="empty-state">Memuat room realtime...</p>
      </section>
    );
  }

  return (
    <section className="realtime-room">
      <RoomToolbar
        error={roomError}
        roomState={roomState}
        status={roomStatus}
        onCopyLink={onCopyRoomLink}
      />

      {game.type === "badminton" ? (
        <BadmintonPanel
          game={game}
          onAddSet={onAddBadmintonSet}
          onChangeScore={onChangeBadmintonScore}
          onFinishGame={onFinishGame}
        />
      ) : (
        <GamePanel
          activeCell={activeCell}
          game={game}
          onAddRound={onAddRound}
          onChangeZoom={onChangeZoom}
          onFinishGame={onFinishGame}
          onOpenCell={onOpenCell}
          onToggleRanking={onToggleRanking}
        />
      )}
    </section>
  );
}

async function fetchRoomState(roomId: string): Promise<RoomState> {
  const response = await fetch(`${getRealtimeHttpBase()}/api/rooms/${roomId}`);

  if (!response.ok) {
    throw new Error("Room not found");
  }

  return (await response.json()) as RoomState;
}

function getRoomSocketUrl(roomId: string): string {
  if (isLocalDevelopmentHost()) {
    return `wss://score.4han.my.id/ws/rooms/${roomId}`;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

  return `${protocol}//${window.location.host}/ws/rooms/${roomId}`;
}

function getRealtimeHttpBase(): string {
  return isLocalDevelopmentHost() ? PRODUCTION_ORIGIN : "";
}

function isLocalDevelopmentHost(): boolean {
  return (
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost"
  );
}

function getRoomIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/r\/([^/]+)/);
  return match?.[1]?.toUpperCase() ?? null;
}

function parseRoomMessage(value: unknown): RoomMessage | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    return JSON.parse(value) as RoomMessage;
  } catch {
    return null;
  }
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
