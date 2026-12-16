"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { navItems } from "@/components/layout/nav-items";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandButton } from "@/components/command/command-palette";
import { personal } from "@/data/personal";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/portfolio";
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(isHome);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6 lg:px-8">
      <div
        className={cn(
          "relative mx-auto flex h-14 max-w-6xl items-center justify-between overflow-hidden rounded-full border px-4 transition-[background-color,border-color,box-shadow] duration-300 sm:px-5",
          scrolled
            ? "border-line-strong bg-surface/85 shadow-card backdrop-blur-xl"
            : "border-line bg-surface/75 backdrop-blur-lg",
        )}
      >
        <ScrollProgress />
        <Logo />

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1 rounded-full bg-surface-2/70 p-1">
            {navItems.map((item) => {
              const isActive = isHome
                ? active === item.section
                : item.section === "work" && pathname.startsWith("/projects");
              return (
                <li key={item.label} className="relative">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "relative block rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                      isActive ? "text-fg" : "text-fg-muted hover:text-fg",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-10 rounded-full border border-line bg-surface shadow-xs"
                        transition={{ duration: duration.medium, ease }}
                      />
                    )}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href="/resume"
            className="hidden h-9 items-center rounded-full border border-line bg-surface-2/60 px-3.5 text-sm font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg sm:flex"
            title={`Resume — ${personal.name}`}
          >
            Resume
          </Link>
          <CommandButton className="hidden h-9 rounded-full sm:flex" />
          <ThemeToggle className="rounded-full" />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 42, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-accent/70"
    />
  );
}

/** Tracks which homepage section is currently in the middle of the viewport. */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const sections = navItems
      .map((item) => document.getElementById(item.section))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [enabled]);

  return active;
}
