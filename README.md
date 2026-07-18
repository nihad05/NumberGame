# For Palying
https://number-game-90f63.web.app/

# Number Duel

Two-player real-time number-guessing duel. React + TypeScript (Vite) + Firebase
Realtime Database. Each round a hidden number appears; both players get 5 seconds
to guess it privately, then guesses are revealed. Whoever guessed correctly with
the earliest **server** timestamp wins the round. First to 10 round wins takes the
match. Built to run for **$0** on Firebase's free (Spark) plan.

## How the game is structured

```
src/
  firebase.ts            # Firebase init (fill in your keys)
  types/game.ts          # shared GameState interface + constants
  lib/players.ts         # small helpers to read "me" vs "opponent"
  hooks/
    useAuth.ts           # anonymous sign-in -> stable player uid
    useServerTime.ts     # server-clock offset for a fair countdown
    useGame.ts           # all game logic (create/join/guess + host driver)
  components/
    Lobby.tsx            # create game / join by room code
    WaitingRoom.tsx      # share the room code, wait for player 2
    Scoreboard.tsx       # both scores + round
    GuessScreen.tsx      # countdown + number pad
    RevealScreen.tsx     # both numbers + round winner
    GameOver.tsx         # match winner + play again
database.rules.json      # RTDB security rules (each player writes only own guess)
```

Database shape under `games/{roomCode}`:

```
status          "waiting" | "playing" | "reveal" | "gameover"
hostId          uid of the creator (drives round transitions)
correctAnswer   the hidden number for this round
round           monotonic round counter
roundStartedAt  serverTimestamp() — when guessing opened
revealStartedAt serverTimestamp() — when reveal opened
players/{uid}   { name, slot }
scores/{uid}    round wins
currentRound/guesses/{uid}   { guess, submittedAt: serverTimestamp(), round }
roundWinner     uid | null
matchWinner     uid | null
```

Fairness: guesses are stamped with Firebase `serverTimestamp()`, never the phone's
clock, so the "who was first" decision can't be gamed by a wrong device clock.

## Firebase setup (one-time, free)

1. Create a project at <https://console.firebase.google.com> (no billing needed).
2. **Build → Realtime Database → Create database** → start in *locked mode*.
   Then open the **Rules** tab, paste the contents of `database.rules.json`, Publish.
3. **Build → Authentication → Get started → Sign-in method → enable Anonymous.**
4. **Project settings → General → Your apps → Web (`</>`)** → register an app and
   copy the config values into `src/firebase.ts` (including `databaseURL`).

## Run locally

```bash
npm install
npm run dev        # serves on http://localhost:5173 and your LAN IP
```

`npm run dev` uses `--host`, so open the printed **Network** URL
(e.g. `http://192.168.0.101:5173`) on your phone while it's on the same Wi-Fi.
Open the app in two tabs/phones: one taps **Create game**, the other **Join** with
the room code.

## Deploy for $0 (play from anywhere)

Firebase Hosting is free on the Spark plan:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting     # public dir: dist,  single-page app: yes,  no auto-build
npm run build
firebase deploy
```

You'll get a public `https://<project>.web.app` URL you and your friend can open on
any phone.

## Notes

- The "host" (game creator) client drives round timing. Keep that tab/phone open
  during a match; if it closes mid-match the round timer pauses until it returns.
- Playing surface is 1–10 by default. Change `MAX_NUMBER` / `WIN_TARGET` /
  `ROUND_SECONDS` in `src/types/game.ts`.
