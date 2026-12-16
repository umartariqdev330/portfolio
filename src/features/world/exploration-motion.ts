export type Point = { x: number; z: number };
export type Boundary = { minX: number; maxX: number; minZ: number; maxZ: number };
export type Collider = Boundary & { height?: number; bottom?: number };
export type Actor = Point & { y: number; vx: number; vz: number; vy: number; heading: number };
export type Input = { strafe: number; forward: number; run: boolean; speed?: number };

const radius = 0.32;
const stepHeight = 0.44;

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const damp = (from: number, to: number, strength: number, time: number) =>
  to + (from - to) * Math.exp(-strength * time);

export function angleDelta(from: number, to: number) {
  const angle = to - from;
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function moveActor(
  actor: Actor,
  input: Input,
  yaw: number,
  time: number,
  bounds: Boundary,
  solids: readonly Collider[],
  floor: (x: number, z: number) => number,
) {
  const scale = Math.max(1, Math.hypot(input.strafe, input.forward));
  const speed = (input.speed ?? (input.run ? 5.4 : 2.75)) / scale;
  const x = (input.strafe * Math.cos(yaw) + input.forward * Math.sin(yaw)) * speed;
  const z = (input.strafe * Math.sin(yaw) - input.forward * Math.cos(yaw)) * speed;
  const response = x || z ? 14 : 19;
  actor.vx = damp(actor.vx, x, response, time);
  actor.vz = damp(actor.vz, z, response, time);
  if (Math.abs(actor.vx) < 0.008) actor.vx = 0;
  if (Math.abs(actor.vz) < 0.008) actor.vz = 0;
  const startX = actor.x;
  const startZ = actor.z;
  const slices = Math.max(1, Math.ceil((Math.hypot(actor.vx, actor.vz) * time) / 0.13));

  function canStep(nextX: number, nextZ: number) {
    if (floor(nextX, nextZ) > actor.y + stepHeight) return false;
    return !solids.some((solid) => {
      if (solid.height !== undefined && actor.y > solid.height + 0.04) return false;
      const dx = nextX - clamp(nextX, solid.minX, solid.maxX);
      const dz = nextZ - clamp(nextZ, solid.minZ, solid.maxZ);
      return dx * dx + dz * dz < radius * radius;
    });
  }

  for (let i = 0; i < slices; i++) {
    const nextX = clamp(
      actor.x + (actor.vx * time) / slices,
      bounds.minX + radius,
      bounds.maxX - radius,
    );
    const nextZ = clamp(
      actor.z + (actor.vz * time) / slices,
      bounds.minZ + radius,
      bounds.maxZ - radius,
    );
    if (canStep(nextX, actor.z)) actor.x = nextX;
    if (canStep(actor.x, nextZ)) actor.z = nextZ;
  }

  const ground = floor(actor.x, actor.z);
  actor.vy -= 14 * time;
  actor.y += actor.vy * time;
  if (actor.y <= ground) {
    actor.y = ground;
    actor.vy = 0;
  }
  const dx = actor.x - startX;
  const dz = actor.z - startZ;
  const pace = Math.hypot(dx, dz) / time;
  if (pace > 0.04) {
    actor.heading += angleDelta(actor.heading, Math.atan2(dx, -dz)) * (1 - Math.exp(-15 * time));
  }
  return pace;
}

/** Earliest segment intersection with simplified world and interior geometry. */
export function cameraClearance(
  start: Point & { y: number },
  end: Point & { y: number },
  solids: readonly Collider[],
) {
  let clearance = 1;
  for (const solid of solids) {
    // A small clearance around obstacles accounts for the camera's near plane.
    const px = start.x,
      pz = start.z;
    const minX = solid.minX - 0.18,
      maxX = solid.maxX + 0.18;
    const minZ = solid.minZ - 0.18,
      maxZ = solid.maxZ + 0.18;
    const dx = end.x - px,
      dz = end.z - pz;
    if (Math.abs(dx) < 0.001 && (px < minX || px > maxX)) continue;
    if (Math.abs(dz) < 0.001 && (pz < minZ || pz > maxZ)) continue;
    const tx = Math.abs(dx) < 0.001 ? [-Infinity, Infinity] : [(minX - px) / dx, (maxX - px) / dx];
    const tz = Math.abs(dz) < 0.001 ? [-Infinity, Infinity] : [(minZ - pz) / dz, (maxZ - pz) / dz];
    let enter = Math.max(0, Math.min(...tx), Math.min(...tz));
    let leave = Math.min(1, Math.max(...tx), Math.max(...tz));
    if (solid.bottom !== undefined) {
      const low = solid.bottom - .18, high = (solid.height ?? Infinity) + .18;
      const dy = end.y - start.y;
      if (Math.abs(dy) < .001) {
        if (start.y < low || start.y > high) continue;
      } else {
        const t1 = (low - start.y) / dy, t2 = (high - start.y) / dy;
        enter = Math.max(enter, Math.min(t1, t2));
        leave = Math.min(leave, Math.max(t1, t2));
      }
    }
    if (enter >= leave || leave <= 0 || enter >= clearance) continue;
    if (solid.bottom === undefined && solid.height !== undefined && start.y + (end.y - start.y) * enter > solid.height + 0.22)
      continue;
    clearance = enter;
  }
  return clamp(clearance - (clearance < 1 ? 0.025 : 0), 0.065, 1);
}
