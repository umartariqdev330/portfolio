"use client";

import { ParticleField } from "@/components/three/particle-field";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { density, type SceneProps } from "@/components/three/utils";

/** Contact: a slow orbital particle field — ambience only, no interaction. */
export default function ContactScene(props: SceneProps) {
  const count = Math.round(220 * density[props.quality]);
  return (
    <SceneCanvas {...props} cameraZ={9}>
      <group rotation={[0.45, 0, 0.12]}>
        <ParticleField
          count={count}
          shape="ring"
          spread={[7, 1.2, 0]}
          speed={0.04}
          size={0.09}
          seed={11}
          accent
        />
        <ParticleField count={Math.round(count / 3)} spread={[16, 9, 6]} speed={0.01} seed={3} />
      </group>
    </SceneCanvas>
  );
}
