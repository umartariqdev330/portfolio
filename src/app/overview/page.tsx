import type { Metadata } from "next";
import { ChatLauncher } from "@/components/chat/chat-launcher";
import { LocationContent } from "@/features/world/location-content";
import { locations } from "@/features/world/locations";
import { World } from "@/features/world/world";

export const metadata: Metadata = {
  title: "Miniature Campus",
  alternates: { canonical: "/overview" },
};

export default function OverviewPage() {
  return (
    <World assistant={process.env.GEMINI_API_KEY ? <ChatLauncher compact /> : null}>
      {locations.map(({ id }) => (
        <LocationContent key={id} id={id} />
      ))}
    </World>
  );
}
