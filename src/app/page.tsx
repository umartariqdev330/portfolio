import { ChatLauncher } from "@/components/chat/chat-launcher";
import { getExplorationContent } from "@/features/world/exploration-content";
import { Exploration } from "@/features/world/exploration";
import { buildKnowledge } from "@/features/world/exploration-knowledge";
import { hasResume } from "@/lib/resume";

export default async function HomePage() {
  const { stations, panels, repositories, projectConnections } = await getExplorationContent();
  return (
    <Exploration
      stations={stations}
      panels={panels}
      knowledge={buildKnowledge(repositories, projectConnections)}
      resume={hasResume()}
      assistant={process.env.GEMINI_API_KEY ? <ChatLauncher compact /> : null}
    />
  );
}
