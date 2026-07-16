import { GameState } from "../types/game";

export interface PlayerView {
  uid: string;
  name: string;
  score: number;
}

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

export function entryOf(game: GameState, uid: string | null): number | null {
  if (!uid) return null;
  const e = game.currentRound?.entries?.[uid];
  return e && e.round === game.round ? e.value : null;
}

export function sumOf(game: GameState, uid: string | null): number | null {
  if (!uid) return null;
  const s = game.currentRound?.sums?.[uid];
  return s && s.round === game.round ? s.value : null;
}

export function numberFor(game: GameState, uid: string | null): number {
  if (!uid) return 0;
  return game.roundNumbers?.[uid] ?? 0;
}
