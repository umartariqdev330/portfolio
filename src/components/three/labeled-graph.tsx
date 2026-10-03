"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, useCursor } from "@react-three/drei";
import { MathUtils, Vector3, type Group, type Mesh } from "three";
import {
  orbitPoints,
  usePointer,
  useThemeColors,
  type ThemeColors,
} from "@/components/three/utils";
import type { Graph, GraphNode } from "@/data/ecosystem";
import { cn } from "@/lib/utils";

const ORIGIN = new Vector3();

type Segment = { from: Vector3; to: Vector3; ids: string[] };
const toArray = (list: Segment[]) =>
  new Float32Array(list.flatMap(({ from, to }) => [...from.toArray(), ...to.toArray()]));

/**
 * A central concept with labelled nodes around it (Expertise ecosystem, Skills constellation).
 * Hover — or tap on touch screens — enlarges a node, lights its connections and shows its detail.
 * `highlight` lights every node of one group (used by the Skills filter).
 */
export function LabeledGraph({
  graph,
  highlight = null,
  animate,
  radius = 2.1,
}: {
  graph: Graph;
  highlight?: string | null;
  animate: boolean;
  radius?: number;
}) {
  const colors = useThemeColors();
  const pointer = usePointer();
  const { viewport } = useThree();
  const spin = useRef<Group>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  useCursor(activeId !== null);

  // Widen the orbit only as much as the frame is wide, so narrow (mobile) frames stay legible.
  const widen = MathUtils.clamp(viewport.aspect * 0.85, 1, 1.45);
  const positions = useMemo(
    () => orbitPoints(graph.nodes.length, radius, widen),
    [graph, radius, widen],
  );
  const byId = useMemo(
    () => new Map(graph.nodes.map((node, i) => [node.id, positions[i]])),
    [graph, positions],
  );

  const isLit = (node: GraphNode) =>
    node.id === activeId || (!!highlight && node.group === highlight);

  // Every node links to the centre; `links` add the cross-connections.
  const segments = useMemo<Segment[]>(
    () => [
      ...graph.nodes.map((node) => ({ from: ORIGIN, to: byId.get(node.id)!, ids: [node.id] })),
      ...graph.links.map(([a, b]) => ({ from: byId.get(a)!, to: byId.get(b)!, ids: [a, b] })),
    ],
    [graph, byId],
  );

  const litIds = new Set(graph.nodes.filter(isLit).map((node) => node.id));
  const allLines = useMemo(() => toArray(segments), [segments]);
  const litLines = toArray(segments.filter((segment) => segment.ids.some((id) => litIds.has(id))));

  useFrame((_, delta) => {
    if (!spin.current || !animate) return;
    if (!activeId) spin.current.rotation.y += delta * 0.12;
    spin.current.rotation.x = MathUtils.damp(spin.current.rotation.x, -pointer.y * 0.12, 2, delta);
  });

  const fit = Math.min(1, viewport.width / (radius * 2 * widen + 1.6));

  return (
    // Tilted so the orbit reads as an ellipse and nodes circle the centre instead of covering it.
    <group rotation={[0.42, 0, 0]} scale={fit}>
      <group ref={spin}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[allLines, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            color={colors.dark ? colors.muted : colors.subtle}
            transparent
            opacity={litIds.size ? 0.12 : colors.dark ? 0.3 : 0.4}
            depthWrite={false}
          />
        </lineSegments>
        {litLines.length > 0 && (
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[litLines, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color={colors.accent} transparent opacity={0.9} depthWrite={false} />
          </lineSegments>
        )}

        <GraphNodeMesh
          position={ORIGIN}
          label={graph.center}
          center
          lit={false}
          colors={colors}
          animate={animate}
        />
        {graph.nodes.map((node, i) => (
          <GraphNodeMesh
            key={node.id}
            position={positions[i]}
            label={node.label}
            detail={node.id === activeId ? node.detail : undefined}
            lit={isLit(node)}
            colors={colors}
            animate={animate}
            onHover={(on) =>
              setActiveId((current) => (on ? node.id : current === node.id ? null : current))
            }
            onTap={() => setActiveId((current) => (current === node.id ? null : node.id))}
          />
        ))}
      </group>
    </group>
  );
}

function GraphNodeMesh({
  position,
  label,
  detail,
  lit,
  center = false,
  colors,
  animate,
  onHover,
  onTap,
}: {
  position: Vector3;
  label: string;
  detail?: string;
  lit: boolean;
  center?: boolean;
  colors: ThemeColors;
  animate: boolean;
  onHover?: (on: boolean) => void;
  onTap?: () => void;
}) {
  const dot = useRef<Mesh>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const world = useMemo(() => new Vector3(), []);

  useFrame((_, delta) => {
    if (!dot.current) return;
    const target = lit ? 1.6 : 1;
    const scale = animate ? MathUtils.damp(dot.current.scale.x, target, 8, delta) : target;
    dot.current.scale.setScalar(scale);
    // Fade labels on the far side for a sense of depth.
    if (labelRef.current && !center) {
      dot.current.getWorldPosition(world);
      labelRef.current.style.opacity = lit
        ? "1"
        : String(MathUtils.clamp(0.5 + world.z * 0.35, 0.12, 1));
    }
  });

  // Mouse uses hover; touch uses tap, since touch "hover" ends as soon as the finger lifts.
  const hover = (on: boolean) => (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== "mouse") return;
    e.stopPropagation();
    onHover?.(on);
  };

  return (
    <group position={position}>
      <mesh ref={dot}>
        <sphereGeometry args={[center ? 0.17 : 0.085, 20, 20]} />
        <meshBasicMaterial
          color={center || lit ? colors.accent : colors.dark ? colors.fg : colors.muted}
        />
      </mesh>
      {/* Larger invisible target so small nodes are easy to hover and tap. */}
      {onHover && (
        <mesh
          onPointerOver={hover(true)}
          onPointerOut={hover(false)}
          onClick={(e) => {
            e.stopPropagation();
            onTap?.();
          }}
        >
          <sphereGeometry args={[0.32, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <Html
        center
        position={[0, center ? -0.38 : -0.27, 0]}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div ref={labelRef} className="flex flex-col items-center transition-opacity duration-300">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 font-mono text-[11px] whitespace-nowrap backdrop-blur-sm transition-colors",
              center
                ? "border-accent/40 bg-accent-soft text-accent"
                : lit
                  ? "border-accent/50 bg-surface text-fg"
                  : "border-line bg-surface/70 text-fg-muted",
            )}
          >
            {label}
          </span>
          {detail && (
            <span className="mt-1.5 w-max max-w-52 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-center text-[11px] leading-snug text-fg-muted shadow-card">
              {detail}
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}
