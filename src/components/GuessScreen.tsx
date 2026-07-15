import { useEffect, useState } from "react";
import { GameState, MAX_NUMBER, ROUND_SECONDS } from "../types/game";
import { guessOf } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
  serverNow: () => number;
  onGuess: (n: number) => void;
}

const ROUND_MS = ROUND_SECONDS * 1000;
const NUMBERS = Array.from({ length: MAX_NUMBER }, (_, i) => i + 1);

export function GuessScreen({ game, uid, serverNow, onGuess }: Props) {
  const [remaining, setRemaining] = useState(ROUND_SECONDS);

  const startedAt =
    typeof game.roundStartedAt === "number" ? game.roundStartedAt : null;

  useEffect(() => {
    const update = () => {
      if (startedAt == null) {
        setRemaining(ROUND_SECONDS);
        return;
      }
      const left = Math.max(0, ROUND_MS - (serverNow() - startedAt));
      setRemaining(Math.ceil(left / 1000));
    };
    update();
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [startedAt, serverNow]);

  const myGuess = guessOf(game, uid);
  const locked = myGuess != null;

  return (
    <div className="card center">
      <div className={`countdown ${remaining <= 2 ? "urgent" : ""}`}>
        {remaining}
      </div>
      <p className="subtitle">
        {locked ? "Locked in — waiting for the reveal…" : "Pick the number!"}
      </p>

      <div className="number-grid">
        {NUMBERS.map((n) => (
          <button
            key={n}
            className={`num-btn ${myGuess === n ? "num-selected" : ""}`}
            disabled={locked}
            onClick={() => onGuess(n)}
          >
            {n}
          </button>
        ))}
      </div>

      {locked && <p className="hint pulse">Your guess: {myGuess}</p>}
    </div>
  );
}
