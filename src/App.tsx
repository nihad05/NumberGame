import { useAuth } from "./hooks/useAuth";
import { useGame } from "./hooks/useGame";
import { Lobby } from "./components/Lobby";
import { WaitingRoom } from "./components/WaitingRoom";
import { Scoreboard } from "./components/Scoreboard";
import { EntryScreen } from "./components/EntryScreen";
import { SumRaceScreen } from "./components/SumRaceScreen";
import { RevealScreen } from "./components/RevealScreen";
import { GameOver } from "./components/GameOver";
import "./App.css";

export default function App() {
  const { uid, error: authError } = useAuth();
  const {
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
  } = useGame(uid);

  const inGame = gameId && game;
  const bothPresent = game && Object.keys(game.players ?? {}).length >= 2;

  return (
    <div className="app">
      {!inGame && (
        <Lobby
          ready={Boolean(uid)}
          error={error ?? authError}
          onCreate={createGame}
          onJoin={joinGame}
        />
      )}

      {inGame && game.status === "waiting" && !bothPresent && (
        <WaitingRoom code={gameId} onLeave={leaveGame} />
      )}

      {inGame && (game.status !== "waiting" || bothPresent) && (
        <div className="game-view">
          <Scoreboard game={game} uid={uid} />

          {game.status === "entry" && (
            <EntryScreen
              game={game}
              uid={uid}
              serverNow={serverNow}
              onSubmit={submitEntry}
            />
          )}

          {game.status === "sumrace" && (
            <SumRaceScreen
              game={game}
              uid={uid}
              serverNow={serverNow}
              onSubmit={submitSum}
            />
          )}

          {game.status === "reveal" && <RevealScreen game={game} uid={uid} />}

          {game.status === "waiting" && bothPresent && (
            <div className="card center">
              <p className="hint pulse">Starting…</p>
            </div>
          )}

          {game.status === "gameover" && (
            <GameOver
              game={game}
              uid={uid}
              onPlayAgain={playAgain}
              onLeave={leaveGame}
            />
          )}
        </div>
      )}
    </div>
  );
}
