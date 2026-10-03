"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { OPEN_CHAT_EVENT } from "@/lib/events";
import { cn } from "@/lib/utils";

// The panel (and its logic) is only downloaded when a visitor first opens it.
const loadPanel = () => import("@/components/chat/chat-panel").then((m) => m.ChatPanel);
const ChatPanel = dynamic(loadPanel, { ssr: false });

export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The command palette ("Ask Umar AI") opens the chat through this event.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <>
      {open && <ChatPanel onClose={close} />}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        onPointerEnter={loadPanel}
        onFocus={loadPanel}
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? "Close assistant" : "Ask the AI assistant about Umar"}
        className={cn(
          "fixed right-4 bottom-4 z-30 flex min-h-12 items-center gap-2 rounded-full border border-accent/30 bg-accent px-4 text-sm font-medium text-accent-ink shadow-glow transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 sm:right-6 sm:bottom-6",
          open && "max-sm:hidden",
        )}
      >
        <MessageCircle className="size-5" aria-hidden />
        <span className="hidden sm:inline">{open ? "Close" : "Ask about Umar"}</span>
      </button>
    </>
  );
}
