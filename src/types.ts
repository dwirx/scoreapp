export type Player = {
  id: string;
  name: string;
  color: string;
};

export type Game = {
  id: string;
  name: string;
  players: Player[];
  scores: string[][];
  zoom: number;
  isRankingVisible: boolean;
};

export type ArchivedGame = {
  id: string;
  name: string;
  completedAt: string;
  game: Game;
  winner: string;
};

export type ScoreCell = {
  gameId: string;
  roundIndex: number;
  playerIndex: number;
};

export type RankedPlayer = Player & {
  total: number;
};
