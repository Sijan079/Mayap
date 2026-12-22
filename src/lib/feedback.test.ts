import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function runFeedbackTests() {
  // The Report issue button lived in the old workspace shell, which the Mayap UI check (2026-12-22) replaced.
  // The route and the client error reporting are still checked here.
  const apiClient = readFileSync(join(process.cwd(), "src", "lib", "api-client.ts"), "utf8");
  const papInbox = readFileSync(join(process.cwd(), "src", "features", "pap", "hooks", "use-pap-inbox.ts"), "utf8");
  const routePath = join(process.cwd(), "src", "app", "api", "feedback", "route.ts");
  const schema = readFileSync(join(process.cwd(), "prisma", "schema.prisma"), "utf8");

  assert.ok(existsSync(routePath));

  const route = readFileSync(routePath, "utf8");
  assert.match(route, /requireAuthenticatedUser/);
  assert.match(route, /const user = await requireAuthenticatedUser\(\)/);
  assert.match(route, /FeedbackSubmissionSchema/);
  assert.match(route, /process\.env\.GITHUB_TOKEN/);
  assert.match(route, /https:\/\/api\.github\.com\/repos\/Sijan079\/WorshipFlow\/issues/);
  assert.match(route, /labels: \[parsed\.data\.kind\.toLowerCase\(\)\]/);
  assert.match(route, /user\.displayName \|\| user\.email/);
  assert.match(route, /event: "feedback\.configuration\.failure"/);
  assert.match(route, /event: "feedback\.upstream\.failure"/);
  assert.match(route, /reportRouteFailure/);
  assert.doesNotMatch(route, /console\.(?:error|warn)/);
  assert.match(route, /prisma\.\$transaction/);
  assert.match(route, /FeedbackRateLimit/);
  assert.match(route, /rateLimitResponse/);
  assert.match(schema, /model FeedbackRateLimit/);
  assert.match(schema, /@@unique\(\[userId, scope, windowStart\]\)/);
  assert.doesNotMatch(route, /prisma\.feedbackSubmission\.create/);
  assert.match(apiClient, /export function reportClientError/);
  assert.match(apiClient, /new CustomEvent\("worshipflow:error"/);
  assert.match(apiClient, /reportClientError\(error, path\);/);
  assert.match(apiClient, /requestId/);
  assert.match(apiClient, /new ApiError\(message, response\.status/);
  assert.match(apiClient, /x-vercel-id/);
  assert.doesNotMatch(papInbox, /method: "DELETE",[\s\S]{0,80}\.catch\(\(\) => undefined\)/);
}
