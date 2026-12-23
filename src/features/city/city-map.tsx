import { useId } from "react";
import { beach, court, crossings, games, landmarks, lane, park, parkour, pier, pitch, plazas, pond, pool, roads, shoreZ, sidewalks, towers, world, type Rect } from "./layout";

const r = (rect: Rect) => ({ x: rect.minX, y: rect.minZ, width: rect.maxX - rect.minX, height: rect.maxZ - rect.minZ });

export type MapTarget = { id: string; label: string; x: number; z: number; heading: number; kind: "building" | "game"; color: string };

/** Fast-travel destinations: just outside each door, facing it, and at each game. */
export const mapTargets: MapTarget[] = [
  ...landmarks.map((l) => ({
    id: l.id,
    label: l.name,
    x: l.door.x - Math.sin(l.door.heading) * 3.5,
    z: l.door.z + Math.cos(l.door.heading) * 3.5,
    heading: l.door.heading,
    kind: "building" as const,
    color: l.accent,
  })),
  ...games.map((g) => ({
    id: g.id,
    label: g.name,
    x: g.x,
    z: g.z,
    heading: g.id === "football" || g.id === "basketball" ? 0 : Math.PI / 2,
    kind: "game" as const,
    color: "#ffcf7a",
  })),
  { id: "beach", label: "Sunset Beach", x: -80, z: 80.5, heading: Math.PI, kind: "game", color: "#ffb347" },
];

/** The city drawn from the same layout as the 3D world, north up. */
export function CityMap({
  player,
  labels = false,
  onPick,
  className,
}: {
  player: { x: number; z: number; heading: number };
  labels?: boolean;
  onPick?: (target: MapTarget) => void;
  className?: string;
}) {
  const clip = `city-map-${useId().replace(/[^\w-]/g, "")}`;
  const view = { x: world.minX - 4, y: world.minZ - 4, w: world.maxX - world.minX + 8, h: world.maxZ - world.minZ + 8 };
  return (
    <svg className={className} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role={onPick ? "group" : "img"} aria-label="City map">
      <defs>
        <clipPath id={clip}>
          <rect x={view.x} y={view.y} width={view.w} height={view.h} rx={8} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="#5f7d4c" />
        <rect x={view.x} y={shoreZ} width={view.w} height={view.h} fill="#1d5468" />
        <rect x={beach.minX} y={shoreZ} width={beach.maxX - beach.minX} height={10} fill="#e6cf9c" />
        <rect {...r(park)} fill="#4f7340" rx={4} />
        <ellipse cx={pond.x} cy={pond.z} rx={pond.rx} ry={pond.rz} fill="#2a6a80" />
        {plazas.map((p, i) => <rect key={i} {...r(p)} fill="#c9c3b6" />)}
        {sidewalks.map((p, i) => <rect key={i} {...r(p)} fill="#a9a8a2" />)}
        {roads.map((road) => <rect key={road.name} {...r(road)} fill="#3b3f45" />)}
        {crossings.map((c, i) => <rect key={i} {...r(c)} fill="#e9e9e4" opacity={0.55} />)}
        <rect {...r(pier)} fill="#9b7a58" />
        <rect {...r(pool)} fill="#2f7c93" />
        <rect x={pitch.x - pitch.width / 2} y={pitch.z - pitch.length / 2} width={pitch.width} height={pitch.length} fill="#4b9844" />
        <rect x={court.x - court.width / 2} y={court.z - court.length / 2} width={court.width} height={court.length} fill="#2b5d8c" />
        <rect x={lane.startX} y={lane.z - lane.width / 2} width={lane.endX - lane.startX} height={lane.width} fill="#d8ad75" />
        {parkour.map((p, i) => <rect key={i} {...r(p)} fill="#e6edf1" />)}
        {towers.map((t, i) => <rect key={i} {...r(t)} fill="#7c838b" />)}
        {landmarks.map((l) => (
          <rect key={l.id} x={l.x - l.width / 2} y={l.z - l.depth / 2} width={l.width} height={l.depth} fill="#eef1f3" stroke={l.accent} strokeWidth={1.6} />
        ))}
        {labels &&
          mapTargets.map((t) => (
            <g
              key={t.id}
              transform={`translate(${t.x} ${t.z})`}
              role={onPick ? "button" : undefined}
              tabIndex={onPick ? 0 : undefined}
              aria-label={onPick ? `Travel to ${t.label}` : undefined}
              style={{ cursor: onPick ? "pointer" : undefined }}
              onClick={() => onPick?.(t)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onPick?.(t);
                }
              }}
            >
              <circle r={4.2} fill={t.color} stroke="#0c121a" strokeWidth={1.2} />
              <text y={t.id === "learning" || t.id === "projects" ? 12 : -7} textAnchor="middle" fontSize={5.6} fontWeight={650} fill="#fff" stroke="#0c121a" strokeWidth={1.8} paintOrder="stroke">
                {t.label}
              </text>
            </g>
          ))}
        <g transform={`translate(${player.x} ${player.z}) rotate(${(player.heading * 180) / Math.PI})`}>
          <circle r={labels ? 6 : 9} fill="#3fd0ee" opacity={0.25} />
          <path d={labels ? "M0 -5.5 L4 4 L0 2 L-4 4 Z" : "M0 -7 L5 5 L0 2.5 L-5 5 Z"} fill="#fff" stroke="#0c121a" strokeWidth={1.2} />
        </g>
      </g>
    </svg>
  );
}
