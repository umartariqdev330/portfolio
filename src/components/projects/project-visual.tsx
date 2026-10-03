import type { ProjectVisual as VisualType } from "@/types";
import { cn } from "@/lib/utils";

/*
 * A distinct, lightweight SVG illustration per project type.
 * Pure SVG + CSS animation, so it renders on the server and costs no JS.
 */
export function ProjectVisual({ type, className }: { type: VisualType; className?: string }) {
  const Visual = visuals[type];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-bg/60 transition-transform duration-700 ease-out-expo group-hover:scale-[1.02]",
        className,
      )}
    >
      <div aria-hidden className="bg-grid absolute inset-0 opacity-60" />
      <svg viewBox="0 0 400 240" className="relative h-full w-full" aria-hidden>
        <Visual />
      </svg>
    </div>
  );
}

function Node({
  x,
  y,
  w = 84,
  label,
  accent,
}: {
  x: number;
  y: number;
  w?: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={30}
        rx={7}
        fill={accent ? "var(--color-accent-soft)" : "var(--color-surface-2)"}
        stroke={accent ? "var(--color-accent)" : "var(--color-line-strong)"}
      />
      <text
        x={x + w / 2}
        y={y + 19.5}
        textAnchor="middle"
        fontSize={11}
        fontFamily="var(--font-mono)"
        fill={accent ? "var(--color-accent)" : "var(--color-fg-muted)"}
      >
        {label}
      </text>
    </g>
  );
}

function Flow({ d }: { d: string }) {
  return (
    <g fill="none">
      <path d={d} stroke="var(--color-line-strong)" />
      <path
        d={d}
        stroke="var(--color-accent)"
        strokeWidth={1.5}
        strokeDasharray="4 6"
        strokeLinecap="round"
        className="animate-flow opacity-70"
      />
    </g>
  );
}

function EmailVisual() {
  const envelopes = [40, 96, 152];
  return (
    <>
      {envelopes.map((y) => (
        <g key={y}>
          <rect
            x={24}
            y={y}
            width={60}
            height={40}
            rx={6}
            fill="var(--color-surface-2)"
            stroke="var(--color-line-strong)"
          />
          <path
            d={`M24 ${y + 4} L54 ${y + 24} L84 ${y + 4}`}
            fill="none"
            stroke="var(--color-fg-subtle)"
          />
          <Flow d={`M84 ${y + 20} C120 ${y + 20} 120 120 156 120`} />
        </g>
      ))}
      <Node x={156} y={105} w={72} label="LLM" accent />
      {[
        { y: 50, label: "reply" },
        { y: 105, label: "classify" },
        { y: 160, label: "automate" },
      ].map(({ y, label }) => (
        <g key={label}>
          <Flow d={`M228 120 C260 120 260 ${y + 15} 292 ${y + 15}`} />
          <Node x={292} y={y} label={label} />
        </g>
      ))}
    </>
  );
}

function VoiceVisual() {
  const bars = [14, 26, 40, 22, 48, 30, 18, 36, 24, 12];
  return (
    <>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={22 + i * 9}
          y={120 - h / 2}
          width={4}
          height={h}
          rx={2}
          fill="var(--color-accent)"
          className="origin-center animate-wave [transform-box:fill-box]"
          style={{ animationDelay: `${i * 90}ms` }}
        />
      ))}
      <Flow d="M112 120 L150 120" />
      <Node x={150} y={105} w={76} label="agent" accent />
      {[
        { y: 45, label: "stt → llm" },
        { y: 105, label: "tool()" },
        { y: 165, label: "tts" },
      ].map(({ y, label }) => (
        <g key={label}>
          <Flow d={`M226 120 C258 120 258 ${y + 15} 290 ${y + 15}`} />
          <Node x={290} y={y} w={90} label={label} />
        </g>
      ))}
    </>
  );
}

function RagVisual() {
  const dots = Array.from({ length: 20 }, (_, i) => ({
    x: 150 + (i % 5) * 18,
    y: 84 + Math.floor(i / 5) * 18,
  }));
  const hits = new Set([6, 8, 13]);
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${24 + i * 8} ${70 + i * 10})`}>
          <rect
            width={58}
            height={74}
            rx={6}
            fill="var(--color-surface-2)"
            stroke="var(--color-line-strong)"
          />
          {[16, 28, 40, 52].map((ly) => (
            <line
              key={ly}
              x1={10}
              x2={ly === 52 ? 34 : 48}
              y1={ly}
              y2={ly}
              stroke="var(--color-fg-subtle)"
              strokeOpacity={0.6}
            />
          ))}
        </g>
      ))}
      <Flow d="M104 120 L140 120" />
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.x}
          cy={d.y}
          r={hits.has(i) ? 4 : 2.5}
          fill={hits.has(i) ? "var(--color-accent)" : "var(--color-fg-subtle)"}
          className={hits.has(i) ? "animate-pulse-soft" : undefined}
        />
      ))}
      <text
        x={186}
        y={172}
        textAnchor="middle"
        fontSize={10}
        fontFamily="var(--font-mono)"
        fill="var(--color-fg-subtle)"
      >
        embeddings
      </text>
      <Flow d="M240 120 L276 120" />
      <Node x={276} y={105} w={100} label="context + LLM" accent />
    </>
  );
}

function EnsembleVisual() {
  return (
    <>
      <Node x={16} y={105} w={64} label="text" />
      <Flow d="M80 120 C104 120 104 70 128 70" />
      <Flow d="M80 120 C104 120 104 170 128 170" />
      <Node x={128} y={55} w={100} label="TF-IDF · SVC" />
      <Node x={128} y={155} w={100} label="W2V · BiLSTM" />
      <Flow d="M228 70 C252 70 252 120 276 120" />
      <Flow d="M228 170 C252 170 252 120 276 120" />
      <Node x={276} y={105} w={60} label="vote" accent />
      <Flow d="M336 120 L356 120" />
      <circle
        cx={368}
        cy={120}
        r={10}
        fill="var(--color-accent-soft)"
        stroke="var(--color-accent)"
      />
      <text
        x={368}
        y={124}
        textAnchor="middle"
        fontSize={10}
        fontFamily="var(--font-mono)"
        fill="var(--color-accent)"
      >
        6
      </text>
    </>
  );
}

const visuals: Record<VisualType, () => React.ReactNode> = {
  email: EmailVisual,
  voice: VoiceVisual,
  rag: RagVisual,
  ensemble: EnsembleVisual,
};
