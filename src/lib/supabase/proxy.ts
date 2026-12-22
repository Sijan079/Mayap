import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { describeSessionLoss } from "./session-loss";

export async function updateSession(request: NextRequest, response: NextResponse) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) return { response, authenticated: false };

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const cookieNames = request.cookies.getAll().map((cookie) => cookie.name);
  const { data, error } = await supabase.auth.getClaims();
  const authenticated = Boolean(data?.claims?.sub);

  const loss = describeSessionLoss({ cookieNames, authenticated, error, pathname: request.nextUrl.pathname });
  if (loss) console.warn(JSON.stringify(loss));

  return { response, authenticated };
}
