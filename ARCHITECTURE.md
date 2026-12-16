# Architecture

Personal site for Muhammad Umar Tariq. One Next.js 16 app serves three ways of reading the same content.

| Route | Experience |
|---|---|
| `/` | Third-person campus. Three.js, no extra 3D packages. Walk, enter buildings, open exhibits |
| `/overview` | Miniature campus and the original guided tour |
| `/portfolio` | The same portfolio as HTML, without WebGL |

Case studies, résumé, contact, and the assistant use the same data and the same routes from every mode.

## Content

All copy lives in `src/data/`. The assistant's knowledge string is generated from those files in `src/lib/portfolio-docs.ts`, so the chat cannot drift from the page.

| File | Contents |
|---|---|
| `personal.ts` | Name, links, about |
| `projects.ts` | Case studies, optional `evaluation` notes, architecture stages |
| `experience.ts`, `skills.ts`, `research.ts` | Career, skills, research |
| `education.ts`, `achievements.ts` | Credentials. `href` only when a real verification URL exists |
| `posts.ts` plus `src/app/blog/<slug>/page.mdx` | Essays. An empty blog is omitted from nav and sitemap |

Architecture diagrams on case studies are data: a list of stages, each with parallel nodes. The component draws the edges.

## Runtime pieces

| Path | Role |
|---|---|
| `src/features/world/` | Playable campus: collision, navigation, avatar, interiors, audio |
| `src/components/three/` | Decorative case-study scenes, lazy and paused offscreen |
| `src/app/api/contact/` | Contact delivery |
| `src/app/api/chat/` | Streaming Gemini assistant |
| `src/app/projects/[slug]/` | Case study page |

The campus renderer is procedural geometry. It does not download a model pack. Interiors are built on entry and disposed on exit. Quick Portfolio stays available if WebGL fails.

## Design choices

- **One content graph, three shells.** Updating `projects.ts` updates the campus exhibit, the miniature panel, and the HTML case study.
- **The assistant is server-side.** `GEMINI_API_KEY` is not shipped to the browser. The route checks same-origin and a per-IP limit.
- **Contact never pretends.** Resend, a webhook, or a `mailto:` fallback. If nothing is configured, the form opens the visitor's mail client.
- **Motion and graphics degrade.** `prefers-reduced-motion`, a static SVG when WebGL is missing, and a quality cap when frames slip.

There is no database. GitHub stats are fetched server-side and cached for about a day (`src/data/github.ts` holds the account). See [API.md](API.md) and [SECURITY.md](SECURITY.md).
