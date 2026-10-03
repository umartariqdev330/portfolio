import type { ContactInput } from "@/lib/contact";

/*
 * Where contact messages go (server-side only). Configure ONE of:
 * - RESEND_API_KEY (+ CONTACT_TO_EMAIL, optional CONTACT_FROM_EMAIL) → real email via Resend
 * - CONTACT_WEBHOOK_URL → JSON POST to any webhook (Formspree, Make, n8n, your API…)
 * With neither, the form falls back to the visitor's own email client — nothing is faked.
 */
export function contactConfigured() {
  return Boolean(
    (process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL) || process.env.CONTACT_WEBHOOK_URL,
  );
}

/** Headers must never contain line breaks (prevents header injection). */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

export async function deliverContact(input: ContactInput): Promise<boolean> {
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL, CONTACT_WEBHOOK_URL } = process.env;

  if (RESEND_API_KEY && CONTACT_TO_EMAIL) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [CONTACT_TO_EMAIL],
        reply_to: oneLine(input.email),
        subject: `Portfolio: ${oneLine(input.subject)}`,
        text: `${input.message}\n\n— ${oneLine(input.name)} <${oneLine(input.email)}>`,
      }),
    }).catch(() => null);
    if (!response?.ok) console.error("[contact] Resend failed", response?.status);
    return Boolean(response?.ok);
  }

  if (CONTACT_WEBHOOK_URL) {
    const response = await fetch(CONTACT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    }).catch(() => null);
    if (!response?.ok) console.error("[contact] webhook failed", response?.status);
    return Boolean(response?.ok);
  }

  return false;
}
