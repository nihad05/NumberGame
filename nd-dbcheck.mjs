import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getDatabase, ref, get, update } from "firebase/database";

const cfg = {
  apiKey: "AIzaSyANaYFnElerK_gFH9dIN62tQLQ6RnScgx4",
  authDomain: "number-game-90f63.firebaseapp.com",
  projectId: "number-game-90f63",
  databaseURL: "https://number-game-90f63-default-rtdb.firebaseio.com",
  storageBucket: "number-game-90f63.firebasestorage.app",
  messagingSenderId: "107806140413",
  appId: "1:107806140413:web:ecbf69f192a2b0ab4e9b94",
};
const app = initializeApp(cfg);
const auth = getAuth(app);
const db = getDatabase(app);

const cred = await signInAnonymously(auth);
const uid = cred.user.uid;
console.log("AUTH OK uid:", uid);

try {
  await get(ref(db, ".info/serverTimeOffset"));
  console.log("DB REACHABLE OK");
} catch (e) { console.log("DB UNREACHABLE:", e.code || e.message); }

const code = "TEST";
try {
  await update(ref(db, `games/${code}`), {
    status: "waiting", hostId: uid, correctAnswer: 0, round: 0,
    roundStartedAt: null, revealStartedAt: null,
    players: { [uid]: { name: "Test", slot: "player1" } },
    scores: { [uid]: 0 }, roundWinner: null, matchWinner: null,
  });
  console.log("CREATE GAME WRITE OK");
} catch (e) { console.log("CREATE GAME WRITE FAILED:", e.code || e.message); }
process.exit(0);
