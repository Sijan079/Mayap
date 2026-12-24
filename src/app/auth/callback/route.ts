import { NextResponse } from "next/server";
import { describeSignInFailure } from "@/features/mayap/auth/sign-in-failure";
import { safeNextPath } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/server";

type FailedSignIn = Parameters<typeof describeSignInFailure>[0];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = safeNextPath(url.searchParams.get("next"));

  // The reason goes to the log; the sign-in page only learns which message to show.
  const refuse = (error: FailedSignIn["error"]) => {
    const { failure, log } = describeSignInFailure({ params: url.searchParams, error });
    console.warn(JSON.stringify(log));
    return NextResponse.redirect(new URL(`/login?error=${failure}`, url.origin));
  };

  if (!code) return refuse(null);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) return refuse(error);

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
