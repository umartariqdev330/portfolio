"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Check, RotateCcw, Trophy, X } from "lucide-react";
import type { Activity, Exhibit } from "./interior-kit";
import styles from "./city.module.css";

const bestKey = "city-activity-best";
function readBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(bestKey) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
function saveBest(id: string, score: number, higherIsBetter = true) {
  const all = readBest();
  const previous = all[id];
  if (previous === undefined || (higherIsBetter ? score > previous : score < previous)) {
    all[id] = score;
    try {
      localStorage.setItem(bestKey, JSON.stringify(all));
    } catch {
      /* storage unavailable */
    }
    return true;
  }
  return false;
}

/** Stable shuffle so the right answer is not always first. */
function shuffle<T>(items: T[], seed: number) {
  const list = items.map((item, i) => ({ item, key: Math.sin(seed * 97.13 + i * 13.7) }));
  return list.sort((a, b) => a.key - b.key).map((e) => e.item);
}

function Quiz({ activity, onDone }: { activity: Extract<Activity, { kind: "quiz" }>; onDone: (summary: string) => void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const question = activity.questions[index];
  const options = useMemo(() => shuffle(question.options.map((text, i) => ({ text, correct: i === question.answer })), index + 3), [question, index]);
  const finished = index >= activity.questions.length - 1 && picked !== null;
  const next = () => {
    if (finished) {
      const best = saveBest(activity.id, score);
      onDone(`${score}/${activity.questions.length}${best ? " · new best" : ""}`);
      return;
    }
    setIndex(index + 1);
    setPicked(null);
  };
  return (
    <div className={styles.quiz}>
      <div className={styles.progress} aria-hidden><span style={{ width: `${((index + (picked !== null ? 1 : 0)) / activity.questions.length) * 100}%` }} /></div>
      <p className={styles.step}>Question {index + 1} of {activity.questions.length} · Score {score}</p>
      <h3>{question.q}</h3>
      <div className={styles.options}>
        {options.map((option, i) => (
          <button
            key={option.text + i}
            type="button"
            disabled={picked !== null}
            data-state={picked === null ? undefined : option.correct ? "right" : picked === i ? "wrong" : undefined}
            onClick={() => {
              setPicked(i);
              if (option.correct) setScore((s) => s + 1);
            }}
          >
            <b>{String.fromCharCode(65 + i)}</b> {option.text}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className={styles.feedback}>
          <p>{options[picked].correct ? "Correct." : "Not quite."} {question.note}</p>
          <button type="button" className={styles.primary} onClick={next} autoFocus>
            {finished ? "See result" : "Next question"}
          </button>
        </div>
      )}
    </div>
  );
}

function Typing({ activity, onDone }: { activity: Extract<Activity, { kind: "typing" }>; onDone: (summary: string) => void }) {
  const [round, setRound] = useState(0);
  const [value, setValue] = useState("");
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [results, setResults] = useState<{ wpm: number; accuracy: number }[]>([]);
  const text = activity.texts[round % activity.texts.length];
  const rounds = Math.min(3, activity.texts.length);
  useEffect(() => {
    if (started === null) return;
    const timer = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(timer);
  }, [started]);
  const elapsed = started === null ? 0 : (now - started) / 60000;
  let correct = 0;
  for (let i = 0; i < value.length; i++) if (value[i] === text[i]) correct++;
  const wpm = elapsed > 0.02 ? Math.round(correct / 5 / elapsed) : 0;
  const accuracy = value.length ? Math.round((correct / value.length) * 100) : 100;
  const change = (next: string) => {
    if (started === null) {
      setStarted(performance.now());
      setNow(performance.now());
    }
    if (next.length >= text.length) {
      const minutes = (performance.now() - (started ?? performance.now())) / 60000;
      let good = 0;
      for (let i = 0; i < text.length; i++) if (next[i] === text[i]) good++;
      const result = { wpm: Math.round(good / 5 / Math.max(minutes, 0.01)), accuracy: Math.round((good / text.length) * 100) };
      const all = [...results, result];
      if (all.length >= rounds) {
        const avg = Math.round(all.reduce((s, r) => s + r.wpm, 0) / all.length);
        const acc = Math.round(all.reduce((s, r) => s + r.accuracy, 0) / all.length);
        const best = saveBest(activity.id, avg);
        onDone(`${avg} WPM · ${acc}% accuracy${best ? " · new best" : ""}`);
        return;
      }
      setResults(all);
      setRound(round + 1);
      setValue("");
      setStarted(null);
      return;
    }
    setValue(next);
  };
  return (
    <div className={styles.typing}>
      <p className={styles.step}>Line {round + 1} of {rounds} · {wpm} WPM · {accuracy}% accuracy</p>
      <p className={styles.typeText} aria-label={text}>
        {text.split("").map((ch, i) => (
          <span key={i} data-state={i < value.length ? (value[i] === ch ? "ok" : "bad") : i === value.length ? "cursor" : undefined}>{ch}</span>
        ))}
      </p>
      <textarea
        className={styles.typeInput}
        value={value}
        onChange={(event) => change(event.target.value)}
        onPaste={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
        autoFocus
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-label="Type the line above"
        placeholder="Start typing…"
        rows={2}
      />
    </div>
  );
}

function Memory({ activity, onDone }: { activity: Extract<Activity, { kind: "memory" }>; onDone: (summary: string) => void }) {
  const cards = useMemo(
    () => shuffle(activity.pairs.flatMap((pair, i) => [{ id: `${i}a`, pair: i, text: pair.a, tool: true }, { id: `${i}b`, pair: i, text: pair.b, tool: false }]), 7),
    [activity],
  );
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const lock = useRef(false);
  const flip = (i: number) => {
    if (lock.current || open.includes(i) || matched.includes(cards[i].pair)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      lock.current = true;
      const [a, b] = next;
      const match = cards[a].pair === cards[b].pair && a !== b;
      setTimeout(() => {
        if (match) {
          const done = [...matched, cards[a].pair];
          setMatched(done);
          if (done.length === activity.pairs.length) {
            const best = saveBest(activity.id, moves + 1, false);
            onDone(`Solved in ${moves + 1} moves${best ? " · new best" : ""}`);
          }
        }
        setOpen([]);
        lock.current = false;
      }, match ? 350 : 800);
    }
  };
  return (
    <div>
      <p className={styles.step}>Moves {moves} · Pairs {matched.length}/{activity.pairs.length}</p>
      <div className={styles.memory}>
        {cards.map((card, i) => {
          const shown = open.includes(i) || matched.includes(card.pair);
          return (
            <button key={card.id} type="button" data-shown={shown || undefined} data-done={matched.includes(card.pair) || undefined} onClick={() => flip(i)} aria-label={shown ? card.text : "Hidden card"}>
              <span>{shown ? card.text : "?"}</span>
              {shown && <small>{card.tool ? "Tool" : "Category"}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ActivityOverlay({ activity, accent, onClose }: { activity: Activity; accent: string; onClose: () => void }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const best = readBest()[activity.id];
  return (
    <div className={styles.activityOverlay} role="dialog" aria-modal="true" aria-label={activity.title} style={{ "--accent": accent } as CSSProperties}>
      <div className={styles.activityCard}>
        <header>
          <div>
            <p className={styles.kicker}><Trophy size={13} aria-hidden /> Activity{best !== undefined ? ` · best ${activity.kind === "typing" ? `${best} WPM` : activity.kind === "memory" ? `${best} moves` : `${best}/${activity.questions.length}`}` : ""}</p>
            <h2>{activity.title}</h2>
            <p className={styles.tagline}>{activity.intro}</p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close activity"><X size={16} /></button>
        </header>
        {summary ? (
          <div className={styles.result}>
            <Trophy size={34} aria-hidden />
            <strong>{summary}</strong>
            <div className={styles.welcomeActions}>
              <button type="button" className={styles.primary} onClick={() => { setSummary(null); setRun(run + 1); }}><RotateCcw size={15} aria-hidden /> Play again</button>
              <button type="button" className={styles.secondary} onClick={onClose}>Back to the building</button>
            </div>
          </div>
        ) : activity.kind === "quiz" ? (
          <Quiz key={run} activity={activity} onDone={setSummary} />
        ) : activity.kind === "typing" ? (
          <Typing key={run} activity={activity} onDone={setSummary} />
        ) : (
          <Memory key={run} activity={activity} onDone={setSummary} />
        )}
      </div>
    </div>
  );
}

export function ExhibitCard({ exhibit, accent, onClose, onPanel }: { exhibit: Exhibit; accent: string; onClose: () => void; onPanel: () => void }) {
  return (
    <section className={styles.exhibit} aria-live="polite" aria-label={exhibit.title} style={{ "--accent": accent } as CSSProperties}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close"><X size={16} /></button>
      {exhibit.image && (
        // Plain img: the card is transient and the photos are already optimised.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={exhibit.image} alt="" className={styles.exhibitImage} />
      )}
      <p className={styles.kicker}>{exhibit.kicker}</p>
      <h2>{exhibit.title}</h2>
      {exhibit.meta && <p className={styles.meta}>{exhibit.meta}</p>}
      {exhibit.stat && (
        <p className={styles.stat}><b>{exhibit.stat.value}</b> {exhibit.stat.label}</p>
      )}
      {exhibit.body?.filter(Boolean).map((text, i) => <p key={i}>{text}</p>)}
      {exhibit.bullets && (
        <ul className={styles.bullets}>
          {exhibit.bullets.map((text, i) => <li key={i}><Check size={13} aria-hidden /> {text}</li>)}
        </ul>
      )}
      {exhibit.tags && <div className={styles.tags}>{exhibit.tags.map((t) => <span key={t}>{t}</span>)}</div>}
      <div className={styles.exhibitActions}>
        {exhibit.links?.map((link) => (
          <a key={link.href} href={link.href} className={styles.secondary} target={link.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
            {link.label} <ArrowUpRight size={14} aria-hidden />
          </a>
        ))}
        <button type="button" className={styles.secondary} onClick={onPanel}>Full section</button>
      </div>
    </section>
  );
}
