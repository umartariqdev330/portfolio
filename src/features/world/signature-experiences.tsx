"use client";

import { useId, useState, type CSSProperties } from "react";
import { ArrowRight, PhoneCall, PhoneOff } from "lucide-react";
import { workshopBlueprints } from "./signature-workflows";
import styles from "./location-content.module.css";

const waveform = [16, 29, 44, 22, 51, 70, 90, 51, 37, 63, 79, 95, 61, 38, 66, 86, 50, 36, 63, 49, 35, 26, 17, 12];
const callStages = [
  { label: "Caller request", line: "Caller · Where can I see the research work?" },
  { label: "Agent routing", line: "Example routing · Identify the request as research and consult the campus directory." },
  { label: "Agent response", line: "Agent · The Research Lab has the publication exhibits and an interactive methodology wall." },
];

export function VoiceStudio() {
  const [stage, setStage] = useState<number | null>(null);
  const transcriptId = useId();
  const active = stage === null ? null : callStages[stage];

  return (
    <section className={styles.voiceConsole} aria-label="Voice studio">
      <div className={styles.consoleTop}>
        <h3>Voice studio</h3>
        <span>Illustrative call trace</span>
      </div>
      <div className={styles.waveform} aria-hidden="true" data-active={stage !== null}>
        {waveform.map((height, index) => (
          <span key={index} style={{ "--wave-height": `${height}%`, opacity: stage === null ? 0.45 : 1 - ((stage + index) % 3) * 0.16 } as CSSProperties} />
        ))}
      </div>
      <p className={styles.transcript} id={transcriptId} aria-live="polite">
        {active?.line ?? "Start the example to read a scripted call transcript."}
      </p>
      <div role="group" aria-label="Call trace controls" className={styles.callControls}>
        <button type="button" onClick={() => setStage(stage === null ? 0 : null)} aria-controls={transcriptId}>
          {stage === null ? <><PhoneCall aria-hidden /> Start example call</> : <><PhoneOff aria-hidden /> End example</>}
        </button>
        {stage !== null && callStages.map(({ label }, index) => (
          <button type="button" key={label} aria-pressed={stage === index} onClick={() => setStage(index)} aria-controls={transcriptId}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

export function WorkshopBuilder() {
  const [blueprint, setBlueprint] = useState(0);
  const [component, setComponent] = useState(0);
  const detailId = useId();
  const { stages } = workshopBlueprints[blueprint];

  return (
    <section className={styles.builder} aria-label="Architecture builder">
      <fieldset className={styles.builderModes}>
        <legend>Illustrative architecture</legend>
        {workshopBlueprints.map(({ label, id }, index) => (
          <button type="button" key={id} aria-pressed={blueprint === index} onClick={() => {
            setBlueprint(index);
            setComponent(0);
          }}>
            {label}
          </button>
        ))}
      </fieldset>
      <ol className={styles.builderStages} aria-label="Application components">
        {stages.map(([label], index) => (
          <li key={label}>
            <button type="button" aria-controls={detailId} aria-pressed={index === component} onClick={() => setComponent(index)}>
              {label}
            </button>
            {index < stages.length - 1 && <ArrowRight aria-hidden />}
          </li>
        ))}
      </ol>
      <div className={styles.builderDetail} id={detailId} aria-live="polite">
        <h3>{stages[component][0]}</h3>
        <p>{stages[component][1]}</p>
      </div>
    </section>
  );
}
