import { GameState, WIN_TARGET } from "../types/game";
import { getPlayerViews } from "../lib/players";

interface Props {
  game: GameState;
  uid: string | null;
}

export function Scoreboard({ game, uid }: Props) {
  const { me, opponent } = getPlayerViews(game, uid);

  return (
    <div className="scoreboard">
      <div className="score-side">
        <div className="score-name">{me?.name ?? "You"}</div>
        <div className="score-value">{me?.score ?? 0}</div>
      </div>
      <div className="score-meta">
        <div className="score-round">Round {Math.max(game.round, 1)}</div>
        <div className="score-target">first to {WIN_TARGET}</div>
      </div>
      <div className="score-side">
        <div className="score-name">{opponent?.name ?? "Waiting…"}</div>
        <div className="score-value">{opponent?.score ?? 0}</div>
      </div>
    </div>
  );
}
