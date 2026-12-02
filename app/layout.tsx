import type { Metadata } from "next";
import { cookies } from "next/headers";
import { parseLocale, parseTheme, translate } from "../lib/i18n";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = parseLocale((await cookies()).get("locale")?.value);
  return { title: "Scanly", description: translate(locale, "description") };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const store = await cookies();
  return (
    <html
      lang={parseLocale(store.get("locale")?.value)}
      data-theme={parseTheme(store.get("theme")?.value)}
    >
      <body>{children}</body>
    </html>
  );
}
