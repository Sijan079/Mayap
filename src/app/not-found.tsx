import { House } from "lucide-react";
import Link from "next/link";
import { MayapLogo } from "@/features/mayap/ui/logo";
import { btnPrimary, icon, title } from "@/features/mayap/ui/styles";

export default function NotFound() {
  return (
    <main className="mayap flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <MayapLogo size={40} />
      <h1 className={title}>Page not found</h1>
      <Link href="/" className={btnPrimary}><House className={icon} strokeWidth={1.75} aria-hidden="true" />Home</Link>
    </main>
  );
}
