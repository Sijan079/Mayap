import assert from "node:assert/strict";
import { createLock, repeatable } from "./pending.ts";

// A button that was pressed cannot be pressed again until its work is done.
export async function runMayapPendingTests() {
  const seen: string[][] = [];
  const run = createLock((keys) => seen.push([...keys]));
  let sent = 0;
  let finish = () => {};
  const slow = () => { sent += 1; return new Promise<void>((resolve) => { finish = resolve; }); };
  const first = run("save", slow);
  await run("save", slow);
  assert.equal(sent, 1, "a second press sends nothing");
  // Another row's button still works.
  let other = 0;
  await run("other", async () => { other += 1; });
  assert.equal(other, 1);
  finish();
  await first;
  assert.deepEqual(seen, [["save"], ["save", "other"], ["save"], []]);
  // A failure frees the button, so it can be tried again.
  await assert.rejects(run("save", async () => { throw new Error("no connection"); }), /no connection/);
  await run("save", async () => { sent += 1; });
  assert.equal(sent, 2);

  // Trying the same form again keeps its id, so the server can tell it is not a second person. A changed form is a new one.
  const withId = repeatable();
  const once = withId({ name: "Ana" });
  assert.match(once.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(withId({ name: "Ana" }).id, once.id);
  assert.notEqual(withId({ name: "Ben" }).id, once.id);
}
