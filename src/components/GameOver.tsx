import { GameState } from "../types/game";
import { getPlayerViews } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
  onPlayAgain: () => void;
  onLeave: () => void;
}

export function GameOver({ game, uid, onPlayAgain, onLeave }: Props) {
  const { me, opponent } = getPlayerViews(game, uid);
  const iWon = game.matchWinner === me?.uid;
  const isHost = game.hostId === uid;

  return (
    <div className="card center">
      <h2 className={`title ${iWon ? "win-text" : "lose-text"}`}>
        {iWon ? "You win the match! 🏆" : `${opponent?.name ?? "Opponent"} wins the match`}
      </h2>

      <div className="final-score">
        <span>{me?.name ?? "You"} {me?.score ?? 0}</span>
        <span className="dash">—</span>
        <span>{opponent?.score ?? 0} {opponent?.name ?? "Opponent"}</span>
      </div>

      {isHost ? (
        <button className="btn btn-primary btn-block" onClick={onPlayAgain}>
          Play again
        </button>
      ) : (
        <p className="hint pulse">Waiting for the host to start a new match…</p>
      )}
      <button className="btn btn-ghost" onClick={onLeave}>
        Leave game
      </button>
    </div>
  );
}
