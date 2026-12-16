// Primary navigation. Secondary actions (resume, theme, AI, quick jump) are in the ⌘K palette.
import { publishedPosts } from "@/data/posts";

export const navItems = [
  { label: "Work", href: "/portfolio#work", section: "work" },
  { label: "Experience", href: "/portfolio#experience", section: "experience" },
  { label: "Research", href: "/portfolio#research", section: "research" },
  { label: "Stack", href: "/portfolio#skills", section: "skills" },
  ...(publishedPosts.length > 0 ? [{ label: "Writing", href: "/blog", section: "blog" }] : []),
  { label: "Contact", href: "/portfolio#contact", section: "contact" },
];
