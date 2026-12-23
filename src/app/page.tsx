import { ChatLauncher } from "@/components/chat/chat-launcher";
import { City } from "@/features/city/city";
import { getExplorationContent } from "@/features/world/exploration-content";
import { hasResume } from "@/lib/resume";

export default async function HomePage() {
  const { panels, repositories } = await getExplorationContent();
  return (
    <City
      panels={panels}
      repos={repositories.slice(0, 6)}
      resume={hasResume()}
      assistant={process.env.GEMINI_API_KEY ? <ChatLauncher compact /> : null}
    />
  );
}
