import Studio from "../components/Studio";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Studio
      cloudAvailable={Boolean(process.env.GOOGLE_CLOUD_VISION_API_KEY?.trim())}
    />
  );
}
