import type { Project, ProjectDomain } from "@/types";

export const projectDomains: ProjectDomain[] = [
  "Generative AI",
  "Agentic AI",
  "RAG",
  "NLP",
  "Machine Learning",
  "Automation",
];

/*
 * Case-study content. Add real screenshots (`screenshots`) and real
 * repository / demo URLs (`links`) here when available — sections with no
 * data are hidden automatically.
 */
export const projects: Project[] = [
  {
    slug: "smart-email-management",
    number: "01",
    title: "AI-Powered Smart Email Management System",
    category: "Generative AI · Automation",
    summary:
      "An intelligent email management system that analyzes incoming emails, understands intent and context, generates appropriate responses, and automates repetitive email workflows.",
    tags: ["Generative AI", "NLP", "Automation", "Backend"],
    domains: ["Generative AI", "NLP", "Automation"],
    visual: "email",
    featured: true,
    problem:
      "Inboxes mix routine requests with messages that need real attention. Reading, classifying, and replying to repetitive emails by hand consumes time and delays the responses that matter.",
    solution:
      "A complete email platform — inbox, send, reply, forward, archive, and trash — with AI built into the workflow: summaries of long messages, smart reply suggestions, priority detection, and search assistance, backed by SMTP/IMAP connectivity and admin controls.",
    architecture: {
      stages: [
        [
          {
            id: "in",
            label: "Incoming Email",
            detail: "New messages enter the pipeline for analysis.",
          },
        ],
        [
          {
            id: "proc",
            label: "Email Processing",
            detail: "Parses the message and cleans its content for downstream analysis.",
          },
        ],
        [
          {
            id: "ctx",
            label: "Intent / Context",
            detail: "Identifies what the sender wants and the context around the request.",
          },
        ],
        [
          {
            id: "llm",
            label: "LLM",
            detail: "Summarizes the email, detects its priority, and drafts a context-aware reply.",
          },
        ],
        [
          {
            id: "act",
            label: "Response / Action",
            detail: "A summary, smart reply suggestions, a priority label, or a follow-up action.",
          },
        ],
        [
          {
            id: "auto",
            label: "Automation",
            detail: "Executes the repetitive part of the workflow automatically.",
          },
        ],
      ],
    },
    implementation: [
      {
        title: "Full email platform",
        body: "Inbox, send, reply, forward, archive, and trash modules delivered through a responsive dashboard.",
      },
      {
        title: "SMTP / IMAP connectivity",
        body: "Direct mail-server integration for sending messages and syncing mailboxes.",
      },
      {
        title: "AI features",
        body: "Email summarization, smart replies, priority detection, and search assistance built into the everyday workflow.",
      },
      {
        title: "Administration",
        body: "Admin controls and user management for running the platform across multiple users.",
      },
    ],
    features: [
      "Inbox, send, reply, forward, archive and trash modules",
      "AI email summarization",
      "Smart reply suggestions",
      "Priority detection",
      "AI search assistance",
      "SMTP / IMAP mail connectivity",
      "Admin controls and user management",
      "Responsive dashboard",
    ],
    technologies: [
      "LLMs",
      "NLP",
      "Summarization",
      "Priority Detection",
      "SMTP",
      "IMAP",
      "Backend APIs",
    ],
    contribution: [
      "Developed the complete email platform: inbox, send, reply, forward, archive and trash modules.",
      "Integrated the AI features — summarization, smart replies, priority detection and search assistance.",
      "Built the SMTP/IMAP connectivity, admin controls, user management and responsive dashboard.",
    ],
    considerations: [
      "Keeping generated replies grounded in the actual content of each email.",
      "Separating messages that can be automated from ones that need human judgement.",
      "Designing the pipeline so each stage can be tested and improved independently.",
    ],
  },
  {
    slug: "ai-voice-agent",
    number: "02",
    title: "AI Voice Agent Automation",
    category: "Voice AI · Agents",
    summary:
      "An AI-powered voice automation system capable of handling conversational interactions and executing automated workflows through voice.",
    tags: ["Voice AI", "LLMs", "Agents", "Automation"],
    domains: ["Generative AI", "Agentic AI", "Automation"],
    visual: "voice",
    featured: true,
    problem:
      "Many workflows still depend on someone answering a call, understanding the request, and then carrying out the task in another system. That work is repetitive and hard to scale.",
    solution:
      "A voice agent built with Retell AI, n8n, and Django that automates inbound and outbound calls: it holds real-time conversations, calls tools to run the relevant workflow, routes calls, and logs call data — closing the loop from conversation to action.",
    architecture: {
      stages: [
        [{ id: "voice", label: "Voice Input", detail: "The user speaks naturally to the agent." }],
        [
          {
            id: "stt",
            label: "Speech-to-Text",
            detail: "Transcribes the audio into text the agent can reason over.",
          },
        ],
        [
          {
            id: "agent",
            label: "AI Agent",
            detail: "Tracks the conversation and decides what needs to happen next.",
          },
        ],
        [
          {
            id: "llm",
            label: "LLM",
            detail: "Interprets the request and plans the response or tool call.",
          },
        ],
        [
          {
            id: "tools",
            label: "Tool Calling",
            detail: "Invokes structured functions to act on the request.",
          },
        ],
        [
          {
            id: "flow",
            label: "External Workflow",
            detail: "n8n workflows and the Django backend handle routing and data logging.",
          },
        ],
        [
          {
            id: "tts",
            label: "Text-to-Speech",
            detail: "Converts the agent's reply back into natural speech.",
          },
        ],
        [
          {
            id: "out",
            label: "Voice Response",
            detail: "The user hears the result of their request.",
          },
        ],
      ],
    },
    implementation: [
      {
        title: "Speech pipeline",
        body: "Speech-to-text and text-to-speech stages turn a voice conversation into text for the agent and back into audio for the user.",
      },
      {
        title: "Agent loop",
        body: "An AI agent maintains conversational state and uses an LLM to understand intent and choose the next step.",
      },
      {
        title: "Tool calling",
        body: "Function calling connects the agent to external workflows so a spoken request can trigger a real action.",
      },
      {
        title: "Inbound and outbound calls",
        body: "Retell AI provides the real-time voice layer for both answering incoming calls and placing outgoing ones.",
      },
      {
        title: "Workflows, routing and logging",
        body: "n8n orchestrates backend workflows while a Django service handles call routing and data logging.",
      },
    ],
    features: [
      "Automated inbound calls",
      "Automated outbound calls",
      "Real-time conversational responses",
      "Tool calling into backend workflows",
      "Call routing",
      "Call data logging",
    ],
    technologies: [
      "Retell AI",
      "n8n",
      "Django",
      "LLMs",
      "AI Agents",
      "Function Calling",
      "Speech-to-Text",
      "Text-to-Speech",
    ],
    contribution: [
      "Built the AI voice agent using n8n, Retell AI and Django.",
      "Automated inbound and outbound calls with real-time conversational responses.",
      "Integrated backend workflows, call routing and data-logging systems.",
    ],
    considerations: [
      "Keeping end-to-end latency low enough for a natural conversation.",
      "Handling transcription errors and ambiguous requests gracefully.",
      "Making tool calls reliable so a spoken request maps to the correct action.",
    ],
  },
  {
    slug: "psychiatrist-ai-assistant",
    number: "03",
    title: "Psychiatrist AI Assistant",
    category: "RAG · Conversational AI",
    summary:
      "A conversational AI system combining retrieval-augmented generation with speech-to-speech interaction to provide context-aware conversations.",
    tags: ["RAG", "LLM", "Speech-to-Speech", "Conversational AI"],
    domains: ["Generative AI", "RAG", "NLP"],
    visual: "rag",
    featured: true,
    note: "An AI engineering project. It is not a medical device and does not provide diagnosis or treatment.",
    problem:
      "General-purpose chatbots answer from the model's parameters alone, which makes responses in a specialised domain less grounded and harder to trust.",
    solution:
      "A RAG chatbot for supportive mental-health conversations, designed to feel like talking to a close friend. It retrieves relevant knowledge before each reply, uses Google Gemini for language understanding and generation, and ElevenLabs for natural voice in real-time speech-to-speech interaction.",
    architecture: {
      stages: [
        [{ id: "voice", label: "User Voice", detail: "The user speaks to the assistant." }],
        [{ id: "stt", label: "Speech-to-Text", detail: "Transcribes speech into a text query." }],
        [
          {
            id: "ret",
            label: "Knowledge Retrieval",
            detail: "Searches the knowledge base for passages relevant to the query.",
          },
        ],
        [
          {
            id: "rag",
            label: "RAG",
            detail: "Combines the retrieved context with the conversation into a grounded prompt.",
          },
        ],
        [
          {
            id: "llm",
            label: "LLM",
            detail: "Google Gemini generates a warm, context-aware reply from the grounded prompt.",
          },
        ],
        [{ id: "resp", label: "Response", detail: "The generated text reply." }],
        [
          {
            id: "tts",
            label: "Text-to-Speech",
            detail: "ElevenLabs converts the reply into natural-sounding speech.",
          },
        ],
        [
          {
            id: "user",
            label: "User",
            detail: "The user hears the response and the conversation continues.",
          },
        ],
      ],
    },
    implementation: [
      {
        title: "Retrieval-augmented generation",
        body: "Relevant knowledge is retrieved for each turn and supplied to the LLM as context, grounding its responses.",
      },
      {
        title: "Speech-to-speech interaction",
        body: "Speech-to-text and text-to-speech stages let the user hold the conversation entirely by voice.",
      },
      {
        title: "Conversation design",
        body: "The interaction style was engineered to feel like talking to a close friend — prioritizing warmth and natural turn-taking — while keeping context across turns.",
      },
    ],
    features: [
      "Retrieval-augmented, context-grounded replies",
      "Real-time speech-to-speech conversation",
      "Warm, friend-like conversation style with natural turn-taking",
      "Conversation context kept across turns",
    ],
    technologies: ["RAG", "Google Gemini", "ElevenLabs", "Knowledge Retrieval", "Speech-to-Speech"],
    contribution: [
      "Designed the retrieval-augmented generation chatbot for supportive mental-health conversations.",
      "Engineered the interaction style to feel like talking to a close friend, prioritizing warmth and natural turn-taking.",
      "Integrated real-time speech-to-speech interaction using Google Gemini for NLP and ElevenLabs for voice synthesis.",
    ],
    considerations: [
      "Retrieving passages that are genuinely relevant to each turn of the conversation.",
      "Balancing retrieved context against conversational history within the prompt.",
      "Communicating clearly that the assistant is not a substitute for a professional.",
    ],
  },
  {
    slug: "depression-detection",
    number: "04",
    title: "Depression Detection from Text",
    category: "NLP · Final Year Project",
    award: "2nd Position — Final Year Project Competition, Bahria University",
    meta: [
      { label: "Type", value: "Final Year Project" },
      { label: "Institution", value: "Bahria University, Lahore" },
    ],
    summary:
      "My final year project: an NLP system that classifies text into six categories using a hard-voting ensemble of a TF-IDF + LinearSVC model and a Word2Vec + BiLSTM model, served through a FastAPI backend and a Flutter application.",
    tags: ["NLP", "Deep Learning", "Machine Learning", "Flutter"],
    domains: ["NLP", "Machine Learning"],
    visual: "ensemble",
    featured: true,
    note: "An academic project. It is not a clinically validated diagnostic system.",
    problem:
      "Signals of depression often appear in the language people use online. The goal was to study whether text alone can be classified reliably into distinct categories using classical and deep learning NLP methods.",
    solution:
      "Two complementary models — a sparse TF-IDF representation with a LinearSVC and dense Word2Vec embeddings with a BiLSTM — combined through hard voting, and deployed end to end as a FastAPI service with a Flutter mobile frontend for live predictions.",
    architecture: {
      stages: [
        [{ id: "in", label: "Text Input", detail: "Text entered by the user in the application." }],
        [
          {
            id: "pre",
            label: "Preprocessing",
            detail: "Cleans and normalises the text before feature extraction.",
          },
        ],
        [
          {
            id: "tfidf",
            label: "TF-IDF",
            detail: "Sparse term-weighting features that capture important words.",
          },
          {
            id: "w2v",
            label: "Word2Vec",
            detail: "Dense word embeddings that capture semantic similarity.",
          },
        ],
        [
          {
            id: "svc",
            label: "LinearSVC",
            detail: "A linear support vector classifier trained on TF-IDF features.",
          },
          {
            id: "lstm",
            label: "BiLSTM",
            detail: "A bidirectional LSTM that models word order in both directions.",
          },
        ],
        [
          {
            id: "vote",
            label: "Hard Voting",
            detail: "Combines the class predictions of both models.",
          },
        ],
        [{ id: "out", label: "Prediction", detail: "One of six classification categories." }],
      ],
    },
    implementation: [
      {
        title: "Dataset",
        body: "Trained and evaluated on a dataset of 14,996 Twitter entries labelled across six classification categories.",
      },
      {
        title: "Classical pipeline",
        body: "TF-IDF vectorisation feeds a LinearSVC, giving a fast and strong baseline on sparse lexical features.",
      },
      {
        title: "Deep learning pipeline",
        body: "Word2Vec embeddings feed a BiLSTM that captures sequential context the linear model cannot.",
      },
      {
        title: "Ensemble and application",
        body: "A hard-voting ensemble combines both models and outperformed the single-model baselines. It is served by a FastAPI backend, with a Flutter mobile app as the interface.",
      },
    ],
    features: [
      "Classification into six categories",
      "Hard-voting ensemble of LinearSVC and BiLSTM",
      "FastAPI prediction service",
      "Flutter mobile app for live predictions",
      "~1.5 second prediction time",
    ],
    technologies: [
      "TF-IDF",
      "LinearSVC",
      "Word2Vec",
      "BiLSTM",
      "Ensemble Learning",
      "FastAPI",
      "Flutter",
    ],
    contribution: [
      "Built the ensemble model combining BiLSTM and LinearSVC.",
      "Reached 92% classification accuracy, outperforming the single-model baselines.",
      "Deployed it end to end with a FastAPI backend and a Flutter mobile frontend.",
    ],
    considerations: [
      "Cleaning noisy social-media text before feature extraction.",
      "Combining a sparse lexical model with a sequential deep model so their strengths complement each other.",
      "Keeping prediction time short enough for an interactive mobile application.",
    ],
    results: [
      { value: "92%", label: "Classification accuracy" },
      { value: "14,996", label: "Twitter entries in dataset" },
      { value: "6", label: "Classification categories" },
      { value: "~1.5s", label: "Prediction time" },
    ],
  },
];

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getAdjacentProjects(slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  return {
    previous: index > 0 ? projects[index - 1] : undefined,
    next: index < projects.length - 1 ? projects[index + 1] : undefined,
  };
}

export function getRelatedProjects(slug: string, limit = 3) {
  const current = getProject(slug);
  if (!current) return [];
  return projects
    .filter((project) => project.slug !== slug)
    .map((project) => ({
      project,
      shared: project.domains.filter((d) => current.domains.includes(d)).length,
    }))
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map(({ project }) => project);
}
