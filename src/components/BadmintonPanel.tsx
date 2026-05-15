import { Minus, Plus, Trophy } from "lucide-react";
import type { BadmintonSide, Game } from "../types";
import {
  getBadmintonCurrentSet,
  getBadmintonMatchWinner,
  getBadmintonSetWinner,
  getBadmintonSetWins,
  getBadmintonSets,
  getBadmintonStatus,
} from "../lib/badminton";

type BadmintonPanelProps = {
  game: Game;
  onAddSet: (gameId: string) => void;
  onChangeScore: (gameId: string, side: BadmintonSide, delta: 1 | -1) => void;
  onFinishGame: (gameId: string) => void;
};

export function BadmintonPanel({
  game,
  onAddSet,
  onChangeScore,
  onFinishGame,
}: BadmintonPanelProps) {
  const sets = getBadmintonSets(game);
  const currentSet = getBadmintonCurrentSet(game);
  const setWins = getBadmintonSetWins(game);
  const currentSetWinner = getBadmintonSetWinner(currentSet);
  const matchWinner = getBadmintonMatchWinner(game);
  const leftPlayer = game.players[0];
  const rightPlayer = game.players[1];

  if (!leftPlayer || !rightPlayer) {
    return (
      <section className="panel">
        <p className="empty-state">Data pemain badminton belum lengkap.</p>
      </section>
    );
  }

  return (
    <section className="badminton-panel">
      <div className="game-command">
        <div>
          <p className="eyebrow">Badminton aktif</p>
          <h2>{game.name}</h2>
        </div>
        <div className="game-command-meta" aria-label="Ringkasan badminton">
          <span>Best of 3</span>
          <span>{sets.length} game</span>
          <span>{getBadmintonStatus(game)}</span>
        </div>
      </div>

      <div className="badminton-scoreboard">
        <div className="badminton-match-center">
          <span>Game {sets.length}</span>
          <strong>
            {setWins.left} - {setWins.right}
          </strong>
          <p>{getBadmintonStatus(game)}</p>
        </div>

        <BadmintonSideCard
          color={leftPlayer.color}
          disabled={Boolean(currentSetWinner || matchWinner)}
          name={leftPlayer.name}
          score={currentSet.left}
          setsWon={setWins.left}
          side="left"
          onChangeScore={(side, delta) => onChangeScore(game.id, side, delta)}
        />

        <BadmintonSideCard
          color={rightPlayer.color}
          disabled={Boolean(currentSetWinner || matchWinner)}
          name={rightPlayer.name}
          score={currentSet.right}
          setsWon={setWins.right}
          side="right"
          onChangeScore={(side, delta) => onChangeScore(game.id, side, delta)}
        />
      </div>

      <div className="badminton-set-list" aria-label="Daftar skor game">
        {sets.map((set, index) => {
          const winner = getBadmintonSetWinner(set);

          return (
            <div className="badminton-set-row" key={`${game.id}-set-${index}`}>
              <span>Game {index + 1}</span>
              <strong className={winner === "left" ? "set-winner" : undefined}>
                {set.left}
              </strong>
              <b>-</b>
              <strong className={winner === "right" ? "set-winner" : undefined}>
                {set.right}
              </strong>
            </div>
          );
        })}
      </div>

      <div className="game-actions">
        <button
          className="secondary-action"
          disabled={!currentSetWinner || Boolean(matchWinner)}
          onClick={() => onAddSet(game.id)}
          type="button"
        >
          <Plus size={18} />
          Game berikutnya
        </button>
        <button
          className="danger-action"
          onClick={() => onFinishGame(game.id)}
          type="button"
        >
          <Trophy size={18} />
          Selesaikan
        </button>
      </div>
    </section>
  );
}

type BadmintonSideCardProps = {
  color: string;
  disabled: boolean;
  name: string;
  score: number;
  setsWon: number;
  side: BadmintonSide;
  onChangeScore: (side: BadmintonSide, delta: 1 | -1) => void;
};

function BadmintonSideCard({
  color,
  disabled,
  name,
  score,
  setsWon,
  side,
  onChangeScore,
}: BadmintonSideCardProps) {
  return (
    <article className="badminton-side-card">
      <div className="badminton-side-head">
        <span className="panel-kicker">Set menang {setsWon}</span>
        <h3 style={{ color }}>{name}</h3>
      </div>
      <strong className="badminton-live-score">{score}</strong>
      <div className="badminton-score-actions">
        <button
          aria-label={`Kurangi poin ${name}`}
          className="quiet-action"
          disabled={score === 0}
          onClick={() => onChangeScore(side, -1)}
          type="button"
        >
          <Minus size={18} />
        </button>
        <button
          aria-label={`Tambah poin ${name}`}
          className="primary-action"
          disabled={disabled}
          onClick={() => onChangeScore(side, 1)}
          type="button"
        >
          <Plus size={20} />
        </button>
      </div>
    </article>
  );
}
