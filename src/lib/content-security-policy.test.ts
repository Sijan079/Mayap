import assert from "node:assert/strict";

export async function runContentSecurityPolicyTests() {
  // Google may run on our pages only once its file picker is set up.
  delete process.env.NEXT_PUBLIC_GOOGLE_PICKER_CLIENT_ID;
  delete process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
  const { default: nextConfig } = await import("../../next.config.ts");
  const headers = await nextConfig.headers?.();
  const csp = headers?.[0]?.headers?.find((header) => header.key === "Content-Security-Policy")?.value;

  assert.match(csp ?? "", /connect-src[^;]*https:\/\/project\.supabase\.co/);
  assert.match(csp ?? "", /img-src[^;]*https:\/\/\*\.googleusercontent\.com/);
  assert.doesNotMatch(csp ?? "", /apis\.google\.com|accounts\.google\.com|docs\.google\.com/);

  process.env.NEXT_PUBLIC_GOOGLE_PICKER_CLIENT_ID = "123-abc.apps.googleusercontent.com";
  process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY = "test";
  const again = "../../next.config.ts?picker";
  const { default: pickerConfig } = (await import(again)) as { default: typeof nextConfig };
  delete process.env.NEXT_PUBLIC_GOOGLE_PICKER_CLIENT_ID;
  delete process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
  const withPicker = (await pickerConfig.headers?.())?.[0]?.headers?.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
  assert.match(withPicker, /script-src[^;]*https:\/\/apis\.google\.com[^;]*https:\/\/accounts\.google\.com\/gsi\/client/);
  assert.match(withPicker, /frame-src 'self' https:\/\/docs\.google\.com https:\/\/accounts\.google\.com\/gsi\//);
  assert.match(withPicker, /frame-ancestors 'none'/);
}
