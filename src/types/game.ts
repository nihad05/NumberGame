// Shared game types used across every component and hook.

export type GameStatus = "waiting" | "playing" | "reveal" | "gameover";

export type PlayerSlot = "player1" | "player2";

/** Number of round wins needed to take the match. */
export const WIN_TARGET = 10;

/** Players guess a whole number in [1, MAX_NUMBER]. */
export const MAX_NUMBER = 10;

/** Seconds each player has to lock in a guess. */
export const ROUND_SECONDS = 5;

/** How long the reveal screen stays up before the next round, in ms. */
export const REVEAL_MS = 4000;

export interface Player {
  name: string;
  slot: PlayerSlot;
}

export interface Guess {
  /** The number the player picked. */
  guess: number;
  /**
   * Firebase serverTimestamp() — resolves to server epoch millis. Used to
   * decide who guessed correctly *first*, independent of client clocks.
   */
  submittedAt: number | object;
  /**
   * Which round this guess belongs to. `round` only ever increases, so a guess
   * left over from a previous round is simply ignored (its round won't match
   * the current one) — that is how we avoid needing to clear another player's
   * node, which the security rules deliberately forbid.
   */
  round: number;
}

export interface GameState {
  status: GameStatus;

  /** uid of the player who created the game; drives round transitions. */
  hostId: string;

  /** The hidden number both players are trying to guess this round. */
  correctAnswer: number;

  /** 1-based, monotonically increasing round counter (never reset). */
  round: number;

  /** serverTimestamp() marking when the current round's guessing window opened. */
  roundStartedAt: number | object | null;

  /** serverTimestamp() marking when the reveal screen opened (drives next round). */
  revealStartedAt: number | object | null;

  /** Members keyed by uid. */
  players: Record<string, Player>;

  /** Round wins keyed by uid. */
  scores: Record<string, number>;

  /** This round's guesses keyed by uid. Each player may only write their own. */
  currentRound: {
    guesses?: Record<string, Guess>;
  };

  /** uid of the round winner, or null if nobody guessed correctly. */
  roundWinner: string | null;

  /** uid of the match winner once someone reaches WIN_TARGET, else null. */
  matchWinner: string | null;
}
