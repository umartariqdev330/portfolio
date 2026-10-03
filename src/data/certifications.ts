import type { Certification } from "@/types";

// Add `issuer`, `date` or `href` only when they are real (e.g. a genuine verification URL).
export const certifications: Certification[] = [
  { title: "Certified Cloud Applied Generative AI and Agentic AI Engineer" },
  { title: "Data Science Professional Certificate", issuer: "IBM" },
  { title: "Generative AI Engineering", issuer: "IBM" },
  { title: "Introduction to Web Development" },
];
