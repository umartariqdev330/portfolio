"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, BookmarkCheck, Check, Compass, Download, MapPin, Navigation } from "lucide-react";
import { personal } from "@/data/personal";
import { locations, quickSections, type LocationId } from "./locations";
import { tours } from "./exploration-preferences";
import type { KnowledgeRecord } from "./exploration-knowledge";
import type { StationRegistry } from "./exploration-types";
import styles from "./exploration-guidebook.module.css";

export type VisitorJourney = "recruiter" | "client" | "research";
export const visitorJourneys = ["recruiter", "client", "research"] as const;
const intentions = {
  recruiter: {
    label: "Recruiter", summary: "Engineering experience, technical skills, and selected work.",
    recommended: ["experience", "skills", "projects", "contact"],
    exhibits: [["experience", "career-timeline", "Career timeline"], ["skills", "architecture-builder", "Architecture builder"]],
  },
  client: {
    label: "Potential client", summary: "Voice AI, retrieval, automation, and deployed software.",
    recommended: ["projects", "experience", "contact"],
    exhibits: [["projects", "voice-agents", "Voice AI studio"], ["projects", "software-systems", "Production APIs"]],
  },
  research: {
    label: "Researcher", summary: "Papers, research methods, and academic work.",
    recommended: ["research", "learning", "contact"],
    exhibits: [["research", "research-methodology", "Research methodology"], ["learning", "academic-journey", "Academic archive"]],
  },
} as const satisfies Record<VisitorJourney, { label: string; summary: string; recommended: readonly LocationId[]; exhibits: readonly (readonly [LocationId, string, string])[] }>;

const places = Object.fromEntries(locations.map((place) => [place.id, place])) as Record<LocationId, (typeof locations)[number]>;

export function VisitorDirectory({ journey, choose, navigate, read, startTour, available, resume }: {
  journey: VisitorJourney | null;
  choose: (journey: VisitorJourney | null) => void;
  navigate: (id: LocationId) => void;
  read: (id: LocationId, exhibit?: string) => void;
  startTour: (id: VisitorJourney) => void;
  available: boolean;
  resume: boolean;
}) {
  const recommendations: readonly LocationId[] = journey ? intentions[journey].recommended : locations.map(({ id }) => id);
  return (
    <div className={styles.guidebook}>
      <section aria-label="Visitor purpose">
        <p className={styles.introduction}>Where would you like to begin?</p>
        <div className={styles.intentions}>
          {visitorJourneys.map((id) => (
            <button key={id} type="button" aria-pressed={journey === id} onClick={() => choose(id)}>
              <strong>{intentions[id].label}</strong>
              <small>{intentions[id].summary}</small>
            </button>
          ))}
          <button type="button" aria-pressed={journey === null} onClick={() => choose(null)}>
            <strong>Explore freely</strong><small>Open the full campus directory.</small>
          </button>
        </div>
      </section>
      <section aria-label={journey ? "Recommended stops" : "Campus directory"}>
        <div className={styles.sectionHeader}>
          <h3>{journey ? "Recommended stops" : "Campus directory"}</h3>
          {journey && (
            <button className={styles.action} type="button" onClick={() => startTour(journey)} disabled={!available}>
              <Compass size={16} aria-hidden /> Start {tours[journey].name.toLowerCase()}
            </button>
          )}
        </div>
        <ol className={styles.directory}>
          {recommendations.map((id) => (
            <li key={id}>
              <div><strong>{places[id].name}</strong><small>{places[id].description}</small></div>
              <div className={styles.actions}>
                <button className={styles.action} type="button" onClick={() => read(id)} aria-label={`Read about ${places[id].name}`}>
                  Open <ArrowUpRight size={14} aria-hidden />
                </button>
                {available && (
                  <button className={styles.action} type="button" onClick={() => navigate(id)} aria-label={`Walk to ${places[id].name}`}>
                    <Navigation size={14} aria-hidden /> Walk
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
      {journey && <div className={styles.actions} aria-label="Suggested exhibits">
        {intentions[journey].exhibits.map(([id, exhibit, title]) => (
          <button key={exhibit} type="button" className={styles.action} onClick={() => read(id, exhibit)}>
            {title} <ArrowUpRight size={14} aria-hidden />
          </button>
        ))}
      </div>}
      <div className={styles.actions}>
        <Link className={styles.action} href="/resume">View résumé <ArrowUpRight size={14} aria-hidden /></Link>
        {resume && <a className={styles.action} href={personal.resumePath} download>Download résumé <Download size={14} aria-hidden /></a>}
        <button className={styles.action} type="button" onClick={() => read("contact")}>Contact <ArrowUpRight size={14} aria-hidden /></button>
        <a className={styles.action} href={personal.github}>GitHub <ArrowUpRight size={14} aria-hidden /></a>
        <a className={styles.action} href={personal.linkedin}>LinkedIn <ArrowUpRight size={14} aria-hidden /></a>
      </div>
    </div>
  );
}

export function KnowledgeMap({ records, read }: {
  records: readonly KnowledgeRecord[];
  read: (id: LocationId, exhibit?: string) => void;
}) {
  const filterId = useId();
  const allTopics = [...new Set(records.flatMap(({ topics }) => topics))].sort((a, b) => a.localeCompare(b));
  const firstTopic = allTopics.includes("RAG") ? "RAG" : (allTopics[0] ?? "");
  const [topic, setTopic] = useState(firstTopic);
  const matches = records.filter(({ topics }) => topics.includes(topic));
  const matchesAt = (id: LocationId) => matches.filter(({ location }) => location === id);
  return (
    <div className={styles.guidebook}>
      <p className={styles.introduction}>Follow a technology, research area, or institution across Umar’s work.</p>
      <div className={styles.topicPicker}>
        <label htmlFor={filterId}>Choose a connection</label>
        <select id={filterId} value={topic} onChange={(event) => setTopic(event.currentTarget.value)}>
          {allTopics.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className={styles.topicHub} aria-hidden="true"><span>{topic}</span><ArrowDown size={17} /></div>
      <p className={styles.matchCount} role="status">{matches.length} {matches.length === 1 ? "connection" : "connections"} for {topic}</p>
      <div className={styles.connections}>
        {(["projects", "research", "experience", "learning"] as const).map((id) => {
          const group = matchesAt(id);
          if (!group.length) return null;
          return (
            <section key={id} className={styles.connection}>
              <h3>{places[id].section}</h3>
              {group.map((item) => (
                <details key={item.id} className={styles.record} open>
                  <summary>{item.title}</summary>
                  <p>{item.detail}</p>
                  <div className={styles.topicLinks} aria-label={`Other connections for ${item.title}`}>
                    {item.topics.filter((name) => name !== topic).map((name) => (
                      <button type="button" key={name} onClick={() => {
                        setTopic(name);
                        document.getElementById(filterId)?.focus();
                      }}>{name}</button>
                    ))}
                  </div>
                  <div className={styles.actions}>
                    {item.exhibit && <button className={styles.action} type="button" onClick={() => read(id, item.exhibit)}>Open exhibit <ArrowUpRight size={14} aria-hidden /></button>}
                    {item.href && <Link className={styles.action} prefetch={false} href={item.href}>View source <ArrowUpRight size={14} aria-hidden /></Link>}
                  </div>
                </details>
              ))}
            </section>
          );
        })}
      </div>
      <Link className={styles.action} href="/portfolio#skills">Browse all skills in Quick Portfolio <ArrowUpRight size={14} aria-hidden /></Link>
    </div>
  );
}

export function CampusPassport({ stations, visited, discovered, read }: {
  stations: StationRegistry;
  visited: readonly LocationId[];
  discovered: readonly string[];
  read: (id: LocationId, exhibit?: string) => void;
}) {
  return (
    <div className={styles.guidebook}>
      <p className={styles.introduction}>Your visits and opened exhibits are saved on this device.</p>
      <ol className={styles.passport}>
        {locations.map(({ id, name }) => {
          const entries = stations[id].filter((station) => discovered.includes(station.id));
          return (
            <li key={id}>
              <div className={styles.passportHeading}>
                {visited.includes(id) ? <Check size={18} aria-hidden /> : <MapPin size={18} aria-hidden />}
                <div><h3>{name}</h3><small>{visited.includes(id) ? "Visited" : "Ready to visit"}</small></div>
                <Link className={styles.action} href={`/portfolio#${quickSections[id]}`} prefetch={false}>Read <ArrowUpRight size={14} aria-hidden /></Link>
              </div>
              {entries.length > 0 && <ul className={styles.entries} aria-label={`Opened exhibits in ${name}`}>
                {entries.map((station) => <li key={station.id}>
                  <button className={styles.action} type="button" onClick={() => read(id, station.id)}>
                    <BookmarkCheck size={14} aria-hidden /> {station.sign ?? station.title}
                  </button>
                </li>)}
              </ul>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
