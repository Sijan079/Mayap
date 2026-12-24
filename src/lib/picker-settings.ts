export type PickerSettings = { clientId: string; apiKey: string };

// Google's file picker runs in the browser, so the page of someone who may open the event receives these two values.
// Null when it is not set up.
export function pickerSettings(env: Record<string, string | undefined>): PickerSettings | null {
  const clientId = env.GOOGLE_PICKER_CLIENT_ID?.trim();
  const apiKey = env.GOOGLE_PICKER_API_KEY?.trim();
  return clientId && apiKey ? { clientId, apiKey } : null;
}
