import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaptionViewer from "@/features/sermon-captions/caption-viewer";
import { CAPTIONS_ENABLED } from "@/lib/module-gates";

export const metadata: Metadata = { title: "Live English captions", robots: { index: false, follow: false } };

export default async function CaptionViewerPage({ params }: { params: Promise<{ token: string }> }) {
  // Captions is hidden (see module-gates.ts). This page skips the proxy, so it refuses itself.
  if (!CAPTIONS_ENABLED) notFound();
  const { token } = await params;
  return <CaptionViewer token={token} />;
}
