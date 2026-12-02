import { cookies } from "next/headers";
import Studio from "../components/Studio";
import { parseLocale, parseTheme } from "../lib/i18n";

export const dynamic = "force-dynamic";

export default async function Page() {
  const store = await cookies();
  return (
    <Studio
      cloudAvailable={Boolean(process.env.GOOGLE_CLOUD_VISION_API_KEY?.trim())}
      initialLocale={parseLocale(store.get("locale")?.value)}
      initialTheme={parseTheme(store.get("theme")?.value)}
    />
  );
}
