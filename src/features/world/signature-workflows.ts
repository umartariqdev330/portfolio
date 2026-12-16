import type { Diagram } from "@/types";

export function workflow(nodes: readonly (readonly [label: string, detail: string])[]): Diagram {
  return {
    stages: nodes.map(([label, detail], index) => [{ id: `step-${index}`, label, detail }]),
  };
}

export const workshopBlueprints = [
  {
    id: "web",
    label: "Web application",
    stages: [
      ["Frontend", "React or Next.js renders the interface and sends user actions to the API."],
      ["API", "A REST endpoint defines how the interface exchanges data with the server."],
      ["Backend", "FastAPI or Django REST Framework can validate inputs and coordinate the application logic."],
      ["Database", "PostgreSQL or MongoDB stores application records for later queries."],
    ],
  },
  {
    id: "retrieval",
    label: "Retrieval and generation",
    stages: [
      ["User query", "The question determines what information the application needs to retrieve."],
      ["Retrieval", "An embedding can search a FAISS index for relevant passages. A reranker can reorder candidates."],
      ["Language model", "The selected passages give the model context for its response."],
      ["Response", "The interface returns the generated answer with the supporting sources when available."],
    ],
  },
  {
    id: "voice",
    label: "Voice application",
    stages: [
      ["Audio input", "A microphone or telephony API carries audio into the application."],
      ["Speech recognition", "A speech-to-text component such as Whisper transcribes the input."],
      ["Agent workflow", "An orchestrator such as LangGraph can coordinate the next step and available tools."],
      ["Speech synthesis", "A voice service such as ElevenLabs can turn response text into audio."],
    ],
  },
] as const;
