import { personal } from "@/data/personal";
import { siteUrl } from "@/lib/utils";
import type { Project } from "@/types";

/** Renders trusted, static structured data. "<" is escaped to keep it inert inside <script>. */
function Script({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Site-wide structured data: the Person and the WebSite. */
export function JsonLd() {
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Person",
            "@id": `${siteUrl}/#person`,
            name: personal.name,
            jobTitle: personal.role,
            image: `${siteUrl}${personal.portrait}`,
            url: siteUrl,
            email: `mailto:${personal.email}`,
            address: { "@type": "PostalAddress", addressLocality: "Lahore", addressCountry: "PK" },
            worksFor: { "@type": "Organization", name: personal.currentRole.company },
            alumniOf: { "@type": "CollegeOrUniversity", name: "Bahria University" },
            knowsAbout: [
              "Generative AI",
              "Agentic AI",
              "Retrieval-Augmented Generation",
              "Natural Language Processing",
              "Machine Learning",
              "AI Automation",
            ],
            sameAs: [personal.github, personal.linkedin],
          },
          {
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            url: siteUrl,
            name: `${personal.name} | ${personal.role}`,
            description: personal.seoDescription,
            author: { "@id": `${siteUrl}/#person` },
            inLanguage: "en",
          },
        ],
      }}
    />
  );
}

/** A case study as a CreativeWork authored by the site's Person. */
export function ProjectJsonLd({ project }: { project: Project }) {
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        headline: project.title,
        description: project.summary,
        url: `${siteUrl}/projects/${project.slug}`,
        keywords: [...project.tags, ...project.technologies].join(", "),
        genre: project.category,
        author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: personal.name },
        ...(project.award && { award: project.award }),
      }}
    />
  );
}
