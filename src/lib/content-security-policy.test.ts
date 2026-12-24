import assert from "node:assert/strict";
import { pickerSettings } from "./picker-settings.ts";

export async function runContentSecurityPolicyTests() {
  // Google may run on our pages only once its file picker is set up.
  delete process.env.GOOGLE_PICKER_CLIENT_ID;
  delete process.env.GOOGLE_PICKER_API_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.SUPABASE_URL = "https://project.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  const { default: nextConfig } = await import("../../next.config.ts");
  const headers = await nextConfig.headers?.();
  const csp = headers?.[0]?.headers?.find((header) => header.key === "Content-Security-Policy")?.value;

  assert.match(csp ?? "", /connect-src[^;]*https:\/\/project\.supabase\.co/);
  // Only these two settings are handed to the browser by name.
  assert.deepEqual(nextConfig.env, { SUPABASE_URL: "https://project.supabase.co", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" });

  // The older NEXT_PUBLIC_ names still work while a deployment is being renamed.
  process.env.SUPABASE_URL = "";
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://older.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_older";
  const olderNames = "../../next.config.ts?older";
  const { default: olderConfig } = (await import(olderNames)) as { default: typeof nextConfig };
  assert.deepEqual(olderConfig.env, { SUPABASE_URL: "https://older.supabase.co", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_older" });
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  assert.match(csp ?? "", /img-src[^;]*https:\/\/\*\.googleusercontent\.com/);
  assert.doesNotMatch(csp ?? "", /apis\.google\.com|accounts\.google\.com|docs\.google\.com/);

  process.env.GOOGLE_PICKER_CLIENT_ID = "123-abc.apps.googleusercontent.com";
  process.env.GOOGLE_PICKER_API_KEY = "test";
  const again = "../../next.config.ts?picker";
  const { default: pickerConfig } = (await import(again)) as { default: typeof nextConfig };
  delete process.env.GOOGLE_PICKER_CLIENT_ID;
  delete process.env.GOOGLE_PICKER_API_KEY;
  const withPicker = (await pickerConfig.headers?.())?.[0]?.headers?.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
  assert.match(withPicker, /script-src[^;]*https:\/\/apis\.google\.com[^;]*https:\/\/accounts\.google\.com\/gsi\/client/);
  assert.match(withPicker, /frame-src 'self' https:\/\/docs\.google\.com https:\/\/accounts\.google\.com\/gsi\//);
  // The page gets both values or none, and nothing else from the server's settings.
  assert.deepEqual(pickerSettings({ GOOGLE_PICKER_CLIENT_ID: " 123-abc ", GOOGLE_PICKER_API_KEY: "key", MAIL_APP_PASSWORD: "x" }), { clientId: "123-abc", apiKey: "key" });
  assert.equal(pickerSettings({ GOOGLE_PICKER_CLIENT_ID: "123-abc" }), null);
  assert.match(withPicker, /frame-ancestors 'none'/);
}
