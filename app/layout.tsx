import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Görselden metin",
  description:
    "Görsellerdeki yazıları cihazınızda tanıyın, düzenleyin ve indirin.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
