import { FormEvent, useEffect, useState } from "react";
import { GameState, SUM_SECONDS } from "../types/game";
import { getPlayerViews, numberFor, sumOf } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
  serverNow: () => number;
  onSubmit: (n: number) => void;
}

const SUM_MS = SUM_SECONDS * 1000;

export function SumRaceScreen({ game, uid, serverNow, onSubmit }: Props) {
  const [remaining, setRemaining] = useState(SUM_SECONDS);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);

  const startedAt =
    typeof game.sumStartedAt === "number" ? game.sumStartedAt : null;

  useEffect(() => {
    const update = () => {
      if (startedAt == null) {
        setRemaining(SUM_SECONDS);
        return;
      }
      const left = Math.max(0, SUM_MS - (serverNow() - startedAt));
      setRemaining(Math.ceil(left / 1000));
    };
    update();
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [startedAt, serverNow]);

  const { me, opponent } = getPlayerViews(game, uid);
  const a = numberFor(game, me?.uid ?? null);
  const b = numberFor(game, opponent?.uid ?? null);

  const mySum = sumOf(game, uid);
  const solved = mySum != null && mySum === game.correctAnswer;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (solved) return;
    const n = Math.floor(Number(text));
    if (!Number.isFinite(n) || text.trim() === "") return;
    onSubmit(n);
    setWrong(n !== game.correctAnswer);
    setText("");
  };

  return (
    <div className="card center">
      <div className={`countdown ${remaining <= 3 ? "urgent" : ""}`}>
        {remaining}
      </div>
      <p className="subtitle">Add them up — fastest correct answer wins!</p>

      <div className="sum-row">
        <span className="operand">{a}</span>
        <span className="sum-op">+</span>
        <span className="operand">{b}</span>
        <span className="sum-op">=</span>
        <span className="operand qmark">?</span>
      </div>

      {solved ? (
        <p className="hint pulse">You answered {mySum} — waiting for the reveal…</p>
      ) : (
        <form onSubmit={submit} className="entry-form">
          <input
            className={`input input-number ${wrong ? "input-wrong" : ""}`}
            type="number"
            inputMode="numeric"
            value={text}
            autoFocus
            placeholder="sum"
            onChange={(e) => {
              setText(e.target.value);
              setWrong(false);
            }}
          />
          <button
            className="btn btn-primary btn-block"
            disabled={text.trim() === ""}
          >
            Submit sum
          </button>
        </form>
      )}

      {wrong && !solved && <p className="error">Not quite — try again!</p>}
    </div>
  );
}
