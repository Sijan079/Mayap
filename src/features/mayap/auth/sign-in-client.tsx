"use client";

import { ArrowLeftRight, ChevronLeft, ChevronRight, Clock3, Loader2, Mail, RotateCw, Send } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAuthRedirectUrl, safeNextPath } from "@/lib/auth-redirect";
import { MayapLogo } from "@/features/mayap/ui/logo";
import { BusyIcon, Problem } from "@/features/mayap/ui/parts";
import { avatar, btnGhost, btnPrimary, btnSecondary, card, field, icon, initials, label, title } from "@/features/mayap/ui/styles";
import { untilBack } from "@/features/mayap/ui/pending";
import { firstName, LAST_ACCOUNT_KEY, parseLastAccount, type LastAccount } from "./last-account";
import { readSignInFailure, type SignInFailure } from "./sign-in-failure";

type View = "continue" | "other" | "sent" | "failure";

const RESEND_SECONDS = 60;
const FAILURE_TEXT: Record<SignInFailure, { heading: string; line: string }> = {
  link_expired: { heading: "This link no longer works", line: "It was already used, or it expired." },
  other_browser: { heading: "Wrong browser for this link", line: "A sign-in link only works in the browser that asked for it." },
  failed: { heading: "You are not signed in", line: "The sign-in did not finish. Try again." },
};

export default function SignInClient({ next, error }: { next?: string; error?: string }) {
  const nextPath = safeNextPath(next);
  const [account, setAccount] = useState<LastAccount | null>(null);
  const failure = readSignInFailure(error);
  const [view, setView] = useState<View>(failure ? "failure" : "other");
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  // Which way of signing in was pressed: only that button spins, and none can be pressed again.
  const [working, setWorking] = useState<"" | "google" | "email">("");
  const busy = working !== "";
  const [message, setMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  // The remembered account lives in this browser only, so it is read after the page loads.
  useEffect(() => {
    const remembered = parseLastAccount(window.localStorage.getItem(LAST_ACCOUNT_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only storage once on load
    setAccount(remembered);
    if (remembered && !error) setView("continue");
  }, [error]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function sendLink(address: string) {
    if (busy) return;
    setWorking("email");
    setMessage("");
    try {
      const { error: sendError } = await createClient().auth.signInWithOtp({
        email: address.trim().toLowerCase(),
        options: { emailRedirectTo: getAuthRedirectUrl(window.location.origin, nextPath) },
      });
      if (sendError) throw sendError;
      setSentTo(address.trim().toLowerCase());
      setSecondsLeft(RESEND_SECONDS);
      setView("sent");
    } catch (sendError) {
      setMessage(sendError instanceof Error ? sendError.message : "The link could not be sent. Try again.");
    } finally {
      setWorking("");
    }
  }

  async function google(loginHint?: string) {
    if (busy) return;
    setWorking("google");
    setMessage("");
    const { error: oauthError } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getAuthRedirectUrl(window.location.origin, nextPath),
        queryParams: loginHint ? { login_hint: loginHint } : { prompt: "select_account" },
      },
    });
    if (oauthError) setMessage(oauthError.message);
    else await untilBack();
    setWorking("");
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendLink(email);
  }

  function continueAs(remembered: LastAccount) {
    if (remembered.provider === "google") void google(remembered.email);
    else void sendLink(remembered.email);
  }

  return (
    <main className="mayap flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-10 sm:px-10">
      <Link href="/" aria-label="Mayap home" className="no-underline">
        <MayapLogo size={40} />
      </Link>

      <div className={`${card} flex w-full max-w-[440px] flex-col gap-6 p-6 text-center sm:p-8`}>
        {view === "continue" && account ? (
          <>
            <h1 className={`${title} !whitespace-normal`}>Sign in</h1>
            <button
              type="button"
              disabled={busy}
              onClick={() => continueAs(account)}
              className="flex min-h-[72px] w-full items-center gap-4 rounded-[10px] border border-my-field-border bg-my-card px-4 py-3 text-left text-my-ink hover:bg-my-sand disabled:opacity-60"
            >
              {account.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- Google profile pictures, allowed by the CSP
                <img src={account.avatarUrl} alt="" width={44} height={44} referrerPolicy="no-referrer" className="h-11 w-11 shrink-0 rounded-full" />
              ) : (
                <span className={`${avatar} h-11 w-11`}>{initials(account.name ?? account.email)}</span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">Continue as {firstName(account)}</span>
                <span className="truncate text-sm text-my-ink-muted">{account.email}</span>
              </span>
              <BusyIcon busy={busy} Icon={ChevronRight} className="h-5 w-5 text-my-ink-mid" />
            </button>
            <button type="button" disabled={busy} className={btnGhost} onClick={() => { setView("other"); setMessage(""); }}>
              <ArrowLeftRight className={icon} strokeWidth={1.75} aria-hidden="true" />
              Use another account
            </button>
          </>
        ) : null}

        {view === "other" ? (
          <>
            <h1 className={`${title} !whitespace-normal`}>Sign in</h1>
            <button type="button" disabled={busy} onClick={() => void google()} className={`${btnSecondary} w-full gap-3`}>
              {working === "google" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : (
                // eslint-disable-next-line @next/next/no-img-element -- static brand file
                <img src="/brand/google-g.svg" alt="" width={20} height={20} />
              )}
              Continue with Google
            </button>
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-my-line" />
              <span className="text-sm text-my-ink-muted">or</span>
              <span className="h-px flex-1 bg-my-line" />
            </div>
            <form onSubmit={submitEmail} className="flex flex-col gap-4 text-left">
              <label className={label}>
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className={field}
                />
              </label>
              <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
                <BusyIcon busy={working === "email"} Icon={Mail} />
                Email me a sign-in link
              </button>
            </form>
            {account ? (
              <button type="button" disabled={busy} className={btnGhost} onClick={() => { setView("continue"); setMessage(""); }}><ChevronLeft className={icon} strokeWidth={1.75} aria-hidden="true" />Back</button>
            ) : null}
          </>
        ) : null}

        {view === "sent" ? (
          <>
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-my-brand-tint text-my-brand">
              <Mail className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className={`${title} !whitespace-normal`}>Check your email</h1>
              <p className="m-0 text-my-ink-mid">We sent a sign-in link to <strong className="text-my-ink">{sentTo}</strong>.</p>
            </div>
            <div className="flex flex-col gap-2">
              <button type="button" disabled={busy || secondsLeft > 0} onClick={() => void sendLink(sentTo)} className={`${btnSecondary} w-full`}>
                <BusyIcon busy={busy} Icon={RotateCw} />
                {secondsLeft > 0 ? `Resend link in 0:${String(secondsLeft).padStart(2, "0")}` : "Resend link"}
              </button>
              <button type="button" disabled={busy} className={btnGhost} onClick={() => { setView("other"); setMessage(""); }}><ArrowLeftRight className={icon} strokeWidth={1.75} aria-hidden="true" />Use another email</button>
            </div>
          </>
        ) : null}

        {view === "failure" && failure ? (
          <>
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-my-warning-wash text-my-warning">
              <Clock3 className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className={`${title} !whitespace-normal`}>{FAILURE_TEXT[failure].heading}</h1>
              <p className="m-0 text-my-ink-mid">{FAILURE_TEXT[failure].line}</p>
            </div>
            <div className="flex flex-col gap-2">
              {account ? (
                <button type="button" disabled={busy} onClick={() => continueAs(account)} className={`${btnPrimary} w-full`}><BusyIcon busy={busy} Icon={account.provider === "google" ? ChevronRight : Send} />{account.provider === "google" ? "Continue with Google" : "Send a new link"}</button>
              ) : null}
              <button type="button" disabled={busy} className={account ? btnGhost : `${btnPrimary} w-full`} onClick={() => { setView("other"); setMessage(""); }}>
                <ArrowLeftRight className={icon} strokeWidth={1.75} aria-hidden="true" />
                Sign in another way
              </button>
            </div>
          </>
        ) : null}

        <Problem text={message} />
      </div>
    </main>
  );
}
