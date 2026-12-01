"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Expand, X } from "lucide-react";
import { ease } from "@/lib/motion";
import type { Achievement } from "@/types";
import { cn } from "@/lib/utils";

/** Bento awards grid. Cards with a photo open full size in a lightbox. */
export function AwardCards({ awards }: { awards: Achievement[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const withPhotos = awards.filter((award) => award.photo);
  const open = openIndex === null ? null : withPhotos[openIndex];
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null);
      if (e.key === "ArrowRight") setOpenIndex((i) => ((i ?? 0) + 1) % withPhotos.length);
      if (e.key === "ArrowLeft")
        setOpenIndex((i) => ((i ?? 0) - 1 + withPhotos.length) % withPhotos.length);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      returnFocus.current?.focus();
    };
  }, [open, withPhotos.length]);

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {awards.map((award) => {
          const photoIndex = withPhotos.indexOf(award);
          return (
            <li
              key={award.title + award.context}
              className="bento-card-interactive flex flex-col overflow-hidden"
            >
              {award.photo && (
                <button
                  type="button"
                  onClick={(e) => {
                    returnFocus.current = e.currentTarget;
                    setOpenIndex(photoIndex);
                  }}
                  aria-label={`View photo: ${award.title} — ${award.context}`}
                  className="group relative block aspect-[4/3] overflow-hidden border-b border-line bg-surface-2"
                >
                  <Image
                    src={award.photo.src}
                    alt={award.photo.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                  />
                  <span
                    aria-hidden
                    className="absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full border border-white/25 bg-black/50 text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <Expand className="size-3.5" />
                  </span>
                </button>
              )}
              <div className="flex flex-1 flex-col p-4">
                <p className="label text-[0.65rem] text-accent">{award.category}</p>
                <p className="mt-1.5 text-sm font-semibold tracking-tight text-fg">{award.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">{award.context}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {open?.photo && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${open.title} — ${open.context}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease }}
            onClick={() => setOpenIndex(null)}
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-bg/90 p-4 backdrop-blur-md sm:p-8"
          >
            <Image
              src={open.photo.src}
              alt={open.photo.alt}
              width={open.photo.width}
              height={open.photo.height}
              sizes="90vw"
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "max-h-[75vh] w-auto rounded-card border border-line-strong object-contain shadow-card-hover",
              )}
            />
            <p className="max-w-lg text-center text-sm text-fg-muted">
              <span className="font-medium text-fg">{open.title}</span> — {open.context}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => setOpenIndex(null)}
              aria-label="Close photo"
              className="absolute top-4 right-4 grid size-10 place-items-center rounded-full border border-line bg-surface text-fg-muted shadow-card transition-colors hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
