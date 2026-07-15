import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../firebase";

/**
 * Firebase publishes the estimated clock skew between this device and its
 * servers at `.info/serverTimeOffset`. Adding it to Date.now() gives an
 * approximate *server* time, which we use to render a fair countdown on both
 * devices even if their local clocks disagree.
 */
export function useServerTime() {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    return onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
      setOffset(snap.val() ?? 0);
    });
  }, []);

  const serverNow = () => Date.now() + offset;
  return { offset, serverNow };
}
