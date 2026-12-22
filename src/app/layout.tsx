import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Gabarito, Geist_Mono, Inter, Geist } from "next/font/google";
import Providers from "@/components/Providers";
import "./globals.css";
import { cn } from "@/lib/utils";
import { MAYAP_GROUND_DARK, MAYAP_GROUND_LIGHT } from "@/features/mayap/ui/theme-colors";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Mayap trial type: Gabarito for the name and headings, Atkinson Hyperlegible Next for everything else.
const gabarito = Gabarito({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-gabarito" });
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "Mayap",
  description: "Church groups and their people, in one place.",
  applicationName: "Mayap",
  appleWebApp: { capable: true, title: "Mayap", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: MAYAP_GROUND_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: MAYAP_GROUND_DARK },
  ],
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", inter.variable, geistMono.variable, "font-sans", geist.variable, gabarito.variable, atkinson.variable)}
    >
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
