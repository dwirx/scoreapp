export type Player = {
  id: string;
  name: string;
  color: string;
};

export type GameType = "badminton" | "cards";

export type BadmintonSide = "left" | "right";

export type BadmintonSet = {
  left: number;
  right: number;
};

export type BadmintonState = {
  bestOf: 3;
  servingSide: BadmintonSide;
  sets: BadmintonSet[];
};

export type Game = {
  id: string;
  name: string;
  players: Player[];
  scores: string[][];
  zoom: number;
  isRankingVisible: boolean;
  type?: GameType;
  badminton?: BadmintonState;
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
