"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Menu, Search, X } from "lucide-react";
import { navItems } from "@/components/layout/nav-items";
import { SocialLinks } from "@/components/ui/social-links";
import { OPEN_PALETTE_EVENT } from "@/lib/events";
import { duration, ease } from "@/lib/motion";

export function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid size-11 place-items-center rounded-control border border-line text-fg transition-colors hover:bg-surface-2"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease }}
            className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-line bg-bg/95 backdrop-blur-xl"
          >
            <nav aria-label="Mobile" className="px-5 pt-6 pb-10 sm:px-8">
              <ul className="divide-y divide-line border-y border-line">
                {navItems.map((item, i) => (
                  <motion.li
                    key={item.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: duration.medium, ease, delay: 0.03 * i }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between py-4 text-lg font-medium text-fg"
                    >
                      {item.label}
                      <span className="font-mono text-xs text-fg-subtle">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-8 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
                  }}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-control border border-line text-sm text-fg"
                >
                  <Search className="size-4" aria-hidden /> Search
                </button>
                <Link
                  href="/resume"
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-control border border-line text-sm text-fg"
                >
                  <FileText className="size-4" aria-hidden /> Resume
                </Link>
              </div>
              <SocialLinks className="mt-6" />
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
