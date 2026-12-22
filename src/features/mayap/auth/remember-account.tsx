"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { LAST_ACCOUNT_KEY, type LastAccount } from "./last-account";

// Saves the signed-in account on this device so the next sign-in can offer "Continue as".
export default function RememberAccount() {
  useEffect(() => {
    void createClient().auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user?.email) return;
      const meta = user.user_metadata ?? {};
      const account: LastAccount = {
        email: user.email,
        name: typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null,
        avatarUrl: typeof meta.avatar_url === "string" && meta.avatar_url.startsWith("https://") ? meta.avatar_url : null,
        provider: user.app_metadata?.provider === "google" ? "google" : "email",
      };
      window.localStorage.setItem(LAST_ACCOUNT_KEY, JSON.stringify(account));
    });
  }, []);
  return null;
}
