"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { MathUtils, Vector3, type Group } from "three";
import { Pulses } from "@/components/three/pulses";
import { SceneCanvas } from "@/components/three/scene-canvas";
import {
  density,
  usePointer,
  useThemeColors,
  type SceneProps,
  type ThemeColors,
} from "@/components/three/utils";

type Stages = NonNullable<SceneProps["project"]>["stages"];

/** Case study: the project's own architecture as a 3D pipeline with data flowing through it. */
export default function ProjectScene(props: SceneProps) {
  if (!props.project) return null;
  return (
    <SceneCanvas {...props} cameraZ={6}>
      <Pipeline
        stages={props.project.stages}
        visual={props.project.visual}
        animate={!props.reducedMotion}
        dense={density[props.quality]}
      />
    </SceneCanvas>
  );
}

/**
 * Stages run left to right; parallel nodes stack vertically; consecutive stages
 * connect lane-to-lane or fan in/out. With `rows = 2` the pipeline snakes:
 * the first half runs left→right on top, the second half right→left below.
 */
function layout(stages: Stages, rows: 1 | 2) {
  const spacing = 1.3;
  const perRow = Math.ceil(stages.length / rows);
  const nodes: Vector3[] = [];
  const labels: string[] = [];
  const stageIndices: number[][] = [];

  stages.forEach((stage, i) => {
    const row = Math.floor(i / perRow);
    const column = row % 2 === 0 ? i % perRow : perRow - 1 - (i % perRow);
    const rowY = rows === 2 ? (row === 0 ? 0.95 : -0.95) : 0;
    stageIndices.push([]);
    stage.forEach((node, k) => {
      stageIndices[i].push(nodes.length);
      labels.push(node.label);
      nodes.push(
        new Vector3(
          (column - (perRow - 1) / 2) * spacing,
          rowY + (k - (stage.length - 1) / 2) * 1.1,
          Math.sin(i * 1.1) * 0.35,
        ),
      );
    });
  });

  const edges: [number, number][] = [];
  stageIndices.slice(0, -1).forEach((from, i) => {
    const to = stageIndices[i + 1];
    from.forEach((a, ai) =>
      to.forEach((b, bi) => {
        if (from.length === to.length && ai !== bi) return;
        edges.push([a, b]);
      }),
    );
  });

  return { nodes, labels, edges, starts: stageIndices[0], width: (perRow - 1) * spacing };
}

function Pipeline({
  stages,
  visual,
  animate,
  dense,
}: {
  stages: Stages;
  visual: string;
  animate: boolean;
  dense: number;
}) {
  const colors = useThemeColors();
  const pointer = usePointer();
  const { viewport, size } = useThree();
  const group = useRef<Group>(null);
  // Long pipelines, and any pipeline in a narrow frame, wrap onto two rows to stay readable.
  const rows = stages.length > 6 || size.width < 520 ? 2 : 1;
  const { nodes, labels, edges, starts, width } = useMemo(
    () => layout(stages, rows),
    [stages, rows],
  );

  const lines = useMemo(
    () =>
      new Float32Array(edges.flatMap(([a, b]) => [...nodes[a].toArray(), ...nodes[b].toArray()])),
    [nodes, edges],
  );

  // Fit the pipeline to the canvas; only show labels when there is room to read them.
  const fit = Math.min(1.25, (viewport.width * 0.88) / (width + 0.9));
  const pixelsBetweenStages = fit * 1.3 * (size.width / viewport.width);
  const showLabels = pixelsBetweenStages > 70;

  useFrame((state, delta) => {
    if (!group.current || !animate) return;
    const sway = Math.sin(state.clock.elapsedTime * 0.3) * 0.12;
    group.current.rotation.y = MathUtils.damp(
      group.current.rotation.y,
      sway + pointer.x * 0.12,
      2,
      delta,
    );
    group.current.rotation.x = MathUtils.damp(group.current.rotation.x, -pointer.y * 0.1, 2, delta);
  });

  return (
    <group ref={group} scale={fit}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[lines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          color={colors.dark ? colors.muted : colors.subtle}
          transparent
          opacity={colors.dark ? 0.35 : 0.45}
          depthWrite={false}
        />
      </lineSegments>

      {nodes.map((position, i) => (
        <group key={i} position={position}>
          <NodeShape visual={visual} colors={colors} emphasis={i === nodes.length - 1} />
          {visual === "rag" && /retriev/i.test(labels[i]) && (
            <OrbitingDocs colors={colors} animate={animate} />
          )}
          {showLabels && (
            <Html
              center
              position={[0, i % 2 ? -0.42 : 0.42, 0]}
              zIndexRange={[10, 0]}
              style={{ pointerEvents: "none" }}
            >
              <span className="rounded-full border border-line bg-surface/80 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-fg-muted backdrop-blur-sm">
                {labels[i]}
              </span>
            </Html>
          )}
        </group>
      ))}

      <Pulses
        nodes={nodes}
        edges={edges}
        starts={starts}
        count={Math.max(3, Math.round(8 * dense))}
        speed={0.7}
        size={0.05}
      />
    </group>
  );
}

/** A distinct node form per project type, so each case study reads differently. */
function NodeShape({
  visual,
  colors,
  emphasis,
}: {
  visual: string;
  colors: ThemeColors;
  emphasis: boolean;
}) {
  const color = emphasis ? colors.accent : colors.dark ? colors.fg : colors.muted;
  const material = <meshBasicMaterial color={color} transparent opacity={0.9} />;

  switch (visual) {
    case "email": // floating cards
      return (
        <mesh>
          <boxGeometry args={[0.34, 0.22, 0.03]} />
          {material}
        </mesh>
      );
    case "voice": // rings, like sound
      return (
        <mesh>
          <torusGeometry args={[0.13, 0.03, 12, 32]} />
          {material}
        </mesh>
      );
    case "ensemble": // crystalline model nodes
      return (
        <mesh>
          <octahedronGeometry args={[0.15]} />
          {material}
        </mesh>
      );
    default:
      return (
        <mesh>
          <sphereGeometry args={[0.11, 18, 18]} />
          {material}
        </mesh>
      );
  }
}

/** Small "documents" circling the retrieval step in RAG pipelines. */
function OrbitingDocs({ colors, animate }: { colors: ThemeColors; animate: boolean }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current && animate) ref.current.rotation.z += delta * 0.8;
  });
  return (
    <group ref={ref} rotation={[1.1, 0, 0]}>
      {Array.from({ length: 5 }, (_, i) => {
        const angle = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.32, Math.sin(angle) * 0.32, 0]}>
            <boxGeometry args={[0.07, 0.09, 0.01]} />
            <meshBasicMaterial color={colors.accent} transparent opacity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}
