"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowUp, Sparkles, X } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { personal } from "@/data/personal";
import { CHAT_LIMITS, type ChatMessage } from "@/lib/chat";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Entry = ChatMessage & { error?: boolean };

const GREETING = `Hi! I'm an AI assistant that knows ${personal.firstName}'s experience, projects, skills and research. What would you like to know?`;

const SUGGESTIONS = [
  `What does ${personal.firstName} work on at Ran AI?`,
  "Which RAG and agent projects has he built?",
  "What's his tech stack?",
  "How can I contact him?",
];

export function ChatPanel({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      abortRef.current?.abort();
    };
  }, [onClose]);

  // Keep the newest message in view while an answer streams in.
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [entries]);

  async function send(text: string) {
    const question = text.trim().slice(0, CHAT_LIMITS.messageChars);
    if (!question || busy) return;

    const history = [...entries.filter((e) => !e.error), { role: "user", text: question } as Entry];
    setEntries([...history, { role: "model", text: "" }]);
    setInput("");
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const update = (patch: Partial<Entry>) =>
      setEntries((list) => [...list.slice(0, -1), { ...list[list.length - 1], ...patch }]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-CHAT_LIMITS.historyMessages) }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "The assistant is unavailable right now.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        update({ text: answer });
      }
      if (!answer.trim()) throw new Error("I couldn't produce an answer — please rephrase.");
    } catch (err) {
      if (controller.signal.aborted) return;
      update({
        text: `${err instanceof Error ? err.message : "Something went wrong."} You can also email ${personal.email}.`,
        error: true,
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <motion.div
      id="chat-panel"
      role="dialog"
      aria-modal="false"
      aria-label={`Ask about ${personal.name}`}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease }}
      className="fixed inset-x-3 bottom-3 z-40 flex h-[min(36rem,calc(100dvh-5.5rem))] flex-col overflow-hidden rounded-card border border-line-strong bg-surface shadow-card sm:inset-x-auto sm:right-6 sm:bottom-22 sm:h-[min(36rem,calc(100dvh-12rem))] sm:w-[24rem]"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3">
        <LogoMark className="size-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Ask about {personal.firstName}</p>
          <p className="truncate text-xs text-fg-subtle">
            AI assistant · answers from this portfolio
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant"
          className="grid size-9 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-5" />
        </button>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        <Bubble role="model">{GREETING}</Bubble>

        {entries.length === 0 && (
          <div className="space-y-2 pt-1">
            <p className="label flex items-center gap-2">
              <Sparkles className="size-3.5 text-accent" aria-hidden /> Try asking
            </p>
            {SUGGESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => send(question)}
                className="block w-full rounded-xl border border-line bg-bg/60 px-3 py-2.5 text-left text-sm text-fg-muted transition-colors hover:border-accent/40 hover:text-fg"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {entries.map((entry, i) => (
          <Bubble key={i} role={entry.role} error={entry.error}>
            {entry.text ? <RichText text={entry.text} /> : <Typing />}
          </Bubble>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="shrink-0 border-t border-line p-3"
      >
        <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-bg/60 p-1.5 focus-within:border-accent/50">
          <label htmlFor="chat-input" className="sr-only">
            Your question
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={CHAT_LIMITS.messageChars}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={`Ask about ${personal.firstName}'s work…`}
            className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-base text-fg placeholder:text-fg-subtle focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send question"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink transition-opacity disabled:opacity-40"
          >
            <ArrowUp className="size-4" />
          </button>
        </div>
        <p className="mt-2 px-1 text-[0.7rem] text-fg-subtle">
          AI answers can be imperfect. For anything important, email {personal.email}.
        </p>
      </form>
    </motion.div>
  );
}

function Bubble({
  role,
  error,
  children,
}: {
  role: ChatMessage["role"];
  error?: boolean;
  children: React.ReactNode;
}) {
  const isUser = role === "user";
  return (
    <div className={cn("flex", isUser && "justify-end")}>
      <div
        className={cn(
          "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
          isUser ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-surface-2 text-fg",
          error && "border border-danger/40 bg-danger/10",
        )}
      >
        <span className="sr-only">{isUser ? "You: " : "Assistant: "}</span>
        {children}
      </div>
    </div>
  );
}

function Typing() {
  return (
    <span className="flex gap-1 py-1.5" aria-label="Assistant is typing">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-pulse-soft rounded-full bg-fg-subtle"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/** Minimal, safe formatting for model output: paragraphs, "- " bullets and **bold**. */
function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        const isList = lines.every((line) => /^\s*[-*•]\s+/.test(line));
        if (isList) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-4">
              {lines.map((line, j) => (
                <li key={j}>
                  <Inline text={line.replace(/^\s*[-*•]\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Inline text={line.replace(/^\s*[-*•]\s+/, "• ")} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
