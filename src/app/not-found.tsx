import { ArrowLeft, FolderGit2 } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <div className="grid min-h-[75dvh] place-items-center pt-16">
      <Container className="text-center">
        <p className="label text-accent">Error 404</p>
        <h1 className="display-heading mt-4 text-6xl text-fg sm:text-8xl">Page not found</h1>
        <p className="mx-auto mt-5 max-w-md text-base text-fg-muted">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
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
