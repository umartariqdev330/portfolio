import { seededRandom } from "@/components/three/random";

/*
 * Static SVG stand-in for the 3D scenes (no WebGL, scene error, or before the canvas is ready).
 * Pure markup, computed once at module load — same layout every render, no JS in the browser.
 */
const random = seededRandom(9);
const points = Array.from({ length: 22 }, () => ({ x: 8 + random() * 84, y: 10 + random() * 80 }));
const links = points.flatMap((a, i) =>
  points
    .slice(i + 1)
    .filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 24)
    .map((b) => ({ a, b })),
);

export function StaticNetwork({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden
    >
      {links.map(({ a, b }, i) => (
        <line
          key={i}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="var(--color-fg-subtle)"
          strokeOpacity={0.3}
          strokeWidth={0.2}
        />
      ))}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i % 4 === 0 ? 0.9 : 0.6}
          fill={i % 4 === 0 ? "var(--color-accent)" : "var(--color-fg-subtle)"}
          fillOpacity={0.75}
        />
      ))}
    </svg>
  );
}
