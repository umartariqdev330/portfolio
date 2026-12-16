"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { quickSections, type LocationId } from "./locations";

export type CampusPanelAction =
  | { location: LocationId; view?: never }
  | { view: "journey" | "knowledge" | "passport"; location?: never };

export const CampusPanelContext = createContext<((action: CampusPanelAction) => void) | null>(null);

export function CampusPanelButton({ className, children, ...action }: CampusPanelAction & {
  className?: string;
  children: ReactNode;
}) {
  const open = useContext(CampusPanelContext);
  const href = action.location ? `/portfolio#${quickSections[action.location]}` : `/#${action.view}`;
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(action);
      }}
    >
      {children} <ArrowUpRight size={15} aria-hidden />
    </a>
  );
}
