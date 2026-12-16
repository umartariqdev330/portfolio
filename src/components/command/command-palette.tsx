"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Download,
  FileText,
  FolderGit2,
  Hash,
  Mail,
  MessageCircle,
  Search,
  SunMoon,
} from "lucide-react";
import { personal } from "@/data/personal";
import { formatPostDate, publishedPosts } from "@/data/posts";
import { projects } from "@/data/projects";
import { OPEN_CHAT_EVENT, OPEN_PALETTE_EVENT } from "@/lib/events";
import { ease } from "@/lib/motion";
import { cycleTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Command = {
  id: string;
  group: "Navigate" | "Projects" | "Resume & links" | "Actions";
  label: string;
  hint?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
};

const SECTIONS = [
  ["hero", "Introduction & about"],
  ["work", "Selected work"],
  ["experience", "Experience & education"],
  ["research", "Research & recognition"],
  ["skills", "Capabilities, stack & GitHub"],
  ["contact", "Contact"],
] as const;

export function CommandPalette({ chatEnabled }: { chatEnabled: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Ctrl/⌘ + K anywhere, or the navbar/mobile buttons.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      returnFocus.current?.focus();
    };
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const goToSection = (id: string) => {
      if (pathname === "/" || pathname === "/overview") {
        const oldURL = window.location.href;
        window.history.pushState(null, "", `#${id}`);
        // The world reads the current fragment without reloading its renderer.
        window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }));
        return;
      }
      router.push(`${pathname === "/portfolio" ? "/portfolio" : "/"}#${id}`);
    };
    const external = (href: string) => window.open(href, "_blank", "noopener,noreferrer");

    return [
      ...SECTIONS.map(([id, label]) => ({
        id: `section-${id}`,
        group: "Navigate" as const,
        label,
        icon: Hash,
        run: () => goToSection(id),
      })),
      {
        id: "all-projects",
        group: "Projects",
        label: "All projects",
        keywords: "github repositories portfolio work",
        icon: FolderGit2,
        run: () => router.push("/projects"),
      },
      ...projects.map((project) => ({
        id: `project-${project.slug}`,
        group: "Projects" as const,
        label: project.title,
        hint: project.category,
        keywords: [...project.tags, ...project.technologies].join(" "),
        icon: FolderGit2,
        run: () => router.push(`/projects/${project.slug}`),
      })),
      ...publishedPosts.map((post) => ({
        id: `post-${post.slug}`,
        group: "Projects" as const,
        label: post.title,
        hint: formatPostDate(post.date),
        keywords: ["writing", "blog", "article", ...post.tags].join(" "),
        icon: FileText,
        run: () => router.push(`/blog/${post.slug}`),
      })),
      {
        id: "resume-view",
        group: "Resume & links",
        label: "View resume",
        keywords: "cv",
        icon: FileText,
        run: () => router.push("/resume"),
      },
      {
        id: "resume-download",
        group: "Resume & links",
        label: "Download resume (PDF)",
        keywords: "cv pdf",
        icon: Download,
        run: () => {
          const link = document.createElement("a");
          link.href = personal.resumePath;
          link.download = "";
          link.click();
        },
      },
      {
        id: "github",
        group: "Resume & links",
        label: "GitHub",
        hint: "github.com/umartariqdev330",
        keywords: "code repositories",
        icon: ArrowUpRight,
        run: () => external(personal.github),
      },
      {
        id: "linkedin",
        group: "Resume & links",
        label: "LinkedIn",
        icon: ArrowUpRight,
        run: () => external(personal.linkedin),
      },
      {
        id: "email",
        group: "Resume & links",
        label: "Email Umar",
        hint: personal.email,
        keywords: "contact mail",
        icon: Mail,
        run: () => (window.location.href = `mailto:${personal.email}`),
      },
      ...(chatEnabled
        ? [
            {
              id: "chat",
              group: "Actions" as const,
              label: "Ask Umar AI",
              keywords: "chatbot assistant question",
              icon: MessageCircle,
              run: () => window.dispatchEvent(new Event(OPEN_CHAT_EVENT)),
            },
          ]
        : []),
      {
        id: "theme",
        group: "Actions",
        label: "Toggle theme",
        hint: "Light → Dark → System",
        keywords: "dark light mode system appearance",
        icon: SunMoon,
        run: cycleTheme,
      },
    ];
  }, [chatEnabled, pathname, router]);

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return commands.filter((command) => {
      const haystack =
        `${command.label} ${command.hint ?? ""} ${command.keywords ?? ""} ${command.group}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [commands, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const execute = (command?: Command) => {
    if (!command) return;
    close();
    // Let the dialog unmount (and restore focus) before navigating / opening something else.
    setTimeout(command.run, 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      execute(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  // Keep the highlighted option in view.
  useEffect(() => {
    document.getElementById(`command-${results[active]?.id}`)?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-bg/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease }}
            onKeyDown={onKeyDown}
            className="relative w-full max-w-xl overflow-hidden rounded-card border border-line-strong bg-surface shadow-card"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden />
              <input
                ref={inputRef}
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder="Search sections, projects, links…"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-list"
                aria-activedescendant={
                  results[active] ? `command-${results[active].id}` : undefined
                }
                aria-autocomplete="list"
                className="h-14 flex-1 bg-transparent text-base text-fg placeholder:text-fg-subtle focus:outline-none"
              />
              <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[0.7rem] text-fg-subtle sm:block">
                Esc
              </kbd>
            </div>

            <ul
              id="command-list"
              role="listbox"
              aria-label="Commands"
              className="max-h-[55vh] overflow-y-auto p-2"
            >
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-fg-subtle">
                  No matches for “{query}”.
                </li>
              )}
              {results.map((command, i) => {
                const Icon = command.icon;
                const showGroup = i === 0 || results[i - 1].group !== command.group;
                return (
                  <li key={command.id} role="presentation">
                    {showGroup && (
                      <p className="label px-3 pt-3 pb-1.5 text-[0.65rem]" aria-hidden>
                        {command.group}
                      </p>
                    )}
                    <div
                      id={`command-${command.id}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseMove={() => setActive(i)}
                      onClick={() => execute(command)}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
                        i === active ? "bg-accent-soft text-fg" : "text-fg-muted",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          i === active ? "text-accent" : "text-fg-subtle",
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate">{command.label}</span>
                      {command.hint && (
                        <span className="hidden truncate font-mono text-[0.7rem] text-fg-subtle sm:block">
                          {command.hint}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 font-mono text-[0.68rem] text-fg-subtle">
              <span>↑↓ navigate</span>
              <span>↵ select</span>
              <span className="ml-auto">⌘K / Ctrl K</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Navbar trigger — shows the shortcut on desktop. */
export function CommandButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
      aria-label="Search the portfolio (Ctrl K)"
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        "flex h-9 items-center gap-2 rounded-control border border-line px-2.5 text-sm text-fg-muted transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      <Search className="size-3.5" aria-hidden />
      <kbd className="font-mono text-[0.68rem] text-fg-subtle">⌘K</kbd>
    </button>
  );
}
