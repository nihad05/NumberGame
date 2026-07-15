import { useCallback, useEffect, useRef, useState } from "react";
import { get, onValue, ref, serverTimestamp, set, update } from "firebase/database";
import { db } from "../firebase";
import {
  GameState,
  Guess,
  MAX_NUMBER,
  REVEAL_MS,
  ROUND_SECONDS,
  WIN_TARGET,
} from "../types/game";
import { useServerTime } from "./useServerTime";

const ROOM_CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I/L
const ROUND_MS = ROUND_SECONDS * 1000;

function randomRoomCode(len = 4): string {
  let code = "";
  for (let i = 0; i < len; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function randomAnswer(): number {
  return Math.floor(Math.random() * MAX_NUMBER) + 1;
}

// Built as a flat set of top-level fields so it can be written with update():
// each field path is authorised individually by the security rules (a single
// set() on the whole game node would need a cascading write we deliberately
// don't grant). currentRound is intentionally omitted — it is created lazily
// when the first guess is written.
function newGameFields(hostId: string, hostName: string): Record<string, unknown> {
  return {
    status: "waiting",
    hostId,
    correctAnswer: 0,
    round: 0,
    roundStartedAt: null,
    revealStartedAt: null,
    players: { [hostId]: { name: hostName, slot: "player1" } },
    scores: { [hostId]: 0 },
    roundWinner: null,
    matchWinner: null,
  };
}

/** Whoever guessed the answer with the earliest server timestamp wins. */
function computeRoundWinner(game: GameState): string | null {
  const guesses = game.currentRound?.guesses ?? {};
  let winner: string | null = null;
  let best = Infinity;
  for (const [uid, g] of Object.entries(guesses)) {
    if (
      g.round === game.round &&
      g.guess === game.correctAnswer &&
      typeof g.submittedAt === "number" &&
      g.submittedAt < best
    ) {
      best = g.submittedAt;
      winner = uid;
    }
  }
  return winner;
}

/** Count guesses that belong to the current round (ignoring stale leftovers). */
function currentRoundGuessCount(game: GameState): number {
  const guesses = game.currentRound?.guesses ?? {};
  return Object.values(guesses).filter((g) => g.round === game.round).length;
}

function ms(value: number | object | null | undefined): number | null {
  return typeof value === "number" ? value : null;
}

export function useGame(uid: string | null) {
  const [gameId, setGameId] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { serverNow } = useServerTime();

  // Latest values kept in refs so the host driver reads fresh state.
  const gameRef = useRef<GameState | null>(null);
  const uidRef = useRef<string | null>(uid);
  const serverNowRef = useRef(serverNow);
  const handled = useRef<Set<string>>(new Set());

  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  useEffect(() => {
    uidRef.current = uid;
  }, [uid]);
  useEffect(() => {
    serverNowRef.current = serverNow;
  }, [serverNow]);

  // Subscribe to the current game.
  useEffect(() => {
    if (!gameId) {
      setGame(null);
      return;
    }
    const unsub = onValue(ref(db, `games/${gameId}`), (snap) => {
      setGame(snap.exists() ? (snap.val() as GameState) : null);
    });
    return unsub;
  }, [gameId]);

  const createGame = useCallback(
    async (name: string) => {
      if (!uid) return;
      setError(null);
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = randomRoomCode();
        const snap = await get(ref(db, `games/${code}`));
        if (snap.exists()) continue;
        await update(
          ref(db, `games/${code}`),
          newGameFields(uid, name.trim() || "Player 1"),
        );
        setGameId(code);
        return;
      }
      setError("Could not create a room, please try again.");
    },
    [uid],
  );

  const joinGame = useCallback(
    async (rawCode: string, name: string) => {
      if (!uid) return;
      setError(null);
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setError("Enter a room code.");
        return;
      }
      const snap = await get(ref(db, `games/${code}`));
      if (!snap.exists()) {
        setError("No game with that code.");
        return;
      }
      const g = snap.val() as GameState;
      const players = g.players ?? {};
      const alreadyIn = Boolean(players[uid]);
      if (!alreadyIn && Object.keys(players).length >= 2) {
        setError("That game is full.");
        return;
      }
      if (!alreadyIn) {
        await update(ref(db, `games/${code}`), {
          [`players/${uid}`]: { name: name.trim() || "Player 2", slot: "player2" },
          [`scores/${uid}`]: 0,
        });
      }
      setGameId(code);
    },
    [uid],
  );

  const submitGuess = useCallback(
    async (guess: number) => {
      const id = gameId;
      const u = uid;
      const g = gameRef.current;
      if (!id || !u || !g || g.status !== "playing") return;
      const payload: Guess = {
        guess,
        submittedAt: serverTimestamp(),
        round: g.round,
      };
      await set(ref(db, `games/${id}/currentRound/guesses/${u}`), payload);
    },
    [gameId, uid],
  );

  const leaveGame = useCallback(() => {
    setGameId(null);
    setGame(null);
    setError(null);
    handled.current.clear();
  }, []);

  // ---- Host driver: only the host mutates shared round state. ----
  const startRound = useCallback((g: GameState, id: string) => {
    update(ref(db, `games/${id}`), {
      status: "playing",
      correctAnswer: randomAnswer(),
      round: (g.round ?? 0) + 1,
      roundStartedAt: serverTimestamp(),
      revealStartedAt: null,
      roundWinner: null,
      matchWinner: null,
    });
  }, []);

  const revealRound = useCallback((g: GameState, id: string) => {
    const winner = computeRoundWinner(g);
    const updates: Record<string, unknown> = {
      roundWinner: winner,
      revealStartedAt: serverTimestamp(),
      status: "reveal",
    };
    if (winner) {
      const nextScore = (g.scores?.[winner] ?? 0) + 1;
      updates[`scores/${winner}`] = nextScore;
      if (nextScore >= WIN_TARGET) {
        updates.status = "gameover";
        updates.matchWinner = winner;
      }
    }
    update(ref(db, `games/${id}`), updates);
  }, []);

  useEffect(() => {
    const tick = () => {
      const g = gameRef.current;
      const id = gameId;
      const u = uidRef.current;
      if (!g || !id || !u || g.hostId !== u) return;

      const now = serverNowRef.current();
      const players = g.players ?? {};
      const bothHere = Object.keys(players).length >= 2;

      // Start the first round once both players are present.
      if (g.status === "waiting" && bothHere) {
        const key = `start-${g.round}`;
        if (!handled.current.has(key)) {
          handled.current.add(key);
          startRound(g, id);
        }
        return;
      }

      // Reveal at the 5s mark, or early once both players have locked in.
      if (g.status === "playing") {
        const startedAt = ms(g.roundStartedAt);
        if (startedAt == null) return;
        const guessCount = currentRoundGuessCount(g);
        const timeUp = now - startedAt >= ROUND_MS;
        if (timeUp || guessCount >= 2) {
          const key = `reveal-${g.round}`;
          if (!handled.current.has(key)) {
            handled.current.add(key);
            revealRound(g, id);
          }
        }
        return;
      }

      // After the reveal window, roll into the next round.
      if (g.status === "reveal") {
        const revealAt = ms(g.revealStartedAt);
        if (revealAt == null) return;
        if (now - revealAt >= REVEAL_MS) {
          const key = `next-${g.round}`;
          if (!handled.current.has(key)) {
            handled.current.add(key);
            startRound(g, id);
          }
        }
      }
    };

    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [gameId, startRound, revealRound]);

  const playAgain = useCallback(async () => {
    const g = gameRef.current;
    const id = gameId;
    const u = uid;
    if (!g || !id || !u || g.hostId !== u) return;
    const scoreReset: Record<string, number> = {};
    for (const pid of Object.keys(g.players ?? {})) scoreReset[pid] = 0;
    handled.current.clear();
    await update(ref(db, `games/${id}`), {
      status: "waiting",
      scores: scoreReset,
      matchWinner: null,
      roundWinner: null,
      roundStartedAt: null,
      revealStartedAt: null,
    });
  }, [gameId, uid]);

  return {
    gameId,
    game,
    error,
    createGame,
    joinGame,
    submitGuess,
    playAgain,
    leaveGame,
    serverNow,
  };
}
