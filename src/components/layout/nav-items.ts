// Primary navigation. Secondary actions (resume, theme, AI, quick jump) are in the ⌘K palette.
import { publishedPosts } from "@/data/posts";

export const navItems = [
  { label: "Work", href: "/#work", section: "work" },
  { label: "Experience", href: "/#experience", section: "experience" },
  { label: "Research", href: "/#research", section: "research" },
  { label: "Stack", href: "/#skills", section: "skills" },
  ...(publishedPosts.length > 0 ? [{ label: "Writing", href: "/blog", section: "blog" }] : []),
  { label: "Contact", href: "/#contact", section: "contact" },
];
