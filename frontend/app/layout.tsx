import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Barlow_Semi_Condensed } from "next/font/google";
import { Suspense } from "react";
import { ScreensNav } from "@/components/ScreensNav";
import "./globals.css";

// Two faces: Barlow Semi Condensed for headings and the room name (the narrow face of signs and
// caption bars), Atkinson Hyperlegible for everything people read, above all the subtitles (it
// was drawn for legibility at a distance and for low vision).
// latin-ext is required for Turkish letters (ğ, ş, ı, İ).
const barlow = Barlow_Semi_Condensed({
  variable: "--font-barlow",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Meeting Translate",
  description:
    "Speak in your language, read the meeting in yours. Live translated subtitles.",
};

export const viewport: Viewport = {
  themeColor: "#161718",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${barlow.variable} ${atkinson.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Suspense fallback={null}>
          <ScreensNav />
        </Suspense>
      </body>
    </html>
  );
}
