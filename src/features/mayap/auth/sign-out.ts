"use client";

import { untilBack } from "@/features/mayap/ui/pending";
import { createClient } from "@/lib/supabase/client";

// Signs out on this device and goes back to sign-in, which then offers "Continue as".
export async function signOutToLogin(next?: string) {
  const { auth } = createClient();
  await auth.signOut({ scope: "local" }).catch(() => undefined);
  // Signed out means no sign-in is left on this device, even when the server could not be told.
  const { data, error } = await auth.getSession();
  if (data.session || error) throw new Error("Could not sign out.");
  window.location.assign(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await untilBack();
}
