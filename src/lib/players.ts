import { GameState } from "../types/game";

export interface PlayerView {
  uid: string;
  name: string;
  score: number;
}

/** Split the game's players into "me" and "opponent" (either may be absent). */
export function getPlayerViews(game: GameState, myUid: string | null) {
  const entries = Object.entries(game.players ?? {});
  let me: PlayerView | null = null;
  let opponent: PlayerView | null = null;

  for (const [uid, p] of entries) {
    const view: PlayerView = { uid, name: p.name, score: game.scores?.[uid] ?? 0 };
    if (uid === myUid) me = view;
    else opponent = view;
  }
  return { me, opponent };
}

export function guessOf(game: GameState, uid: string | null): number | null {
  if (!uid) return null;
  const g = game.currentRound?.guesses?.[uid];
  return g && g.round === game.round ? g.guess : null;
}
