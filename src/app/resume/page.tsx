import type { Metadata } from "next";
import { Download, FileText, Mail } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { personal } from "@/data/personal";
import { hasResume } from "@/lib/resume";

export const metadata: Metadata = {
  title: "Resume",
  description: `Resume of ${personal.name}, ${personal.role} specialising in Generative AI, Agentic AI, RAG and NLP.`,
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  const available = hasResume();

  return (
    <Container className="pt-28 pb-24 sm:pt-36">
      <p className="label">Resume</p>
      <h1 className="display-heading mt-4 text-4xl text-fg sm:text-5xl">{personal.name}</h1>
      <p className="mt-3 text-base text-fg-muted sm:text-lg">
        {personal.role} · {personal.currentRole.company}
      </p>

      {available ? (
        <>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={personal.resumePath} download>
              <Download className="size-4" /> Download PDF
            </ButtonLink>
            <ButtonLink
              href={personal.resumePath}
              variant="secondary"
              target="_blank"
              rel="noopener"
            >
              <FileText className="size-4" /> Open in new tab
            </ButtonLink>
          </div>
          <object
            data={personal.resumePath}
            type="application/pdf"
            aria-label={`${personal.name} resume`}
            className="mt-10 hidden h-[80vh] w-full rounded-card border border-line bg-surface md:block"
          >
            <p className="p-6 text-fg-muted">
              Your browser can&apos;t display the PDF inline — use the download button above.
            </p>
          </object>
        </>
      ) : (
        <div className="card mt-10 max-w-xl p-6 sm:p-8">
          <FileText className="size-5 text-accent" aria-hidden />
          <p className="mt-4 text-lg font-medium">The PDF resume is being updated.</p>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            In the meantime, my full experience is on LinkedIn, or I can send the latest version by
            email.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href={`mailto:${personal.email}?subject=Resume%20request`}>
              <Mail className="size-4" /> Request by email
            </ButtonLink>
            <ButtonLink
              href={personal.linkedin}
              variant="secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              View LinkedIn
            </ButtonLink>
          </div>
        </div>
      )}
    </Container>
  );
}
