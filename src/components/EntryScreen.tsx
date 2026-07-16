import { FormEvent, useEffect, useState } from "react";
import { ENTRY_MAX, ENTRY_MIN, ENTRY_SECONDS, GameState } from "../types/game";
import { entryOf } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
  serverNow: () => number;
  onSubmit: (n: number) => void;
}

const ENTRY_MS = ENTRY_SECONDS * 1000;

export function EntryScreen({ game, uid, serverNow, onSubmit }: Props) {
  const [remaining, setRemaining] = useState(ENTRY_SECONDS);
  const [text, setText] = useState("");

  const startedAt =
    typeof game.entryStartedAt === "number" ? game.entryStartedAt : null;

  useEffect(() => {
    const update = () => {
      if (startedAt == null) {
        setRemaining(ENTRY_SECONDS);
        return;
      }
      const left = Math.max(0, ENTRY_MS - (serverNow() - startedAt));
      setRemaining(Math.ceil(left / 1000));
    };
    update();
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [startedAt, serverNow]);

  const mine = entryOf(game, uid);
  const locked = mine != null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.floor(Number(text));
    if (!Number.isFinite(n) || n < ENTRY_MIN || n > ENTRY_MAX) return;
    onSubmit(n);
  };

  return (
    <div className="card center">
      <div className={`countdown ${remaining <= 2 ? "urgent" : ""}`}>
        {remaining}
      </div>
      <p className="subtitle">
        {locked
          ? "Locked in — waiting for your rival…"
          : `Write a number (${ENTRY_MIN}–${ENTRY_MAX})`}
      </p>

      <form onSubmit={submit} className="entry-form">
        <input
          className="input input-number"
          type="number"
          inputMode="numeric"
          min={ENTRY_MIN}
          max={ENTRY_MAX}
          value={locked ? String(mine) : text}
          disabled={locked}
          autoFocus
          placeholder="?"
          onChange={(e) => setText(e.target.value)}
        />
        <button
          className="btn btn-primary btn-block"
          disabled={locked || text.trim() === ""}
        >
          Lock in
        </button>
      </form>

      {locked && <p className="hint pulse">Your number: {mine}</p>}
    </div>
  );
}
