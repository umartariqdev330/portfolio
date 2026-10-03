"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[80dvh] place-items-center pt-16">
      <Container className="text-center">
        <p className="font-mono text-sm text-accent">status: error</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Something went wrong.</h1>
        <p className="mx-auto mt-4 max-w-md text-fg-muted">
          An unexpected error interrupted this page. Try again, or head back home.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={reset}>
            <RotateCcw className="size-4" /> Try again
          </Button>
          <ButtonLink href="/" variant="secondary">
            Return Home
          </ButtonLink>
        </div>
      </Container>
    </div>
  );
}
