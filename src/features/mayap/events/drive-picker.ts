// Google's own file picker, in the browser only. The person signs in to Google, picks one file, and we keep
// its name and link. The permission asked for (drive.file) covers picked files only, and the token is never stored or sent to us.
import { pickedFile } from "./event-rules";
import type { EventFile } from "./event-types";

const clientId = process.env.NEXT_PUBLIC_GOOGLE_PICKER_CLIENT_ID?.trim() ?? "";
const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY?.trim() ?? "";

type TokenReply = { access_token?: string; expires_in?: number | string; error?: string };
type Picked = { action: string; docs?: { name?: string; url?: string }[] };
type Builder = {
  addView: (view: object) => Builder;
  setOAuthToken: (token: string) => Builder;
  setDeveloperKey: (key: string) => Builder;
  setAppId: (id: string) => Builder;
  setOrigin: (origin: string) => Builder;
  setCallback: (done: (data: Picked) => void) => Builder;
  build: () => { setVisible: (visible: boolean) => void; dispose: () => void };
};
type GoogleWindow = {
  gapi?: { load: (name: string, options: { callback: () => void; onerror: () => void }) => void };
  google?: {
    accounts?: { oauth2: { initTokenClient: (options: { client_id: string; scope: string; callback: (reply: TokenReply) => void; error_callback: (error: { type?: string }) => void }) => { requestAccessToken: (options: { prompt: string }) => void } } };
    picker?: {
      PickerBuilder: new () => Builder;
      DocsView: new (view: string) => { setMode: (mode: string) => object };
      ViewId: { DOCS: string };
      DocsViewMode: { LIST: string };
    };
  };
};
const google = () => globalThis as unknown as GoogleWindow;

export const pickerReady = () => Boolean(google().google?.accounts && google().google?.picker);

const script = (src: string) =>
  new Promise<void>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => { tag.remove(); reject(new Error("Google did not load.")); };
    document.head.append(tag);
  });

let loading: Promise<void> | null = null;
// Loaded before the tap: a phone blocks Google's sign-in window unless the tap itself opens it.
export function loadPicker(): Promise<void> {
  if (!clientId || !apiKey || pickerReady()) return Promise.resolve();
  loading ??= Promise.all([
    script("https://accounts.google.com/gsi/client"),
    script("https://apis.google.com/js/api.js").then(() => new Promise<void>((resolve, reject) => google().gapi?.load("picker", { callback: resolve, onerror: () => reject(new Error("Google did not load.")) }))),
  ]).then(() => {}).catch((error: unknown) => { loading = null; throw error; });
  return loading;
}

export type DriveToken = { value: string; until: number };

// Call straight from a tap. onDone gets the file, null when the person closed it, or what went wrong.
export function pickDriveFile(kept: DriveToken | null, onToken: (token: DriveToken) => void, onDone: (result: EventFile | null | { problem: string }) => void) {
  const { accounts, picker } = google().google ?? {};
  if (!accounts || !picker) return onDone({ problem: "Google did not load." });
  const show = (token: string) => {
    const popup = new picker.PickerBuilder()
      .addView(new picker.DocsView(picker.ViewId.DOCS).setMode(picker.DocsViewMode.LIST))
      .setOAuthToken(token)
      .setDeveloperKey(apiKey)
      // A client ID starts with its project's number, which is the app ID the picker wants.
      .setAppId(clientId.split("-")[0])
      .setOrigin(globalThis.location.origin)
      .setCallback((data) => {
        if (data.action !== "picked" && data.action !== "cancel" && data.action !== "error") return;
        popup.dispose();
        if (data.action === "error") onDone({ problem: "Google Drive did not open." });
        else if (data.action === "cancel") onDone(null);
        else onDone(pickedFile(data.docs?.[0] ?? {}) ?? { problem: "That file has no Google Drive link." });
      })
      .build();
    popup.setVisible(true);
  };
  if (kept && kept.until > Date.now()) return show(kept.value);
  accounts.oauth2
    .initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (reply) => {
        if (!reply.access_token) return onDone(reply.error === "access_denied" ? null : { problem: "Google did not give access." });
        onToken({ value: reply.access_token, until: Date.now() + (Number(reply.expires_in) || 0) * 1000 - 60_000 });
        show(reply.access_token);
      },
      error_callback: (error) => onDone(error.type === "popup_closed" ? null : { problem: "Your browser blocked the Google window." }),
    })
    .requestAccessToken({ prompt: "" });
}
