/** Quiet frame around an interactive 3D scene, with a small usage hint. */
export function SceneFrame({ hint, children }: { hint: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-card border border-line bg-surface/40">
      <div aria-hidden className="bg-grid absolute inset-0 opacity-70" />
      {children}
      <p aria-hidden className="label pointer-events-none absolute bottom-3 left-4 text-[0.65rem]">
        {hint}
      </p>
    </div>
  );
}
