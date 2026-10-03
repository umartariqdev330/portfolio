"use client";

import { LabeledGraph } from "@/components/three/labeled-graph";
import { SceneCanvas } from "@/components/three/scene-canvas";
import type { SceneProps } from "@/components/three/utils";
import { expertiseGraph } from "@/data/ecosystem";

/** Expertise: Umar's technical ecosystem as a connected 3D network. */
export default function ExpertiseScene(props: SceneProps) {
  return (
    <SceneCanvas {...props} interactive cameraZ={5.2}>
      <LabeledGraph graph={expertiseGraph} animate={!props.reducedMotion} radius={2} />
    </SceneCanvas>
  );
}
