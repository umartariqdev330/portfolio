"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Award, Expand, X } from "lucide-react";
import { ease } from "@/lib/motion";
import type { Achievement } from "@/types";
import { cn } from "@/lib/utils";

/** The awards grid. Cards with a photo open it full size in a lightbox. */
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
            <li key={award.title + award.context} className="card flex flex-col overflow-hidden">
              {award.photo && (
                <button
                  type="button"
                  onClick={(e) => {
                    returnFocus.current = e.currentTarget;
                    setOpenIndex(photoIndex);
                  }}
                  aria-label={`View photo: ${award.title} — ${award.context}`}
                  className="group relative block aspect-[4/3] overflow-hidden border-b border-line"
                >
                  <Image
                    src={award.photo.src}
                    alt={award.photo.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
                  />
                  <span
                    aria-hidden
                    className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-lg border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <Expand className="size-4" />
                  </span>
                </button>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <Award className="size-5 text-accent" aria-hidden />
                  <span className="label text-[0.65rem]">{award.category}</span>
                </div>
                <p className="mt-4 text-lg font-semibold tracking-tight">{award.title}</p>
                <p className="mt-1 text-sm text-fg-muted">{award.context}</p>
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
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-bg/90 p-4 backdrop-blur-sm sm:p-8"
          >
            <Image
              src={open.photo.src}
              alt={open.photo.alt}
              width={open.photo.width}
              height={open.photo.height}
              sizes="90vw"
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "max-h-[75vh] w-auto rounded-card border border-line-strong object-contain",
                "shadow-card",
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
              className="absolute top-4 right-4 grid size-11 place-items-center rounded-control border border-line bg-surface text-fg-muted transition-colors hover:text-fg"
            >
              <X className="size-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
