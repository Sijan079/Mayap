import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function runLandingTests() {
  const page = readFileSync(join(process.cwd(), "src", "app", "page.tsx"), "utf8");
  assert.match(page, /<Showcase \/>/);
  const showcase = readFileSync(join(process.cwd(), "src", "features", "mayap", "landing", "showcase.tsx"), "utf8");
  // Each moving screenshot has a still one for people who turn motion off.
  for (const name of ["search", "person", "teams"]) {
    for (const type of ["gif", "png"]) assert.ok(existsSync(join(process.cwd(), "public", "brand", "landing", `${name}.${type}`)), `${name}.${type}`);
  }
  assert.match(showcase, /prefers-reduced-motion: reduce/);
}
