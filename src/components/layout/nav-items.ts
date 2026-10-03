// Primary navigation. Everything else (skills, GitHub, resume, theme, AI) is in the ⌘K palette.
import { publishedPosts } from "@/data/posts";

export const navItems = [
  { label: "Home", href: "/#top", section: "hero" },
  { label: "About", href: "/#about", section: "about" },
  { label: "Projects", href: "/#work", section: "work" },
  { label: "Experience", href: "/#experience", section: "experience" },
  { label: "Research", href: "/#research", section: "research" },
  ...(publishedPosts.length > 0 ? [{ label: "Writing", href: "/blog", section: "blog" }] : []),
  { label: "Contact", href: "/#contact", section: "contact" },
];
