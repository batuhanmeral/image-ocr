import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-ext-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Optika | OCR Stüdyosu",
  description:
    "Görsellerdeki yazıları cihazınızda tanıyın, düzenleyin ve indirin.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
