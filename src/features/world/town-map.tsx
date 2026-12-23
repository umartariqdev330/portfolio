"use client";

import { useId, useState, type Ref } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Maximize2, Minus, Plus } from "lucide-react";
import type { LocationId } from "./locations";
import type { RouteUpdate } from "./exploration-types";
import { townBuildingFootprint, townBuildings } from "./town-buildings";
import { lakeShape, townDistricts, townRoads, type TownDistrict } from "./town-map-data";
import { professionalDestinations, townDestinations, type WorldDestinationId } from "./town-destinations";
import styles from "./exploration.module.css";

const colors = Object.fromEntries(townDistricts.map(({ id, color }) => [id, color]));
const home = { x: 0, z: -9 };
const lake = Array.from({ length: 68 }, (_, index) => {
  const angle = index * Math.PI / 34;
  const dx = Math.cos(angle) * lakeShape.rx;
  return `${lakeShape.x + dx},${lakeShape.z + Math.sin(angle) * lakeShape.rz + Math.sin(dx / 13) * 1.1}`;
}).join(" ");

export function TownMap({ marker, selected, route, visited, choose, district, seen = [], playerVisible = true }: {
  marker?: Ref<SVGGElement>;
  selected: WorldDestinationId | null;
  route: RouteUpdate;
  visited: readonly LocationId[];
  choose?: (id: WorldDestinationId) => void;
  district?: TownDistrict;
  seen?: readonly TownDistrict[];
  playerVisible?: boolean;
}) {
  const clip = `town-map-clip${useId().replace(/[^\w-]/g, "")}`;
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState(home);
  const width = 207 / zoom, height = 161 / zoom;
  const track = route.points.map(({ x, z }) => `${x.toFixed(2)},${z.toFixed(2)}`).join(" ");
  function pan(dx: number, dz: number) {
    setCenter(({ x, z }) => ({
      x: Math.max(-107 + width / 2, Math.min(107 - width / 2, x + dx)),
      z: Math.max(-92 + height / 2, Math.min(75 - height / 2, z + dz)),
    }));
  }
  function changeZoom(next: number) {
    setZoom(Math.max(1, Math.min(3, next)));
    if (next <= 1) setCenter(home);
  }

  const art = (
      <svg viewBox={`${center.x - width / 2} ${center.z - height / 2} ${width} ${height}`}
        className={styles.mapArt} role={choose ? "group" : "presentation"}
        aria-label={choose ? "World map landmarks" : undefined}>
        <rect x={-110} y={-96} width={220} height={174} rx={7} fill="#dce2c9" />
        <rect x={-100} y={-86} width={200} height={154} rx={4} fill="#cbd4b6" stroke="#a8ba9f" />
        <clipPath id={clip}><rect x={-100} y={-86} width={200} height={154} rx={4} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          <path d="M47-86H100V-49L84-50 77-54 60-46 43-54Z" fill="#aabda4" />
          <path d="M48-83 62-74 81-82 97-73M55-89 64-80 80-87 106-79M59-64 70-65 86-72 100-66" fill="none" stroke="#9aaf96" strokeWidth="1.25" />
        </g>
        <polygon points={lake} fill="#80a9a2" stroke="#f2e7c9" strokeWidth="1.1" />
        <path d="M-36-20H34V21H-35V-20M-35-7.4H35M-14.3-7.4V21M11.5-7.4V21M4 21V33" stroke="#f0e8cd" strokeWidth="3.2" fill="none" />
        <path d="M-11 0h17q5 0 4 3l-6 2h-13q-5-2-2-5Z" fill="#80a9a2" />
        <path d="M-36 37H35" stroke="#888f85" strokeWidth="6" strokeLinecap="round" />
        {townRoads.map((item) => {
          const line = item.points.map(({ x, z }) => `${x},${z}`).join(" ");
          const street = item.kind === "street";
          return <g key={item.id} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={line} stroke={street ? "#eae2c9" : "#d1bea1"} strokeWidth={item.width + (street ? 2.2 : .7)} />
            <polyline points={line} stroke={street ? "#858f85" : item.kind === "trail" ? "#bca175" : "#f0e5ca"} strokeWidth={item.width} />
          </g>;
        })}
        {townBuildings.map((building) => {
          const base = townBuildingFootprint(building);
          return <rect key={building.id} x={base.minX} y={base.minZ} width={base.maxX - base.minX} height={base.maxZ - base.minZ} rx={.8} fill={colors[building.district]} stroke="#e6e4d2" strokeWidth=".65" />;
        })}
        <rect x={51} y={43} width={12} height={14} rx="1.2" fill="#b79175" />
        <rect x={70} y={43} width={18} height={16} rx="1.1" fill="#8ca37b" stroke="#e3e3ca" />
        {townDistricts.map(({ id, label, x, z }) => (
          <text key={id} x={x} y={z} textAnchor="middle" fontSize={choose ? 4.4 : 3.1} fontWeight="780" fill="#283d33" paintOrder="stroke" stroke="#e5e9d5" strokeWidth="1.05" opacity={district && id !== district ? .45 : 1}>
            {label}{choose && seen.includes(id) ? " ✓" : ""}
          </text>
        ))}
        {track && <g fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points={track} stroke="#fbf8e8" strokeWidth="2.5" />
          <polyline points={track} stroke="#315c41" strokeWidth="1.27" strokeDasharray={route.status === "marked" ? "2.6 1.2" : undefined} />
        </g>}
        {[...professionalDestinations, ...(choose ? townDestinations : townDestinations.filter(({ kind }) => kind === "activity"))]
          .filter((destination) => !district || destination.district === district)
          .map(({ id, x, z, name, kind }) => {
            const campus = professionalDestinations.find((destination) => destination.id === id);
            const active = id === selected;
            const radius = active ? 3.8 : kind === "portfolio" ? 2.9 : 2.35;
            return <g key={id} role={choose ? "button" : undefined} tabIndex={choose ? 0 : undefined}
              aria-label={choose ? `Mark ${name}` : undefined} transform={`translate(${x} ${z})`} data-selected={active || undefined}
              onClick={choose ? () => choose(id) : undefined} onKeyDown={choose ? (event) => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(id); }
              } : undefined}>
              {choose && <title>{name}</title>}
              {kind === "shuttle" ? <rect x={-radius} y={-radius} width={radius * 2} height={radius * 2} rx=".65" fill="#527579" stroke="#fff2dc" strokeWidth=".7" />
                : kind === "bicycle" ? <path d={`M0 ${-radius} ${radius} 0 0 ${radius} ${-radius} 0Z`} fill="#426b52" stroke="#fff2dc" strokeWidth=".7" />
                  : <circle r={radius} fill={campus?.color ?? (kind === "activity" ? "#895d49" : "#577160")} stroke={active ? "#18392e" : "#fff2dc"} strokeWidth={active ? 1.5 : .8} />}
              {campus && visited.includes(campus.id) && <path d="M-1.5 0-.4 1.2 1.5-1.3" fill="none" stroke="#fff8e5" strokeWidth=".62" />}
            </g>;
          })}
        <g ref={marker} transform="translate(3.9 28)" visibility={playerVisible ? undefined : "hidden"} className={styles.playerArrow}>
          <circle r="3.5" fill="#fff9e4" stroke="#223b2b" strokeWidth=".66" />
          <path d="M0-2.65 2 1.9 0 1.02-2 1.9Z" fill="#284c37" />
        </g>
        <text x="-93" y="-78" textAnchor="middle" fontSize="4.8" fontWeight="790" fill="#324a3b" aria-hidden="true">N</text>
      </svg>
  );
  if (!choose) return art;

  return (
    <div className={styles.townMapFrame}>
      {art}
      <div className={styles.townMapControls} aria-label="Map framing">
        <button type="button" onClick={() => changeZoom(zoom - .5)} aria-label="Zoom out" disabled={zoom <= 1}><Minus size={16} /></button>
        <button type="button" onClick={() => changeZoom(zoom + .5)} aria-label="Zoom in" disabled={zoom >= 3}><Plus size={16} /></button>
        <button type="button" onClick={() => changeZoom(1)} aria-label="Full world map"><Maximize2 size={15} /></button>
        {zoom > 1 && <>
          <button type="button" aria-label="Pan west" onClick={() => pan(-10, 0)}><ArrowLeft size={16} /></button>
          <button type="button" aria-label="Pan east" onClick={() => pan(10, 0)}><ArrowRight size={16} /></button>
          <button type="button" aria-label="Pan north" onClick={() => pan(0, -10)}><ArrowUp size={16} /></button>
          <button type="button" aria-label="Pan south" onClick={() => pan(0, 10)}><ArrowDown size={16} /></button>
        </>}
      </div>
    </div>
  );
}
