import type {
  ArchivedGame,
  BadmintonState,
  Game,
  GameType,
  Player,
} from "../types";
import { normalizeBadmintonGame } from "./badminton";
import { PLAYER_COLORS, STORAGE_KEYS } from "./constants";
import { createId } from "./id";

type LegacyPlayer = {
  id?: string;
  nama?: string;
  name?: string;
  warna?: string;
  color?: string;
};

type LegacyGame = {
  id?: string | number;
  badminton?: BadmintonState;
  namaPermainan?: string;
  name?: string;
  pemain?: LegacyPlayer[];
  players?: LegacyPlayer[];
  skor?: string[][];
  scores?: string[][];
  tingkatZoom?: string | number;
  zoom?: string | number;
  isRankingVisible?: boolean;
  type?: GameType;
};

type LegacyArchive = {
  id?: string | number;
  namaPermainan?: string;
  name?: string;
  tanggalSelesai?: string;
  completedAt?: string;
  statusPermainanSaatSelesai?: LegacyGame;
  game?: LegacyGame;
  pemenang?: string;
  winner?: string;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const rawValue = localStorage.getItem(key);
    return rawValue ? (JSON.parse(rawValue) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizePlayer(player: LegacyPlayer, index: number): Player {
  const name = player.name ?? player.nama ?? `Pemain ${index + 1}`;

  return {
    id: player.id ?? createId(`player-${index}`),
    name,
    color:
      player.color ??
      player.warna ??
      PLAYER_COLORS[index % PLAYER_COLORS.length] ??
      PLAYER_COLORS[0] ??
      "#38bdf8",
  };
}

function normalizeGame(game: LegacyGame, index: number): Game {
  const players = (game.players ?? game.pemain ?? []).map(normalizePlayer);

  const normalizedGame: Game = {
    id: String(game.id ?? createId(`game-${index}`)),
    name: game.name ?? game.namaPermainan ?? `Permainan ${index + 1}`,
    players,
    scores: game.scores ?? game.skor ?? [players.map(() => "")],
    zoom: Number(game.zoom ?? game.tingkatZoom ?? 100),
    isRankingVisible: game.isRankingVisible ?? true,
    type: game.type ?? "cards",
    badminton: game.badminton,
  };

  return normalizedGame.type === "badminton"
    ? normalizeBadmintonGame(normalizedGame)
    : normalizedGame;
}

function normalizeArchive(archive: LegacyArchive, index: number): ArchivedGame {
  const game = normalizeGame(
    archive.game ?? archive.statusPermainanSaatSelesai ?? {},
    index,
  );

  return {
    id: String(archive.id ?? game.id),
    name: archive.name ?? archive.namaPermainan ?? game.name,
    completedAt: archive.completedAt ?? archive.tanggalSelesai ?? "",
    game,
    winner: archive.winner ?? archive.pemenang ?? "-",
  };
}

export function loadPlayers(): Player[] {
  return readJson<LegacyPlayer[]>(STORAGE_KEYS.players, []).map(
    normalizePlayer,
  );
}

export function savePlayers(players: Player[]): void {
  writeJson(STORAGE_KEYS.players, players);
}

export function loadActiveGames(): Game[] {
  return readJson<LegacyGame[]>(STORAGE_KEYS.activeGames, []).map(
    normalizeGame,
  );
}

export function saveActiveGames(games: Game[]): void {
  writeJson(STORAGE_KEYS.activeGames, games);
}

export function loadHistory(): ArchivedGame[] {
  return readJson<LegacyArchive[]>(STORAGE_KEYS.history, []).map(
    normalizeArchive,
  );
}

export function saveHistory(history: ArchivedGame[]): void {
  writeJson(STORAGE_KEYS.history, history);
}

export function loadActiveTab(): string {
  return readJson<string>(STORAGE_KEYS.activeTab, "dashboard");
}

export function saveActiveTab(activeTab: string): void {
  writeJson(STORAGE_KEYS.activeTab, activeTab);
}
