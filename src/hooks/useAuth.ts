import { useEffect, useState } from "react";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { auth } from "../firebase";

/**
 * Signs the browser in anonymously (free, no UI) and returns a stable uid.
 * The uid identifies a player and is what the database rules check so that a
 * player can only write their own guess.
 */
export function useAuth() {
  const [uid, setUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUid(user.uid);
      } else {
        signInAnonymously(auth).catch((e) =>
          setError(e?.message ?? "Sign-in failed"),
        );
      }
    });
    return unsub;
  }, []);

  return { uid, error };
}
