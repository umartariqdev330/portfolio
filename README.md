# Muhammad Umar Tariq — AI Engineer Portfolio

Personal portfolio and technical showcase: Generative AI, Agentic AI, RAG, NLP and intelligent automation.
Light by default with a designed dark theme and a System option (toggle in the navbar, choice remembered), content-driven, with interactive architecture diagrams for every case study and an AI assistant (Gemini) that answers questions about Umar.

## Tech stack

- **Next.js 16** (App Router, Server Components by default) · **React 19** · **TypeScript**
- **Tailwind CSS v4** — design tokens in `src/app/globals.css` (`@theme`)
- **Motion** — section reveals, filters, nav indicator (respects `prefers-reduced-motion`)
- **Three.js + React Three Fiber + drei** — lazy-loaded 3D scenes (hero network, expertise ecosystem, technology constellation, case-study pipelines, contact particles). `three` is pinned to `~0.182` because newer releases log a `THREE.Clock` deprecation warning from R3F.
- **Lucide** icons · `clsx` + `tailwind-merge`
- ESLint (`eslint-config-next`) · Prettier (+ Tailwind class sorting)

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts: `npm run lint`, `npm run typecheck`, `npm run format`.

## Environment variables

Copy `.env.example` to `.env.local`. All are optional — every feature degrades cleanly without them.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata, sitemap, Open Graph. Falls back to the Vercel production domain. |
| `GEMINI_API_KEY` | Enables the "Ask about Umar" assistant and the Live AI Experiments ([free key](https://aistudio.google.com/apikey)). Server-side only. |
| `GEMINI_MODEL` | Optional preferred model; otherwise `gemini-3.8-flash` → `gemini-3.5-flash` → `gemini-2.5-flash` fallback. |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Contact form delivers real email via [Resend](https://resend.com). |
| `CONTACT_WEBHOOK_URL` | Alternative: contact form POSTs JSON to any webhook. |
| `NEXT_PUBLIC_CAL_LINK` | Booking URL (e.g. a Cal.com page). When set, a "Book a 15-minute call" button appears in Contact. |
| `GITHUB_TOKEN` | Optional; only raises the GitHub API rate limit for the GitHub section. |

With no contact provider configured the form opens the visitor's email app — it never pretends a message was sent.

## Production build

```bash
npm run build
npm run start
```

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel (framework preset: Next.js).
2. Set `NEXT_PUBLIC_SITE_URL` (and optionally `CONTACT_WEBHOOK_URL`) in Project → Settings → Environment Variables.
3. Deploy. All pages are statically generated; only `/api/contact` runs on demand.

## Updating content

All content lives in `src/data/` — no UI changes needed:

| File | Content |
| --- | --- |
| `personal.ts` | Name, links, intro, about, expertise, "currently exploring", hero diagram |
| `projects.ts` | Case studies: problem, solution, architecture diagram, implementation, results, screenshots, links |
| `experience.ts` | Roles, dates, highlights, tags |
| `skills.ts` | Skills and categories |
| `research.ts` | Research work (add `href` only for real publication URLs) |
| `education.ts` / `achievements.ts` | Degrees, awards, certifications (add `href` only for real verification URLs) |

**Live AI Experiments** (`/api/demo/rag`, `/api/demo/analyze`): a real RAG pipeline (BM25 retrieval over the portfolio documents → grounded, cited Gemini answer) and a schema-constrained JSON analyser. All AI calls are server-side, validated, same-origin only and rate-limited.

**Writing (blog)**: posts are MDX. To publish one: add an entry to `src/data/posts.ts`, then create `src/app/blog/<slug>/page.mdx` starting with `export const metadata = postMetadata("<slug>");` followed by the article. Styling comes from `src/mdx-components.tsx`. With no published posts the blog is hidden from the nav, palette and sitemap, and `/blog` returns 404 — an empty blog never ships. Set `draft: true` to keep a post hidden while writing.

**Command palette**: `Ctrl/⌘ + K` — sections, case studies, resume, links, theme, and the assistant.

**GitHub section**: repositories listed in `src/data/github.ts`, with live stats from the GitHub API (cached 24 h; falls back to a profile link).

**AI assistant**: its knowledge is generated from these same data files (`src/lib/portfolio-docs.ts`, shared with the RAG demo), so it stays in sync with the site automatically. It is instructed to answer only about Umar and never invent facts. Requests go through `/api/chat` (same-origin check, input limits, best-effort per-IP rate limit).

**3D scenes** (`src/components/three/`) are decorative supplements — every fact they show also exists as HTML. Each scene is its own chunk loaded only as it approaches the viewport, pauses when offscreen, lowers density on small/low-power devices, renders a static composition for reduced motion, reads its colours from the theme tokens, and falls back to a static SVG when WebGL is unavailable or a scene errors. Graph data lives in `src/data/ecosystem.ts`.

**Case studies** support two optional fields that render only when filled in: `meta` (role, timeline, team size, status — shown as a fact strip) and `evaluation` (how the system was measured). Add them in `src/data/projects.ts`.

**Architecture diagrams** are data: a list of `stages`, each holding one or more parallel nodes.
Consecutive stages connect automatically (lane-to-lane when counts match, otherwise fan-out/fan-in).

**Assets**

- Resume: `public/resume/Muhammad-Umar-Tariq-Resume.pdf` — detected at build time; replace the file to update it (if removed, the button falls back to `/resume`).
- Photo: `public/images/muhammad-umar-tariq.jpg` (About portrait).
- Project screenshots: put them in `public/projects/` and list them in the project's `screenshots` array.
- Repository / demo links: add to the project's `links` array.

## Project structure

```
src/
├── app/                  # routes, metadata, sitemap, robots, OG images, icon, 404/error
│   ├── api/contact/      # optional webhook-backed contact endpoint
│   ├── projects/         # /projects and /projects/[slug]
│   └── resume/
├── components/
│   ├── layout/           # navbar, mobile menu, footer
│   ├── sections/         # homepage sections
│   ├── projects/         # cards, grid + filters, case-study parts, architecture diagram, SVG visuals
│   ├── three/            # 3D scenes, SceneSlot (lazy load / fallback / pause), shared 3D utilities
│   ├── chat/             # AI assistant launcher + panel
│   ├── ui/               # button, badge, section heading, container, logo, social links
│   └── animations/       # Reveal
├── data/                 # all content
├── lib/                  # utils, motion tokens, contact validation, OG renderer
└── types/
```
