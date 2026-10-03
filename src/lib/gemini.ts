/*
 * Minimal Gemini REST client shared by the chatbot and the live demos (server-side only).
 * Newest free-tier Flash model first; when a model is overloaded or rate-limited
 * (common on the free tier) the next one is tried.
 */
const MODELS = [
  ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
].filter((model, i, all) => all.indexOf(model) === i);

const RETRYABLE = new Set([404, 429, 500, 503]);

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

/** Returns the first successful response, or `null` with the last status when every model failed. */
export async function callGemini(
  method: "generateContent" | "streamGenerateContent",
  body: object,
  signal?: AbortSignal,
): Promise<{ response: Response | null; status: number }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { response: null, status: 503 };

  const query = method === "streamGenerateContent" ? "?alt=sse" : "";
  let status = 502;
  for (const model of MODELS) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}${query}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body),
        signal,
      },
    ).catch(() => null);

    if (response?.ok) return { response, status: 200 };
    status = response?.status ?? 502;
    const detail = response ? await response.text().catch(() => "") : "network error";
    console.error(`[gemini] ${model} failed`, status, detail.slice(0, 300));
    if (response && !RETRYABLE.has(response.status)) break;
  }
  return { response: null, status };
}

/** Text of the first candidate (works for full responses and individual stream events; not trimmed). */
export function responseText(data: unknown) {
  const parts =
    (data as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })
      ?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}
