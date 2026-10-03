import { CHAT_LIMITS, type ChatMessage } from "@/lib/chat";
import { systemPrompt } from "@/lib/chat-context";
import { callGemini, geminiConfigured, responseText } from "@/lib/gemini";
import { clientIp, isCrossOrigin, isRateLimited, jsonError } from "@/lib/rate-limit";

/*
 * Portfolio assistant. Streams a Gemini answer grounded only in the site's data.
 * The API key stays on the server (GEMINI_API_KEY); the browser never sees it.
 */
function parseMessages(body: unknown): ChatMessage[] | null {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const messages = raw.slice(-CHAT_LIMITS.historyMessages).map((m) => ({
    role: m?.role === "model" ? "model" : "user",
    text: typeof m?.text === "string" ? m.text.trim().slice(0, CHAT_LIMITS.messageChars) : "",
  })) satisfies ChatMessage[];
  if (messages.some((m) => !m.text) || messages.at(-1)?.role !== "user") return null;
  return messages;
}

export async function POST(request: Request) {
  if (!geminiConfigured()) return jsonError("The assistant is not configured.", 503);
  if (isCrossOrigin(request)) return jsonError("Forbidden.", 403);
  if (isRateLimited(`chat:${clientIp(request)}`, 20, 10 * 60 * 1000)) {
    return jsonError("Too many questions — please try again in a few minutes.", 429);
  }

  let messages: ChatMessage[] | null = null;
  try {
    messages = parseMessages(await request.json());
  } catch {}
  if (!messages) return jsonError("Invalid request.", 400);

  const { response, status } = await callGemini(
    "streamGenerateContent",
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
    },
    request.signal,
  );

  if (!response?.body) {
    return status === 429 || status === 503
      ? jsonError("The assistant is busy right now — please try again shortly.", 503)
      : jsonError("The assistant is unavailable right now.", 502);
  }

  return new Response(response.body.pipeThrough(sseToText()), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** Turns Gemini's server-sent events into a plain stream of answer text. */
function sseToText() {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const text = responseText(JSON.parse(line.slice(5)));
          if (text) controller.enqueue(encoder.encode(text));
        } catch {
          // Ignore keep-alives or partial events.
        }
      }
    },
  });
}
