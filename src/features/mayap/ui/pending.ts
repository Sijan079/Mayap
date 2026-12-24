// One press at a time. Each key (a row, a button) runs one piece of work; pressing again before it ends does nothing.
export function createLock(changed: (keys: ReadonlySet<string>) => void) {
  const going = new Set<string>();
  return async (key: string, work: () => Promise<unknown>) => {
    if (going.has(key)) return;
    going.add(key);
    changed(new Set(going));
    try {
      await work();
    } finally {
      going.delete(key);
      changed(new Set(going));
    }
  };
}

// randomUUID is missing on plain http addresses, such as a phone opening the dev server.
function newId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// For a form that adds something. A lost connection can hide a save that worked, so sending the same answers again
// keeps the same id and the server adds it once. Changed answers get a new id.
export function repeatable() {
  let last = "";
  let id = "";
  return <T extends object>(body: T): T & { id: string } => {
    const text = JSON.stringify(body);
    if (text !== last) {
      last = text;
      id = newId();
    }
    return { ...body, id };
  };
}

// After sending the browser to another page: the button stays busy until the page is gone, or until Back brings it back.
export const untilBack = () => new Promise<void>((resolve) => globalThis.addEventListener("pageshow", () => resolve(), { once: true }));
