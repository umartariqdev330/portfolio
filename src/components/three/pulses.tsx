"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  NormalBlending,
  Object3D,
  type InstancedMesh,
  type Vector3,
} from "three";
import { useThemeColors } from "@/components/three/utils";

const dummy = new Object3D();

/**
 * Small "signals" travelling along a graph's edges — the data-flow motif.
 * When a pulse reaches the end of an edge it continues along an outgoing edge,
 * or restarts from one of the `starts` nodes.
 */
export function Pulses({
  nodes,
  edges,
  starts,
  count,
  speed = 0.5,
  size = 0.045,
}: {
  nodes: Vector3[];
  edges: [number, number][];
  starts: number[];
  count: number;
  speed?: number;
  size?: number;
}) {
  const colors = useThemeColors();
  const ref = useRef<InstancedMesh>(null);

  const outgoing = useMemo(() => {
    const map = new Map<number, number[]>();
    edges.forEach(([from], i) => map.set(from, [...(map.get(from) ?? []), i]));
    return map;
  }, [edges]);

  // Spread initial pulses over the graph so the first frame already looks alive.
  const pulses = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        edge: Math.floor((i / count) * edges.length),
        t: (i * 0.37) % 1,
        speed: speed * (0.75 + (i % 4) * 0.12),
      })),
    [count, edges.length, speed],
  );

  const place = () => {
    const mesh = ref.current;
    if (!mesh) return;
    pulses.forEach((pulse, i) => {
      const [a, b] = edges[pulse.edge];
      dummy.position.lerpVectors(nodes[a], nodes[b], pulse.t);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(place);

  useFrame((_, delta) => {
    pulses.forEach((pulse) => {
      pulse.t += delta * pulse.speed;
      if (pulse.t < 1) return;
      pulse.t = 0;
      const next = outgoing.get(edges[pulse.edge][1]);
      const pool = next?.length
        ? next
        : outgoing.get(starts[Math.floor(Math.random() * starts.length)]);
      pulse.edge = pool?.length ? pool[Math.floor(Math.random() * pool.length)] : 0;
    });
    place();
  });

  if (edges.length === 0) return null;

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[size, 10, 10]} />
      <meshBasicMaterial
        color={colors.accent}
        transparent
        opacity={colors.dark ? 1 : 0.9}
        blending={colors.dark ? AdditiveBlending : NormalBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
