import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

// ---------------------------------------------------------------------------
// 1. Go to https://console.firebase.google.com  ->  create a project (free).
// 2. Add a Web app (</> icon) and copy its config values below.
// 3. In the console: Build -> Realtime Database -> Create database (start in
//    locked mode, then paste database.rules.json into the Rules tab).
// 4. Build -> Authentication -> Sign-in method -> enable "Anonymous".
//
// databaseURL is REQUIRED for the Realtime Database (it is not in the default
// snippet if you created the app before the database). It looks like:
//   https://<project-id>-default-rtdb.firebaseio.com
// or for EU region:
//   https://<project-id>-default-rtdb.europe-west1.firebasedatabase.app
// ---------------------------------------------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyANaYFnElerK_gFH9dIN62tQLQ6RnScgx4",
  authDomain: "number-game-90f63.firebaseapp.com",
  projectId: "number-game-90f63",
  // Required for Realtime Database. This is the US default; if the console
  // shows a different URL when you create the DB (e.g. ...europe-west1
  // .firebasedatabase.app), paste that exact value here instead.
  databaseURL: "https://number-game-90f63-default-rtdb.firebaseio.com",
  storageBucket: "number-game-90f63.firebasestorage.app",
  messagingSenderId: "107806140413",
  appId: "1:107806140413:web:ecbf69f192a2b0ab4e9b94",
  measurementId: "G-PXNJNK5CF1"
};

const app = initializeApp(firebaseConfig);

export const db = getDatabase(app);
export const auth = getAuth(app);
