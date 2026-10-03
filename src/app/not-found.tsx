import { ArrowLeft, FolderGit2 } from "lucide-react";
import { StaticNetwork } from "@/components/three/static-network";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <div className="relative grid min-h-[80dvh] place-items-center overflow-hidden pt-16">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0" />
      {/* Lightweight static network — no WebGL needed on an error page. */}
      <StaticNetwork className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_center,transparent_25%,black_70%)] opacity-40" />
      <Container className="relative text-center">
        <p className="font-mono text-sm text-accent">status: 404</p>
        <h1 className="text-gradient mt-4 text-7xl font-semibold tracking-tighter sm:text-9xl">
          404
        </h1>
        <p className="mx-auto mt-6 max-w-md text-lg text-fg-muted">This page doesn&apos;t exist.</p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/">
            <ArrowLeft className="size-4" />
            Back Home
          </ButtonLink>
          <ButtonLink href="/projects" variant="secondary">
            <FolderGit2 className="size-4" />
            View Projects
          </ButtonLink>
        </div>
      </Container>
    </div>
  );
}
