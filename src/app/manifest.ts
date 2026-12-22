import type { MetadataRoute } from "next";

// Makes Mayap installable from the browser ("Add to Home screen"). No service worker: pages and
// API responses are never cached on the device, since the app holds data about minors.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mayap",
    short_name: "Mayap",
    id: "/",
    start_url: "/workspaces",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf7ee",
    theme_color: "#fbf7ee",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
