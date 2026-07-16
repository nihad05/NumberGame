import { GameState } from "../types/game";
import { getPlayerViews, numberFor, sumOf } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
}

export function RevealScreen({ game, uid }: Props) {
  const { me, opponent } = getPlayerViews(game, uid);
  const a = numberFor(game, me?.uid ?? null);
  const b = numberFor(game, opponent?.uid ?? null);
  const mySum = sumOf(game, me?.uid ?? null);
  const oppSum = sumOf(game, opponent?.uid ?? null);

  const iWon = game.roundWinner && game.roundWinner === me?.uid;
  const oppWon = game.roundWinner && game.roundWinner === opponent?.uid;

  let banner: string;
  let bannerClass: string;
  if (!game.roundWinner) {
    banner = "No winner — nobody added it up in time!";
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
      <p className="subtitle">The sum was</p>
      <div className="answer-badge">
        {a} + {b} = {game.correctAnswer}
      </div>

      <div className="reveal-row">
        <AnswerCard
          label={me?.name ?? "You"}
          value={mySum}
          correct={mySum === game.correctAnswer}
          winner={Boolean(iWon)}
        />
        <span className="vs">vs</span>
        <AnswerCard
          label={opponent?.name ?? "Opponent"}
          value={oppSum}
          correct={oppSum === game.correctAnswer}
          winner={Boolean(oppWon)}
        />
      </div>

      <div className={`banner ${bannerClass}`}>{banner}</div>
      <p className="hint pulse">Next round starting…</p>
    </div>
  );
}

function AnswerCard({
  label,
  value,
  correct,
  winner,
}: {
  label: string;
  value: number | null;
  correct: boolean;
  winner: boolean;
}) {
  return (
    <div className={`guess-card ${winner ? "guess-winner" : ""}`}>
      <div className="guess-name">{label}</div>
      <div className={`guess-num ${correct ? "guess-correct" : "guess-wrong"}`}>
        {value ?? "—"}
      </div>
      {winner && <div className="guess-flag">first & correct</div>}
    </div>
  );
}
