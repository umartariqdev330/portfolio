import { validateContact } from "@/lib/contact";
import { contactConfigured, deliverContact } from "@/lib/contact-delivery";
import { clientIp, isCrossOrigin, isRateLimited, jsonError } from "@/lib/rate-limit";

/*
 * Contact form endpoint: validate → deliver (Resend or webhook, see lib/contact-delivery).
 * Without a configured provider it reports 503 and the form falls back to mailto,
 * so a visitor is never told a message was sent when it wasn't.
 */
export async function POST(request: Request) {
  if (!contactConfigured()) return jsonError("Contact form is not configured.", 503);
  if (isCrossOrigin(request)) return jsonError("Forbidden.", 403);
  if (isRateLimited(`contact:${clientIp(request)}`, 5, 60 * 60 * 1000)) {
    return jsonError("Too many messages — please email directly instead.", 429);
  }

  const raw = await request.text().catch(() => "");
  if (raw.length > 12_000) return jsonError("Request too large.", 413);
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(raw);
  } catch {
    return jsonError("Invalid request.", 400);
  }

  // Honeypot: bots fill hidden fields. Accept silently, send nothing.
  if (typeof data.company === "string" && data.company.length > 0) {
    return Response.json({ ok: true });
  }

  const input = {
    name: String(data.name ?? "").trim(),
    email: String(data.email ?? "").trim(),
    subject: String(data.subject ?? "").trim(),
    message: String(data.message ?? "").trim(),
  };
  const errors = validateContact(input);
  if (Object.keys(errors).length > 0) {
    return Response.json(
      { error: "Please check the highlighted fields.", errors },
      { status: 422 },
    );
  }

  const delivered = await deliverContact(input);
  return delivered
    ? Response.json({ ok: true })
    : jsonError("Message could not be delivered.", 502);
}
