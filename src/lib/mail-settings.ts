// The account the app sends email from, or null when it is not set up.
export function mailSettings(env: Record<string, string | undefined>) {
  const user = env.MAIL_USER?.trim();
  const pass = env.MAIL_APP_PASSWORD?.replace(/\s/g, "");
  return user && pass ? { user, pass } : null;
}
