import type { Boundary, Collider, Point } from "./exploration-motion";

const stepLimit = 0.44;
const playerRadius = 0.32;
const routeRadius = 0.51;
const gridStep = 0.46;
const sampleStep = 0.13;
const bucketSize = 4;

type Floor = (x: number, z: number) => number;
type Candidate = { index: number; cost: number; score: number };

class Frontier {
  private readonly entries: Candidate[] = [];

  push(candidate: Candidate) {
    const entries = this.entries;
    let index = entries.length;
    entries.push(candidate);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (entries[parent].score <= candidate.score) break;
      entries[index] = entries[parent];
      index = parent;
    }
    entries[index] = candidate;
  }

  pop() {
    const entries = this.entries;
    const first = entries[0];
    const last = entries.pop();
    if (!entries.length || !last) return first;
    let index = 0;
    while (index * 2 + 1 < entries.length) {
      const left = index * 2 + 1;
      const right = left + 1;
      const child =
        right < entries.length && entries[right].score < entries[left].score ? right : left;
      if (entries[child].score >= last.score) break;
      entries[index] = entries[child];
      index = child;
    }
    entries[index] = last;
    return first;
  }
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function makeWalkability(bounds: Boundary, solids: readonly Collider[]) {
  const columnCount = Math.ceil((bounds.maxX - bounds.minX) / bucketSize) + 1;
  const bucketX = (x: number) => Math.floor((x - bounds.minX) / bucketSize);
  const bucketZ = (z: number) => Math.floor((z - bounds.minZ) / bucketSize);
  const buckets = new Map<number, Collider[]>();

  for (const solid of solids) {
    const minX = Math.max(0, bucketX(solid.minX - routeRadius));
    const maxX = Math.min(columnCount - 1, bucketX(solid.maxX + routeRadius));
    const minZ = Math.max(0, bucketZ(solid.minZ - routeRadius));
    const maxZ = Math.min(bucketZ(bounds.maxZ), bucketZ(solid.maxZ + routeRadius));
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const index = z * columnCount + x;
        const bucket = buckets.get(index);
        if (bucket) bucket.push(solid);
        else buckets.set(index, [solid]);
      }
    }
  }

  return function walkable(x: number, z: number, y: number, radius: number) {
    if (
      !Number.isFinite(y) ||
      x < bounds.minX + radius ||
      x > bounds.maxX - radius ||
      z < bounds.minZ + radius ||
      z > bounds.maxZ - radius
    )
      return false;

    const bucket = buckets.get(bucketZ(z) * columnCount + bucketX(x));
    return !bucket?.some((solid) => {
      if (solid.height !== undefined && y > solid.height + 0.04) return false;
      const dx = Math.max(solid.minX - x, 0, x - solid.maxX);
      const dz = Math.max(solid.minZ - z, 0, z - solid.maxZ);
      return dx * dx + dz * dz < radius * radius;
    });
  };
}

/** A route omits the current position and ends at the chosen destination. */
export function findWalkingRoute(
  start: Point,
  destination: Point,
  bounds: Boundary,
  solids: readonly Collider[],
  floor: Floor,
): Point[] | null {
  if (![start.x, start.z, destination.x, destination.z].every(Number.isFinite)) return null;

  const walkable = makeWalkability(bounds, solids);
  if (
    !walkable(start.x, start.z, floor(start.x, start.z), playerRadius) ||
    !walkable(destination.x, destination.z, floor(destination.x, destination.z), playerRadius)
  )
    return null;

  const startRadius = walkable(start.x, start.z, floor(start.x, start.z), routeRadius)
    ? routeRadius
    : playerRadius;
  const endRadius = walkable(
    destination.x,
    destination.z,
    floor(destination.x, destination.z),
    routeRadius,
  )
    ? routeRadius
    : playerRadius;

  function clearSegment(from: Point, to: Point, fromRadius = routeRadius, toRadius = routeRadius) {
    if (from.x === to.x && from.z === to.z) return true;
    const length = distance(from, to);
    const samples = Math.ceil(length / sampleStep);
    const dx = (to.x - from.x) / samples;
    const dz = (to.z - from.z) / samples;
    let previousHeight = floor(from.x, from.z);

    for (let sample = 1; sample <= samples; sample++) {
      const x = from.x + dx * sample;
      const z = from.z + dz * sample;
      const y = floor(x, z);
      // Start and end points can be next to furniture. Widen the clearance
      // as the route moves away from an endpoint to account for eased turns.
      const radius = Math.min(
        routeRadius,
        fromRadius + (sample / samples) * length,
        toRadius + (1 - sample / samples) * length,
      );
      if (Math.abs(y - previousHeight) > stepLimit || !walkable(x, z, y, radius)) return false;
      previousHeight = y;
    }

    return true;
  }

  if (clearSegment(start, destination, startRadius, endRadius)) return [destination];

  const cols = Math.floor((bounds.maxX - bounds.minX) / gridStep) + 1;
  const rows = Math.floor((bounds.maxZ - bounds.minZ) / gridStep) + 1;
  const total = cols * rows;
  const state = new Int8Array(total);
  const costs = new Float64Array(total).fill(Infinity);
  const previous = new Int32Array(total).fill(-1);
  const frontier = new Frontier();
  const cell = (column: number, row: number) => ({
    x: bounds.minX + column * gridStep,
    z: bounds.minZ + row * gridStep,
  });
  function canUse(index: number, point: Point) {
    if (state[index] === 0) {
      state[index] = walkable(point.x, point.z, floor(point.x, point.z), routeRadius) ? 1 : -1;
    }
    return state[index] === 1;
  }

  const startColumn = Math.round((start.x - bounds.minX) / gridStep);
  const startRow = Math.round((start.z - bounds.minZ) / gridStep);
  for (let row = Math.max(0, startRow - 2); row <= Math.min(rows - 1, startRow + 2); row++) {
    for (
      let column = Math.max(0, startColumn - 2);
      column <= Math.min(cols - 1, startColumn + 2);
      column++
    ) {
      const index = row * cols + column;
      const point = cell(column, row);
      if (!canUse(index, point) || !clearSegment(start, point, startRadius)) continue;
      const cost = distance(start, point);
      costs[index] = cost;
      frontier.push({ index, cost, score: cost + distance(point, destination) });
    }
  }

  let entry: Candidate | undefined;
  let finish = -1;
  while ((entry = frontier.pop())) {
    const { index, cost } = entry;
    if (cost > costs[index] || state[index] === 2) continue;
    state[index] = 2;
    const row = Math.floor(index / cols);
    const column = index % cols;
    const point = cell(column, row);
    if (
      distance(point, destination) <= gridStep * 2 &&
      clearSegment(point, destination, routeRadius, endRadius)
    ) {
      finish = index;
      break;
    }

    for (let nextRow = Math.max(0, row - 1); nextRow <= Math.min(rows - 1, row + 1); nextRow++) {
      for (
        let nextColumn = Math.max(0, column - 1);
        nextColumn <= Math.min(cols - 1, column + 1);
        nextColumn++
      ) {
        const next = nextRow * cols + nextColumn;
        const target = cell(nextColumn, nextRow);
        const candidate = cost + distance(point, target);
        if (candidate >= costs[next] || !canUse(next, target) || !clearSegment(point, target))
          continue;
        previous[next] = index;
        costs[next] = candidate;
        frontier.push({
          index: next,
          cost: candidate,
          score: candidate + distance(target, destination),
        });
      }
    }
  }

  if (finish < 0) return null;

  const points = [destination];
  for (let index = finish; index >= 0; index = previous[index]) {
    points.push(cell(index % cols, Math.floor(index / cols)));
  }
  points.push(start);
  points.reverse();

  // Remove redundant grid turns only if a clear segment can replace all of them.
  const route: Point[] = [];
  for (let from = 0; from < points.length - 1;) {
    let to = points.length - 1;
    while (
      to > from + 1 &&
      !clearSegment(
        points[from],
        points[to],
        from === 0 ? startRadius : routeRadius,
        to === points.length - 1 ? endRadius : routeRadius,
      )
    )
      to--;
    route.push(points[to]);
    from = to;
  }

  return route;
}
