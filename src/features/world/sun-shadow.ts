import type { DirectionalLight, WebGLRenderer } from "three";

export function setSunShadow(renderer: WebGLRenderer, sun: DirectionalLight, size: number | null) {
  const enabled = size !== null;
  // Three refreshes cached lighting programs when the number of shadow casters changes.
  sun.castShadow = enabled;
  renderer.shadowMap.enabled = enabled;
  if (size === null) return;

  const shadow = sun.shadow;
  if (shadow.mapSize.x !== size || shadow.mapSize.y !== size) {
    shadow.map?.dispose();
    shadow.map = null;
    shadow.mapSize.set(size, size);
  }
  renderer.shadowMap.needsUpdate = true;
}
