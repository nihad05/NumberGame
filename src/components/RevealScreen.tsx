import { GameState } from "../types/game";
import { getPlayerViews, guessOf } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
}

export function RevealScreen({ game, uid }: Props) {
  const { me, opponent } = getPlayerViews(game, uid);
  const myGuess = guessOf(game, me?.uid ?? null);
  const oppGuess = guessOf(game, opponent?.uid ?? null);

  const iWon = game.roundWinner && game.roundWinner === me?.uid;
  const oppWon = game.roundWinner && game.roundWinner === opponent?.uid;

  let banner: string;
  let bannerClass: string;
  if (!game.roundWinner) {
    banner = "No winner — nobody nailed it!";
    bannerClass = "banner-neutral";
  } else if (iWon) {
    banner = "You won the round! 🎉";
    bannerClass = "banner-win";
  } else {
    banner = `${opponent?.name ?? "Opponent"} won the round`;
    bannerClass = "banner-lose";
  }

  return (
    <div className="card center">
      <p className="subtitle">The number was</p>
      <div className="answer-badge">{game.correctAnswer}</div>

      <div className="reveal-row">
        <GuessCard
          label={me?.name ?? "You"}
          guess={myGuess}
          correct={myGuess === game.correctAnswer}
          winner={Boolean(iWon)}
        />
        <span className="vs">vs</span>
        <GuessCard
          label={opponent?.name ?? "Opponent"}
          guess={oppGuess}
          correct={oppGuess === game.correctAnswer}
          winner={Boolean(oppWon)}
        />
      </div>

      <div className={`banner ${bannerClass}`}>{banner}</div>
      <p className="hint pulse">Next round starting…</p>
    </div>
  );
}

function GuessCard({
  label,
  guess,
  correct,
  winner,
}: {
  label: string;
  guess: number | null;
  correct: boolean;
  winner: boolean;
}) {
  return (
    <div className={`guess-card ${winner ? "guess-winner" : ""}`}>
      <div className="guess-name">{label}</div>
      <div className={`guess-num ${correct ? "guess-correct" : "guess-wrong"}`}>
        {guess ?? "—"}
      </div>
      {winner && <div className="guess-flag">first & correct</div>}
    </div>
  );
}
