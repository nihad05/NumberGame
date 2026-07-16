export type GameStatus = "waiting" | "entry" | "sumrace" | "reveal" | "gameover";

export type PlayerSlot = "player1" | "player2";

export const WIN_TARGET = 10;

export const ENTRY_MIN = 1;
export const ENTRY_MAX = 99;

export const ENTRY_SECONDS = 5;
export const SUM_SECONDS = 10;
export const REVEAL_MS = 4000;

export interface Player {
  name: string;
  slot: PlayerSlot;
}

export interface Entry {
  value: number;
  round: number;
}

export interface SumSubmission {
  value: number;
  submittedAt: number | object;
  round: number;
}

export interface GameState {
  status: GameStatus;
  hostId: string;
  round: number;
  correctAnswer: number;
  roundNumbers: Record<string, number>;
  entryStartedAt: number | object | null;
  sumStartedAt: number | object | null;
  revealStartedAt: number | object | null;
  players: Record<string, Player>;
  scores: Record<string, number>;
  currentRound: {
    entries?: Record<string, Entry>;
    sums?: Record<string, SumSubmission>;
  };
  roundWinner: string | null;
  matchWinner: string | null;
}
