"use client";

import { createClient } from "@/lib/supabase/client";

// Signs out on this device and goes back to sign-in, which then offers "Continue as".
export async function signOutToLogin(next?: string) {
  await createClient().auth.signOut({ scope: "local" }).catch(() => undefined);
  window.location.assign(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
}
