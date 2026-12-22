// The last account used on this device, for "Continue as". Stored only in this browser.
// Holds what the sign-in screen shows (email, name, picture) and how they signed in. No tokens.

export const LAST_ACCOUNT_KEY = "mayap:last-account";

export type LastAccount = {
  email: string;
  name: string | null;
  avatarUrl: string | null;
  provider: "google" | "email";
};

export function parseLastAccount(raw: string | null): LastAccount | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<LastAccount>;
    if (typeof value.email !== "string" || !value.email.includes("@")) return null;
    const avatarUrl = typeof value.avatarUrl === "string" && value.avatarUrl.startsWith("https://") ? value.avatarUrl : null;
    return {
      email: value.email,
      name: typeof value.name === "string" && value.name.trim() ? value.name.trim() : null,
      avatarUrl,
      provider: value.provider === "google" ? "google" : "email",
    };
  } catch {
    return null;
  }
}

export function firstName(account: LastAccount) {
  return account.name?.split(/\s+/)[0] || account.email.split("@")[0];
}

// Google wins when it is linked at all: a person who first used an email link and later added Google
// should get the one-tap button, not another email.
export function providerFor(user: { identities?: { provider: string }[] | null; app_metadata?: { provider?: string } | null }): LastAccount["provider"] {
  if (user.identities?.some((identity) => identity.provider === "google")) return "google";
  return user.app_metadata?.provider === "google" ? "google" : "email";
}
