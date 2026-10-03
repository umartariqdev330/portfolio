"use client";

import { LabeledGraph } from "@/components/three/labeled-graph";
import { SceneCanvas } from "@/components/three/scene-canvas";
import type { SceneProps } from "@/components/three/utils";
import { technologyGraph } from "@/data/ecosystem";

/** Skills: technologies orbiting the central discipline; the skills filter highlights a category. */
export default function TechnologyConstellation(props: SceneProps) {
  return (
    <SceneCanvas {...props} interactive cameraZ={5.6}>
      <LabeledGraph
        graph={technologyGraph}
        highlight={props.highlight}
        animate={!props.reducedMotion}
        radius={2.3}
      />
    </SceneCanvas>
  );
}
