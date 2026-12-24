import { useState } from "react";
import { createLock } from "./pending";

const NONE: ReadonlySet<string> = new Set();

// run() starts the work for a key and ignores a second press; pending() says whether to show it as busy.
export function usePending() {
  const [keys, setKeys] = useState(NONE);
  const [run] = useState(() => createLock(setKeys));
  return { run, pending: (key: string) => keys.has(key) };
}
