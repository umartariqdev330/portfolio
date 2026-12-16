import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Download } from "lucide-react";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";
import { education } from "@/data/education";
import { experience, getChronologicalExperience } from "@/data/experience";
import { personal } from "@/data/personal";
import { getRelatedProjects, projects } from "@/data/projects";
import { research, universityPolicyEvaluation } from "@/data/research";
import { skillCategories, skills } from "@/data/skills";
import { getPublicRepos } from "@/lib/github";
import { hasResume } from "@/lib/resume";
import { LocationContent } from "./location-content";
import { CampusPanelButton } from "./exploration-panel-actions";
import { locations, type LocationId } from "./locations";
import type { Station, StationRegistry } from "./exploration-types";
import type { KnowledgeRecord } from "./exploration-knowledge";
import type { Experience, Project } from "@/types";
import { VoiceStudio, WorkshopBuilder } from "./signature-experiences";
import { workflow, workshopBlueprints } from "./signature-workflows";
import styles from "./location-content.module.css";

const productionExhibits = [
  {
    id: "voice-agents",
    title: "Production voice AI agents",
    sign: "Voice AI",
    sourceHighlight: 0,
    topics: ["Voice AI"],
    diagram: workflow([
      ["Spoken request", "A spoken request starts the interaction."],
      ["Voice agent", "The agent processes the request and prepares a response."],
      ["Spoken response", "The response is delivered as audio."],
    ]),
  },
  {
    id: "rag-systems",
    title: "Retrieval and RAG systems",
    sign: "RAG systems",
    sourceHighlight: 1,
    topics: ["RAG", "Embeddings", "Reranking"],
    diagram: workflow([
      ["Document collection", "Split source documents into passages and encode them for similarity search."],
      ["Query processing", "Represent the incoming question in the same retrieval space as indexed passages."],
      ["Retrieval and reranking", "Find passages similar to the query, then reorder candidates by relevance."],
      ["Context assembly", "Pass selected excerpts to the generation step along with the original question."],
      ["Language model", "Use the supplied context to generate an answer to the question."],
      ["Final response", "Return the answer and any available evidence for the visitor to inspect."],
    ]),
  },
  {
    id: "software-systems",
    title: "Production APIs and deployment",
    sign: "Software systems",
    sourceHighlight: 2,
    topics: ["Django REST Framework", "Node.js", "React", "AWS", "CI/CD"],
    diagram: workflow([
      ["React UI", "The frontend sends requests and presents the resulting data."],
      ["REST API", "The API handles requests and exposes backend operations to the frontend."],
      ["AWS services", "The containerized backend is deployed through CI/CD."],
    ]),
  },
  {
    id: "agent-workflows",
    title: "Multi-step agent workflows",
    sign: "Agent workflows",
    sourceHighlight: 0,
    topics: ["LangGraph", "LangChain", "MCP"],
    diagram: workflow([
      ["User request", "The application receives a request and identifies the required outcome."],
      ["Workflow routing", "An orchestrator such as LangGraph can decide which application step should run next."],
      ["Tool selection", "The workflow chooses an available operation, such as retrieving a document."],
      ["Tool execution", "The application calls the operation with defined inputs and collects the returned data."],
      ["Application response", "The workflow assembles the result and returns it to the caller."],
    ]),
  },
] as const;

const researchMethodology = workflow([
  ["University policy documents", "The study focuses on questions about university policy documents."],
  ["Hybrid retrieval", "The framework uses hybrid retrieval for policy passages and compares it with a dense-only approach."],
  ["Multi-LLM comparison", "The study compares the framework across multiple language models."],
  ["RAGAS evaluation", "The study uses RAGAS to evaluate answer quality across retrieval approaches."],
]);

function RoomAction({ id }: { id: LocationId }) {
  const location = locations.find((entry) => entry.id === id);
  return (
    <CampusPanelButton location={id} className={styles.action}>
      {location?.name}
    </CampusPanelButton>
  );
}

function GuidePanel({ speech, destinations, orientation = false }: { speech: string; destinations: LocationId[]; orientation?: boolean }) {
  return (
    <div className={`${styles.content} ${styles.prose}`}>
      <p>{speech}</p>
      <div className={styles.actions}>
        {orientation && (
          <CampusPanelButton view="journey" className={styles.action}>Visitor journeys</CampusPanelButton>
        )}
        {destinations.map((id) => <RoomAction id={id} key={id} />)}
        <Link className={styles.action} href="/resume">
          Résumé <ArrowUpRight aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function CaseStudyExhibit({ project }: { project: Project }) {
  const related = getRelatedProjects(project.slug).filter((entry) => entry.domains.some((domain) => project.domains.includes(domain)));
  return (
    <div className={styles.content}>
      <div className={styles.prose}>
        <p>{project.summary}</p>
        {project.note && <p>{project.note}</p>}
      </div>
      <ArchitectureDiagram className={styles.diagrams} diagram={project.architecture} label={`${project.title} architecture`} />
      {project.screenshots?.map(({ src, alt }) => (
        <Image
          key={src}
          src={src}
          alt={alt}
          width={1200}
          height={750}
          className="h-auto w-full rounded-md"
        />
      ))}
      {project.results && project.results.length > 0 && (
        <dl className={styles.bullets}>
          {project.results.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className={styles.actions}>
        {project.links?.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.action}
          >
            {label} <ArrowUpRight aria-hidden />
          </a>
        ))}
        <Link href={`/projects/${project.slug}`} className={styles.action}>
          Read case study <ArrowUpRight aria-hidden />
        </Link>
        <RoomAction id="skills" />
      </div>
      {related.length > 0 && (
        <div className={styles.category}>
          <h3>Related work</h3>
          <ul className={styles.rows}>
            {related.map((entry) => (
              <li key={entry.slug}>
                <Link href={`/projects/${entry.slug}`} className={styles.textLink}>{entry.title} <ArrowUpRight aria-hidden /></Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function RoleDetails({ role }: { role: Experience }) {
  return (
    <>
      <p className={styles.metadata}>{role.location}</p>
      <ul className={styles.bullets}>
        {role.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
      </ul>
      <ul aria-label="Technologies" className={styles.tags}>
        {role.tags.map((tag) => <li key={tag}>{tag}</li>)}
      </ul>
    </>
  );
}

function CareerTimeline() {
  const chronological = getChronologicalExperience();
  return (
    <section className={styles.content} aria-label="Career milestones">
      <ol className={`${styles.timeline} ${styles.careerList}`}>
        {chronological.map((role) => (
          <li className={styles.entry} key={role.company}>
            <p className={styles.metadata}>{role.start} – {role.end}</p>
            <details className={styles.milestoneDetails}>
              <summary>{role.role} at {role.company} <ChevronDown aria-hidden /></summary>
              <RoleDetails role={role} />
            </details>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <Link href="/resume" className={styles.action}>View résumé <ArrowUpRight aria-hidden /></Link>
        <RoomAction id="projects" />
        <RoomAction id="contact" />
      </div>
    </section>
  );
}

function AcademicJourney() {
  const teaching = experience.find(({ tags }) => tags.includes("Teaching"));
  const award = achievements.find(({ category, photo }) => category === "Academic" && photo);
  return (
    <div className={styles.content}>
      <ol className={styles.academicMilestones} aria-label="Degree milestones">
        {[...education].reverse().map((degree) => (
          <li key={degree.degree} className={styles.entry}>
            <p className={styles.status}>{degree.status ?? "Completed"} · {degree.period}</p>
            <h3>{degree.degree}</h3>
            <p>{degree.institution}</p>
            <p className={styles.metadata}>{degree.detail}</p>
          </li>
        ))}
      </ol>
      {teaching && (
        <details className={styles.milestoneDetails}>
          <summary>Teaching at {teaching.company} <ChevronDown aria-hidden /></summary>
          <p className={styles.status}>{teaching.role} · {teaching.start} – {teaching.end}</p>
          <RoleDetails role={teaching} />
        </details>
      )}
      {workshops.map((item) => (
        <details className={styles.milestoneDetails} key={item.title}>
          <summary>{item.title} <ChevronDown aria-hidden /></summary>
          <p className={styles.status}>{item.role} · {item.organisation} · {item.date}</p>
          <ul className={styles.bullets}>
            {item.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
          </ul>
        </details>
      ))}
      {award?.photo && (
        <details className={styles.milestoneDetails}>
          <summary>{award.context} <ChevronDown aria-hidden /></summary>
          <p className={styles.status}>{award.title}</p>
          <Image {...award.photo} alt={award.photo.alt} className={styles.evidencePreview} sizes="(max-width: 600px) 90vw, 520px" />
        </details>
      )}
      <div className={styles.actions}>
        <RoomAction id="research" />
        <Link href="/portfolio#achievements" className={styles.action}>Certifications and recognition <ArrowUpRight aria-hidden /></Link>
      </div>
    </div>
  );
}

function ResearchFinding() {
  const { averageGain, comparator, method, metrics } = universityPolicyEvaluation;
  return (
    <details className={`${styles.result} ${styles.milestoneDetails}`}>
      <summary>Compare the reported result <ChevronDown aria-hidden /></summary>
      <dl className={styles.finding}>
        <div>
          <dt>{comparator}</dt>
          <dd>Baseline</dd>
        </div>
        <div>
          <dt>{method}</dt>
          <dd>+{averageGain} points</dd>
        </div>
      </dl>
      <p>The portfolio reports the mean difference across {metrics} metrics.</p>
    </details>
  );
}

function ReceptionDirectory() {
  return (
    <div className={styles.content}>
      <ul className={styles.directory} aria-label="Campus buildings">
        {locations.filter(({ id }) => id !== "about").map(({ id }) => <li key={id}><RoomAction id={id} /></li>)}
      </ul>
      <div className={styles.actions}>
        <CampusPanelButton view="journey" className={styles.action}>Visitor journeys</CampusPanelButton>
        <Link className={styles.action} href="/portfolio">Quick Portfolio <ArrowUpRight aria-hidden /></Link>
      </div>
    </div>
  );
}

export async function getExplorationContent() {
  const stations = {} as StationRegistry;
  const panels: Record<string, ReactNode> = {};
  const projectConnections: KnowledgeRecord[] = [];
  for (const { id } of locations) {
    stations[id] = [];
    panels[id] = <LocationContent id={id} contactPurposes={id === "contact"} />;
  }

  function add(room: LocationId, station: Station, content: ReactNode) {
    stations[room].push(station);
    panels[station.id] = content;
  }

  const details = (summary: string, tags: readonly string[] = [], meta?: string) => (
    <div className={styles.prose}>
      {meta && <p className={styles.status}>{meta}</p>}
      {summary && <p>{summary}</p>}
      {tags.length > 0 && (
        <ul className={styles.tags} aria-label="Topics and technologies">
          {tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}
    </div>
  );

  function resume() {
    return (
      <div className={`${styles.content} ${styles.actions}`}>
        <Link className={styles.action} href="/resume">
          View résumé <ArrowUpRight aria-hidden />
        </Link>
        {hasResume() && (
          <a className={styles.action} href={personal.resumePath} download>
            Download PDF <Download aria-hidden />
          </a>
        )}
      </div>
    );
  }

  const featuredRecognition = achievements.find(({ category }) => category === "Academic");
  const featuredCase = projects.at(0);
  const featuredHackathon = hackathons.find(({ tags }) => tags.includes("RAG"));
  add(
    "about",
    {
      id: "intro",
      title: `Meet ${personal.name}`,
      sign: "About Umar",
      exhibit: { kicker: personal.role, caption: personal.name, labels: personal.focus },
    },
    <div className={styles.content}>
      {panels.about}
      <section className={styles.category}>
        <h3>Start here</h3>
        <ReceptionDirectory />
        {(featuredRecognition || featuredCase || featuredHackathon) && (
          <dl className={styles.academicMilestones}>
            {featuredRecognition && <div className={styles.entry}><dt className={styles.status}>{featuredRecognition.title}</dt><dd>{featuredRecognition.context}</dd></div>}
            {(featuredCase || featuredHackathon) && <div className={styles.entry}>
              <dt className={styles.status}>{featuredCase?.title ?? featuredHackathon?.name}</dt>
              <dd>{featuredCase?.summary ?? featuredHackathon?.summary}</dd>
            </div>}
          </dl>
        )}
      </section>
    </div>,
  );
  add(
    "about",
    {
      id: "resume",
      title: "Résumé station",
      sign: "Résumé",
      exhibit: { kicker: "PROFESSIONAL PROFILE", caption: personal.headline },
    },
    resume(),
  );
  add(
    "about",
    { id: "orientation", title: "Campus directory", sign: "Campus directory", exhibit: { kicker: "WELCOME PAVILION", labels: ["Visitor journeys", "Map", "Quick Portfolio"] } },
    <ReceptionDirectory />,
  );

  add(
    "about",
    {
      id: "guide-welcome",
      title: "Campus concierge",
      sign: "Campus concierge",
      guide: { role: "Campus reception", palette: "clay" },
    },
    <GuidePanel
      orientation
      speech={`Welcome to ${personal.firstName}’s campus. The Innovation Center covers voice AI and retrieval systems. The Professional Office traces his engineering career, and the Research Lab has the university policy study. Pick a building or browse the visitor journeys.`}
      destinations={["projects", "research", "experience", "contact"]}
    />,
  );

  const production = experience.find((entry) => entry.company === personal.currentRole.company);
  if (production) {
    for (const { diagram, sourceHighlight, topics, ...station } of productionExhibits) {
      const summary = production.highlights[sourceHighlight];
      projectConnections.push({
        id: station.id, exhibit: station.id, location: "projects", title: station.title,
        detail: summary, topics: [...topics],
      });
      add(
        "projects",
        { ...station, exhibit: { kicker: "ILLUSTRATIVE WORKFLOW", diagram } },
        <div className={styles.content}>
          {details(summary, topics, production.company)}
          {station.id === "voice-agents" && <VoiceStudio />}
          <ArchitectureDiagram className={styles.diagrams} diagram={diagram} label={`${station.sign} illustrative workflow`} />
          <div className={styles.actions}>
            <Link href="/projects" className={styles.action}>Browse public repositories <ArrowUpRight aria-hidden /></Link>
            <RoomAction id="skills" />
            <RoomAction id="contact" />
          </div>
        </div>,
      );
    }
  }
  const visionProject = hackathons.find(({ tags }) => tags.includes("Computer Vision"));
  if (visionProject) {
    const diagram = workflow([
      ["Image input", "Images are the input to the computer vision pipeline described in the project record."],
      ["Hybrid CNN–ViT", "The documented project combines a convolutional neural network and a vision transformer."],
      ["Severity output", "The project describes classification across five severity grades."],
      ["Grad-CAM", "The project applies Grad-CAM to visualize which image regions influenced the classification."],
    ]);
    add(
      "projects",
      {
        id: "vision-workbench",
        title: visionProject.name,
        sign: "Computer vision",
        exhibit: { kicker: visionProject.date, diagram },
      },
      <div className={styles.content}>
        {details(visionProject.summary, visionProject.tags, visionProject.date)}
        <ArchitectureDiagram className={styles.diagrams} diagram={diagram} label="Computer vision project workflow" />
        <div className={styles.actions}>
          <Link href="/portfolio#achievements" className={styles.action}>Hackathon record <ArrowUpRight aria-hidden /></Link>
          <RoomAction id="skills" />
        </div>
      </div>,
    );
  }
  for (const project of projects) {
    add(
      "projects",
      {
        id: `project-${project.slug}`,
        title: project.title,
        exhibit: {
          kicker: project.category,
          diagram: project.architecture,
          image: project.screenshots?.find(
            ({ src }) => src.startsWith("/") && !src.startsWith("//"),
          ),
        },
      },
      <CaseStudyExhibit project={project} />,
    );
  }
  const repos = await getPublicRepos();
  for (const repo of repos?.slice(0, Math.max(0, 8 - stations.projects.length)) ?? []) {
    add(
      "projects",
      {
        id: `repo-${repo.name}`,
        title: repo.name,
        exhibit: { kicker: "PUBLIC REPOSITORY", caption: repo.language ?? undefined },
      },
      <div className={styles.content}>
        {repo.description && <p>{repo.description}</p>}
        {repo.language && <p className={styles.metadata}>{repo.language}</p>}
        <div className={styles.actions}>
          <a className={styles.action} href={repo.url} target="_blank" rel="noopener noreferrer">View source on GitHub <ArrowUpRight aria-hidden /></a>
          <RoomAction id="skills" />
        </div>
      </div>,
    );
  }
  add(
    "projects",
    { id: "repositories", title: "Public repository catalog", sign: "Repositories" },
    panels.projects,
  );
  add(
    "projects",
    {
      id: "guide-projects",
      title: "Exhibition guide",
      guide: { role: "Innovation Center", palette: "teal" },
    },
    <GuidePanel
      speech="Start at the Voice AI screen and step through an example call. The RAG exhibit follows documents through to an answer, and the computer vision display traces the Infyma AI Hackathon pipeline. The Technology Workshop lets you explore how the components fit together."
      destinations={["skills", "research", "contact"]}
    />,
  );

  const researchSigns = [
    "Agentic RAG",
    "LLM checkpointing",
    "Wireless networks",
    "NLP & wellbeing",
  ];
  const policyStudy = research.find(({ topics }) => topics.includes("Hybrid Retrieval") && topics.includes("RAGAS"));
  research.forEach((paper, index) =>
    add(
      "research",
      {
        id: `research-${index + 1}`,
        title: paper.title,
        sign: researchSigns[index],
        exhibit: {
          kicker: paper.status ?? paper.area,
          caption: paper.description,
          labels: paper.topics,
        },
      },
      <div className={styles.content}>
        {details(
          paper.description,
          paper.topics,
          [paper.status, paper.area].filter(Boolean).join(" · "),
        )}
        {paper === policyStudy && <ResearchFinding />}
        {paper.href && (
          <a className={styles.action} href={paper.href} target="_blank" rel="noopener noreferrer">
            Read publication <ArrowUpRight aria-hidden />
          </a>
        )}
      </div>,
    ),
  );
  if (policyStudy) {
    add(
      "research",
      { id: "research-methodology", title: "University policy methodology", sign: "Methodology wall", exhibit: { kicker: "HYBRID RETRIEVAL STUDY", diagram: researchMethodology } },
      <div className={styles.content}>
        <p className={styles.status}>{policyStudy.status}</p>
        <p>{policyStudy.title}</p>
        <ArchitectureDiagram diagram={researchMethodology} className={styles.diagrams} label="University policy research methodology" />
        <ResearchFinding />
        {policyStudy.href && <a href={policyStudy.href} className={styles.action} target="_blank" rel="noopener noreferrer">Read publication <ArrowUpRight aria-hidden /></a>}
        <div className={styles.actions}>
          <RoomAction id="learning" />
          <RoomAction id="contact" />
        </div>
      </div>,
    );
  }
  add(
    "research",
    {
      id: "guide-research",
      title: "Research guide",
      guide: { role: "Publication exhibits", palette: "slate" },
    },
    <GuidePanel
      speech="The central Agentic RAG display covers university policy navigation. At the methodology wall you can inspect the retrieval setup and the reported RAGAS comparison. The side exhibits cover LLM checkpointing, wireless sensor networks, and natural language processing."
      destinations={["learning", "contact"]}
    />,
  );

  experience.forEach((role, index) =>
    add(
      "experience",
      {
        id: `experience-${index + 1}`,
        title: `${role.role} at ${role.company}`,
        sign: role.company,
        exhibit: { kicker: `${role.start} – ${role.end}`, caption: role.role, labels: role.tags },
      },
      <div className={styles.content}>
        <p className={styles.status}>{role.start} – {role.end}</p>
        <RoleDetails role={role} />
      </div>,
    ),
  );
  add(
    "experience",
    { id: "career-timeline", title: "Career timeline", sign: "Career timeline", exhibit: { kicker: "ENGINEERING AND TEACHING", labels: experience.map(({ company }) => company) } },
    <CareerTimeline />,
  );

  education.forEach((degree, index) =>
    add(
      "learning",
      {
        id: `degree-${index + 1}`,
        title: degree.degree,
        exhibit: {
          kicker: degree.period,
          caption: degree.institution,
          labels: degree.status ? [degree.status] : [],
        },
      },
      details(
        degree.institution,
        [],
        [degree.period, degree.status, degree.detail].filter(Boolean).join(" · "),
      ),
    ),
  );
  add(
    "learning",
    { id: "recognition", title: "Certifications, awards and workshops", sign: "Recognition" },
    panels.learning,
  );
  add(
    "learning",
    { id: "academic-journey", title: "Academic journey", sign: "Academic archive", exhibit: { kicker: "EDUCATION AND TEACHING", labels: education.map(({ degree }) => degree) } },
    <AcademicJourney />,
  );
  certifications.forEach(({ title, issuer, date, href }, index) =>
    add(
      "learning",
      {
        id: `certification-${index + 1}`,
        title,
        exhibit: { kicker: "CERTIFICATION RECORD", caption: issuer, labels: date ? [date] : [] },
      },
      <div className={`${styles.content} ${styles.prose}`}>
        {issuer && (
          <p>
            {issuer}
            {date && ` · ${date}`}
          </p>
        )}
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className={styles.action}>
            View verification <ArrowUpRight aria-hidden />
          </a>
        )}
        <Link href="/portfolio#achievements" className={styles.action}>
          View all recognition <ArrowUpRight aria-hidden />
        </Link>
      </div>,
    ),
  );

  skillCategories.forEach((category, index) => {
    const tags = skills.filter((skill) => skill.category === category).map((skill) => skill.name);
    add(
      "skills",
      {
        id: `skill-${index + 1}`,
        title: `${category} workbench`,
        sign: category,
        exhibit: { kicker: "TECHNOLOGY STACK", labels: tags },
      },
      <div className={styles.content}>
        {details("", tags)}
        {index === 0 && <WorkshopBuilder />}
      </div>,
    );
    if (index === 0) {
      add(
        "skills",
        { id: "architecture-builder", title: "Architecture builder", sign: "Architecture builder", exhibit: { kicker: "ILLUSTRATIVE ARCHITECTURE", diagram: workflow(workshopBlueprints[0].stages) } },
        <div className={styles.content}>
          <WorkshopBuilder />
          <div className={styles.actions}><RoomAction id="projects" /></div>
        </div>,
      );
    }
  });
  add(
    "skills",
    { id: "skill-index", title: "Full technology stack", sign: "Skills index" },
    panels.skills,
  );

  add(
    "contact",
    {
      id: "contact-terminal",
      title: "Send a message",
      sign: "Contact terminal",
      exhibit: { kicker: "DIRECT ENQUIRIES", caption: personal.email },
    },
    panels.contact,
  );
  add(
    "contact",
    { id: "profiles", title: "Professional profiles", sign: "Social links" },
    <div className={styles.actions}>
      <a className={styles.action} href={personal.github} target="_blank" rel="noopener noreferrer">
        GitHub <ArrowUpRight aria-hidden />
      </a>
      <a
        className={styles.action}
        href={personal.linkedin}
        target="_blank"
        rel="noopener noreferrer"
      >
        LinkedIn <ArrowUpRight aria-hidden />
      </a>
    </div>,
  );
  add("contact", { id: "contact-resume", title: "Résumé station", sign: "Résumé" }, resume());

  const guides = [
    {
      room: "experience", id: "guide-experience", title: "Career advisor", role: "Professional Office", palette: "clay",
      speech: "Follow the timeline from full-stack development at Sapphire through machine learning at Synctom to production AI at Ran AI. The Innovation Center covers the voice and retrieval workflows behind that work.",
      destinations: ["projects", "skills", "contact"],
    },
    {
      room: "learning", id: "guide-learning", title: "Academic guide", role: "Learning Center", palette: "teal",
      speech: "The academic archive connects undergraduate computer science and the ongoing AI master’s to data science teaching and workshops at Bahria University. Take a look at the Research Lab to see the related paper exhibits.",
      destinations: ["research", "experience"],
    },
    {
      room: "skills", id: "guide-skills", title: "Workshop assistant", role: "Technology Workshop", palette: "slate",
      speech: "Start at the workbench. The architecture builder lets you follow a request through a web app, trace a document retrieval system, or inspect a voice application component by component.",
      destinations: ["projects", "experience"],
    },
    {
      room: "contact", id: "guide-contact", title: "Collaboration coordinator", role: "Communication Center", palette: "teal",
      speech: "The contact terminal lets you prepare a message about a role, a project, or a research collaboration. The professional profiles and résumé are available at the other stations.",
      destinations: ["experience", "research", "projects"],
    },
  ] satisfies { room: LocationId; id: string; title: string; role: string; palette: NonNullable<Station["guide"]>["palette"]; speech: string; destinations: LocationId[] }[];
  for (const { room, id, title, role, palette, speech, destinations } of guides) {
    add(room, { id, title, guide: { role, palette } }, <GuidePanel speech={speech} destinations={destinations} />);
  }

  return { stations, panels, repositories: repos ?? [], projectConnections };
}
