import { Container } from "@/components/ui/container";

export default function Loading() {
  return (
    <Container className="animate-pulse pt-36 pb-24">
      <span className="sr-only">Loading project…</span>
      <div className="h-4 w-32 rounded bg-surface-2" />
      <div className="mt-10 h-12 w-3/4 max-w-2xl rounded-lg bg-surface-2" />
      <div className="mt-6 h-5 w-full max-w-xl rounded bg-surface-2" />
      <div className="mt-3 h-5 w-2/3 max-w-lg rounded bg-surface-2" />
      <div className="mt-16 grid gap-5 md:grid-cols-2">
        <div className="h-48 rounded-card bg-surface" />
        <div className="h-48 rounded-card bg-surface" />
      </div>
    </Container>
  );
}
