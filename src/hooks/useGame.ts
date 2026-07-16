import { useCallback, useEffect, useRef, useState } from "react";
import { get, onValue, ref, serverTimestamp, set, update } from "firebase/database";
import { db } from "../firebase";
import {
  Entry,
  ENTRY_SECONDS,
  GameState,
  REVEAL_MS,
  SumSubmission,
  SUM_SECONDS,
  WIN_TARGET,
} from "../types/game";
import { useServerTime } from "./useServerTime";

const ROOM_CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const ENTRY_MS = ENTRY_SECONDS * 1000;
const SUM_MS = SUM_SECONDS * 1000;

function randomRoomCode(len = 4): string {
  let code = "";
  for (let i = 0; i < len; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function newGameFields(hostId: string, hostName: string): Record<string, unknown> {
  return {
    status: "waiting",
    hostId,
    round: 0,
    correctAnswer: 0,
    entryStartedAt: null,
    sumStartedAt: null,
    revealStartedAt: null,
    players: { [hostId]: { name: hostName, slot: "player1" } },
    scores: { [hostId]: 0 },
    roundWinner: null,
    matchWinner: null,
  };
}

function currentEntries(game: GameState): Record<string, number> {
  const entries = game.currentRound?.entries ?? {};
  const out: Record<string, number> = {};
  for (const [uid, e] of Object.entries(entries)) {
    if (e.round === game.round) out[uid] = e.value;
  }
  return out;
}

function computeRoundWinner(game: GameState): string | null {
  const sums = game.currentRound?.sums ?? {};
  let winner: string | null = null;
  let best = Infinity;
  for (const [uid, s] of Object.entries(sums)) {
    if (
      s.round === game.round &&
      s.value === game.correctAnswer &&
      typeof s.submittedAt === "number" &&
      s.submittedAt < best
    ) {
      best = s.submittedAt;
      winner = uid;
    }
  }
  return winner;
}

function hasCorrectSum(game: GameState): boolean {
  const sums = game.currentRound?.sums ?? {};
  return Object.values(sums).some(
    (s) =>
      s.round === game.round &&
      s.value === game.correctAnswer &&
      typeof s.submittedAt === "number",
  );
}

function ms(value: number | object | null | undefined): number | null {
  return typeof value === "number" ? value : null;
}

export function useGame(uid: string | null) {
  const [gameId, setGameId] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { serverNow } = useServerTime();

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

  const submitEntry = useCallback(
    async (value: number) => {
      const id = gameId;
      const u = uid;
      const g = gameRef.current;
      if (!id || !u || !g || g.status !== "entry") return;
      const payload: Entry = { value, round: g.round };
      await set(ref(db, `games/${id}/currentRound/entries/${u}`), payload);
    },
    [gameId, uid],
  );

  const submitSum = useCallback(
    async (value: number) => {
      const id = gameId;
      const u = uid;
      const g = gameRef.current;
      if (!id || !u || !g || g.status !== "sumrace") return;
      const payload: SumSubmission = {
        value,
        submittedAt: serverTimestamp(),
        round: g.round,
      };
      await set(ref(db, `games/${id}/currentRound/sums/${u}`), payload);
    },
    [gameId, uid],
  );

  const leaveGame = useCallback(() => {
    setGameId(null);
    setGame(null);
    setError(null);
    handled.current.clear();
  }, []);

  const startRound = useCallback((g: GameState, id: string) => {
    update(ref(db, `games/${id}`), {
      status: "entry",
      round: (g.round ?? 0) + 1,
      correctAnswer: 0,
      roundNumbers: null,
      entryStartedAt: serverTimestamp(),
      sumStartedAt: null,
      revealStartedAt: null,
      roundWinner: null,
      matchWinner: null,
    });
  }, []);

  const startSumRace = useCallback((g: GameState, id: string) => {
    const entries = currentEntries(g);
    const numbers: Record<string, number> = {};
    let target = 0;
    for (const pid of Object.keys(g.players ?? {})) {
      const value = entries[pid] ?? 0;
      numbers[pid] = value;
      target += value;
    }
    update(ref(db, `games/${id}`), {
      status: "sumrace",
      roundNumbers: numbers,
      correctAnswer: target,
      sumStartedAt: serverTimestamp(),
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
    const once = (key: string, fn: () => void) => {
      if (!handled.current.has(key)) {
        handled.current.add(key);
        fn();
      }
    };

    const tick = () => {
      const g = gameRef.current;
      const id = gameId;
      const u = uidRef.current;
      if (!g || !id || !u || g.hostId !== u) return;

      const now = serverNowRef.current();
      const players = g.players ?? {};
      const playerCount = Object.keys(players).length;
      const bothHere = playerCount >= 2;

      if (g.status === "waiting" && bothHere) {
        once(`start-${g.round}`, () => startRound(g, id));
        return;
      }

      if (g.status === "entry") {
        const startedAt = ms(g.entryStartedAt);
        if (startedAt == null) return;
        const entered = Object.keys(currentEntries(g)).length;
        const timeUp = now - startedAt >= ENTRY_MS;
        if (entered >= playerCount || timeUp) {
          once(`sum-${g.round}`, () => startSumRace(g, id));
        }
        return;
      }

      if (g.status === "sumrace") {
        const startedAt = ms(g.sumStartedAt);
        if (startedAt == null) return;
        const timeUp = now - startedAt >= SUM_MS;
        if (timeUp || hasCorrectSum(g)) {
          once(`reveal-${g.round}`, () => revealRound(g, id));
        }
        return;
      }

      if (g.status === "reveal") {
        const revealAt = ms(g.revealStartedAt);
        if (revealAt == null) return;
        if (now - revealAt >= REVEAL_MS) {
          once(`next-${g.round}`, () => startRound(g, id));
        }
      }
    };

    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [gameId, startRound, startSumRace, revealRound]);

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
      correctAnswer: 0,
      roundNumbers: null,
      matchWinner: null,
      roundWinner: null,
      entryStartedAt: null,
      sumStartedAt: null,
      revealStartedAt: null,
    });
  }, [gameId, uid]);

  return {
    gameId,
    game,
    error,
    createGame,
    joinGame,
    submitEntry,
    submitSum,
    playAgain,
    leaveGame,
    serverNow,
  };
}
