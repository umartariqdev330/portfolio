// Shared by the chat widget (client) and /api/chat (server).
export type ChatMessage = { role: "user" | "model"; text: string };

export const CHAT_LIMITS = {
  messageChars: 1000,
  historyMessages: 12,
} as const;
