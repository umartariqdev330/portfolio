"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, NormalBlending, type Points } from "three";
import { seededRandom, useDotTexture, useThemeColors } from "@/components/three/utils";

/** Soft background dust. `shape="ring"` gives the slow orbital field used in Contact. */
export function ParticleField({
  count,
  spread = [14, 8, 6],
  shape = "box",
  size = 0.06,
  speed = 0.015,
  seed = 7,
  accent = false,
}: {
  count: number;
  spread?: [number, number, number];
  shape?: "box" | "ring";
  size?: number;
  speed?: number;
  seed?: number;
  /** Tint with the accent colour instead of the muted text colour. */
  accent?: boolean;
}) {
  const colors = useThemeColors();
  const texture = useDotTexture();
  const ref = useRef<Points>(null);

  const positions = useMemo(() => {
    const random = seededRandom(seed);
    const array = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      if (shape === "ring") {
        const angle = random() * Math.PI * 2;
        const radius = spread[0] * (0.35 + random() * 0.65);
        array.set(
          [Math.cos(angle) * radius, (random() - 0.5) * spread[1], Math.sin(angle) * radius],
          i * 3,
        );
      } else {
        array.set(
          [
            (random() - 0.5) * spread[0],
            (random() - 0.5) * spread[1],
            (random() - 0.5) * spread[2],
          ],
          i * 3,
        );
      }
    }
    return array;
  }, [count, spread, shape, seed]);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * speed;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={size}
        color={accent ? colors.accent : colors.dark ? colors.muted : colors.subtle}
        transparent
        opacity={colors.dark ? 0.55 : 0.45}
        depthWrite={false}
        blending={colors.dark ? AdditiveBlending : NormalBlending}
        sizeAttenuation
      />
    </points>
  );
}
