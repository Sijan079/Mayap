import assert from "node:assert/strict";
import { isHiddenModulePath } from "./module-gates.ts";

export function runModuleGateTests() {
  // Captions is hidden for the Mayap UI check (2026-12-22): code and data stay, every route is refused.
  for (const path of [
    "/captions",
    "/captions/live/00000000-0000-4000-8000-000000000000",
    "/api/captions/live/00000000-0000-4000-8000-000000000000",
    "/api/caption-sessions",
    "/api/caption-link/regenerate",
    "/api/workspaces/church/caption-sessions/abc/lines",
    "/api/workspaces/church/caption-link",
    "/api/workspaces/church/captions/live/x",
  ]) {
    assert.equal(isHiddenModulePath(path, false), true, `${path} must be refused while Captions is hidden`);
    assert.equal(isHiddenModulePath(path, true), false, `${path} must open again when Captions is on`);
  }
  for (const path of ["/", "/login", "/workspaces", "/w/church/people", "/api/people", "/api/workspaces/church/people", "/captionsx", "/api/internal/keep-alive", "/api/health"]) {
    assert.equal(isHiddenModulePath(path, false), false, `${path} must not be touched`);
  }
}
