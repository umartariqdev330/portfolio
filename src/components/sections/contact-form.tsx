"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { personal } from "@/data/personal";
import {
  type ContactErrors,
  type ContactInput,
  MESSAGE_MIN,
  SUBJECT_MAX,
  validateContact,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

type Status = "idle" | "sending" | "sent" | "mailto" | "error";

const contactPurposes = [
  { subject: "Employment opportunity", hint: "Share the role, team, and hiring timeline." },
  { subject: "Freelance project", hint: "Describe what you need to build and any timing constraints." },
  { subject: "Research collaboration", hint: "Share the research question and the kind of collaboration you have in mind." },
  { subject: "General inquiry", hint: "Tell me what you would like to discuss." },
];

/**
 * With a configured backend (`enabled`), messages are POSTed to /api/contact.
 * Without one, submitting opens the visitor's email client with the message
 * pre-filled — and the UI says exactly that.
 */
export function ContactForm({ enabled, showPurposes = false }: { enabled: boolean; showPurposes?: boolean }) {
  const [values, setValues] = useState<ContactInput>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [purpose, setPurpose] = useState("");
  const purposeHint = contactPurposes.find(({ subject }) => subject === purpose)?.hint;

  function update(field: keyof ContactInput, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateContact(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`contact-${first}`)?.focus();
      return;
    }

    if (!enabled) {
      openMailto(values);
      setStatus("mailto");
      return;
    }

    setStatus("sending");
    try {
      const honeypot = new FormData(event.currentTarget).get("company");
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, company: honeypot }),
      });
      if (response.status === 422) {
        const data = await response.json().catch(() => null);
        setErrors(data?.errors ?? {});
        setStatus("idle");
        return;
      }
      if (!response.ok) throw new Error();
      setStatus("sent");
      setValues({ name: "", email: "", subject: "", message: "" });
      setPurpose("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {showPurposes && (
        <div className="space-y-2">
          <label htmlFor="contact-purpose" className="block text-sm font-medium">
            Contact purpose <span className="font-normal text-fg-subtle">(optional)</span>
          </label>
          <select
            id="contact-purpose"
            value={purpose}
            aria-describedby={purposeHint ? "contact-purpose-hint" : undefined}
            className={inputClass(false)}
            onChange={(event) => {
              const nextPurpose = event.target.value;
              if (!values.subject.trim() || values.subject === purpose) update("subject", nextPurpose);
              setPurpose(nextPurpose);
            }}
          >
            <option value="">Choose a purpose</option>
            {contactPurposes.map(({ subject }) => <option key={subject}>{subject}</option>)}
          </select>
          {purposeHint && <p id="contact-purpose-hint" className="text-sm text-fg-subtle">{purposeHint}</p>}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2" data-contact-identity>
        <Field id="name" label="Name" error={errors.name}>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            className={inputClass(!!errors.name)}
          />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            className={inputClass(!!errors.email)}
          />
        </Field>
      </div>

      <Field id="subject" label="Subject" error={errors.subject}>
        <input
          id="contact-subject"
          name="subject"
          value={values.subject}
          maxLength={SUBJECT_MAX}
          onChange={(e) => update("subject", e.target.value)}
          aria-invalid={!!errors.subject}
          aria-describedby={errors.subject ? "contact-subject-error" : undefined}
          className={inputClass(!!errors.subject)}
        />
      </Field>

      <Field
        id="message"
        label="Message"
        error={errors.message}
        hint={`At least ${MESSAGE_MIN} characters`}
      >
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          value={values.message}
          onChange={(e) => update("message", e.target.value)}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "contact-message-error" : "contact-message-hint"}
          className={cn(inputClass(!!errors.message), "min-h-32 resize-y py-3")}
        />
      </Field>

      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="contact-company">Company</label>
        <input id="contact-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="submit"
          disabled={status === "sending"}
          className="w-full shrink-0 whitespace-nowrap sm:w-auto"
        >
          {status === "sending" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {status === "sending" ? "Sending…" : "Send Message"}
        </Button>
        {!enabled && (
          <p className="text-xs text-fg-subtle">
            Opens your email app with the message ready to send.
          </p>
        )}
      </div>

      <div aria-live="polite">
        {status === "sent" && (
          <Notice tone="success">
            Thanks — your message was delivered. I&apos;ll get back to you soon.
          </Notice>
        )}
        {status === "mailto" && (
          <Notice tone="success">
            Your email app should now be open with the message pre-filled. If it didn&apos;t open,
            email me at{" "}
            <a className="underline" href={`mailto:${personal.email}`}>
              {personal.email}
            </a>
            .
          </Notice>
        )}
        {status === "error" && (
          <Notice tone="error">
            Something went wrong and the message was not sent. Please email me directly at{" "}
            <a className="underline" href={`mailto:${personal.email}`}>
              {personal.email}
            </a>
            .
          </Notice>
        )}
      </div>
    </form>
  );
}

function openMailto({ name, email, subject: title, message }: ContactInput) {
  const subject = encodeURIComponent(title || `Portfolio enquiry from ${name}`);
  const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
  window.location.href = `mailto:${personal.email}?subject=${subject}&body=${body}`;
}

function inputClass(invalid: boolean) {
  return cn(
    "block min-h-12 w-full rounded-control border bg-bg/60 px-4 text-base text-fg transition-colors duration-150 placeholder:text-fg-subtle focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0",
    invalid ? "border-danger/70" : "border-line-strong hover:border-fg-subtle",
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={`contact-${id}`} className="text-sm font-medium">
          {label}
        </label>
        {hint && !error && (
          <span id={`contact-${id}-hint`} className="text-xs text-fg-subtle">
            {hint}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p
          id={`contact-${id}-error`}
          className="mt-2 flex items-center gap-1.5 text-sm text-danger"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

function Notice({ tone, children }: { tone: "success" | "error"; children: React.ReactNode }) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <p
      className={cn(
        "flex gap-3 rounded-control border px-4 py-3 text-sm",
        tone === "success"
          ? "border-accent/30 bg-accent-soft text-fg"
          : "border-danger/30 bg-danger/10 text-fg",
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", tone === "success" ? "text-accent" : "text-danger")}
        aria-hidden
      />
      <span>{children}</span>
    </p>
  );
}
