import type { NextConfig } from "next";

// Next writes these two into the app when it builds, so sign-in works in the browser. Never add a secret here.
// The NEXT_PUBLIC_ names are the older ones, kept until every deployment has the new names.
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const supabaseConnectOrigin = (() => {
  const value = supabaseUrl?.trim();
  if (!value) return "";

  try {
    const url = new URL(value);
    const isLocalHttp = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    return url.protocol === "https:" || isLocalHttp ? url.origin : "";
  } catch {
    return "";
  }
})();

// Google may run on our pages only when its file picker is set up (Events, Details).
const googlePicker = Boolean(process.env.GOOGLE_PICKER_CLIENT_ID?.trim() && process.env.GOOGLE_PICKER_API_KEY?.trim());
const whenPicker = (sources: string) => (googlePicker ? ` ${sources}` : "");

const cspHeader = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval'${whenPicker("https://apis.google.com https://accounts.google.com/gsi/client")}`,
  `style-src 'self' 'unsafe-inline'${whenPicker("https://accounts.google.com/gsi/style")}`,
  `frame-src 'self'${whenPicker("https://docs.google.com https://accounts.google.com/gsi/")}`,
  "img-src 'self' data: blob: https://*.googleusercontent.com https://*.gstatic.com",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  `connect-src 'self' ws: wss: wss://api.deepgram.com${supabaseConnectOrigin ? ` ${supabaseConnectOrigin}` : ""}${whenPicker("https://accounts.google.com/gsi/")}`,
  "worker-src 'self' blob:",
].join("; ");

const nextConfig: NextConfig = {
  env: {
    ...(supabaseUrl ? { SUPABASE_URL: supabaseUrl } : {}),
    ...(supabasePublishableKey ? { SUPABASE_PUBLISHABLE_KEY: supabasePublishableKey } : {}),
  },
  allowedDevOrigins: ["192.168.1.119"],
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/*": [
      "node_modules/@napi-rs/canvas*/**/*",
      "node_modules/pdf-parse/dist/pdf-parse/cjs/pdf.worker.mjs",
    ],
  },
  experimental: {
    proxyClientMaxBodySize: "110mb",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
        ],
      },
      {
        // The microphone is allowed on every workspace page, because the policy comes from the page that first
        // loaded: a booth that opened Services first must still be able to start captions.
        source: "/w/:workspaceSlug/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
          },
        ],
      },
      {
        // Everything behind /api is signed-in, private data (people, birthdates, services). Say so on every
        // response, so no browser, proxy or CDN ever stores it and nothing depends on a framework default.
        // The one exception is the public captions feed, which sets its own short caching and carries caption
        // text only; the test in src/lib/api-cache-headers.test.ts fails if any other route does the same.
        source: "/api/:path((?!captions/live/).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
