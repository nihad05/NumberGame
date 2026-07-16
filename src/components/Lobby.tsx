import { FormEvent, useState } from "react";

interface Props {
  ready: boolean;
  error: string | null;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
}

export function Lobby({ ready, error, onCreate, onJoin }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const create = (e: FormEvent) => {
    e.preventDefault();
    onCreate(name);
  };
  const join = (e: FormEvent) => {
    e.preventDefault();
    onJoin(code, name);
  };

  return (
    <div className="card">
      <h1 className="title">Sum Duel</h1>
      <p className="subtitle">
        Write a number, then race to add both numbers first.
      </p>

      <label className="label" htmlFor="name">
        Your name
      </label>
      <input
        id="name"
        className="input"
        value={name}
        maxLength={16}
        placeholder="e.g. Nihad"
        onChange={(e) => setName(e.target.value)}
      />

      <form onSubmit={create}>
        <button className="btn btn-primary btn-block" disabled={!ready}>
          Create game
        </button>
      </form>

      <div className="divider">or</div>

      <form onSubmit={join} className="join-row">
        <input
          className="input input-code"
          value={code}
          maxLength={6}
          placeholder="ROOM CODE"
          autoCapitalize="characters"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className="btn btn-block" disabled={!ready}>
          Join
        </button>
      </form>

      {!ready && <p className="hint">Connecting…</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
