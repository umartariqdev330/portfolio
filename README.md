# Muhammad Umar Tariq — AI Engineer Portfolio

Personal portfolio for Muhammad Umar Tariq, an AI engineer working on Generative AI, agentic systems, RAG and voice AI.

- **Explore World** (`/`) starts at the campus entrance in third person. Walk the grounds, enter the seven buildings, and interact with their portfolio exhibits. Open the map for fast travel or switch to the isometric camera outdoors.
- **Miniature Campus** (`/overview`) preserves the architectural model and guided tour from the original campus experience. It is also available from World settings.
- **Quick Portfolio** (`/portfolio`) renders the full portfolio as ordinary HTML and works without the campus or WebGL. The projects, case-study, résumé, contact and conditional assistant flows use the same routes and data as before.

## Tech stack

- **Next.js 16** (App Router, Server Components by default) · **React 19** · **TypeScript**
- **Tailwind CSS v4** — design tokens in `src/app/globals.css` (`@theme`)
- **Motion** — section reveals, filters, nav indicator (respects `prefers-reduced-motion`)
- **Three.js** renders the lazily loaded campus and handles orbit, zoom, picking, and lighting. Existing case-study visuals use React Three Fiber and drei. The campus adds no package dependencies.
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

| Variable                                                   | Purpose                                                                                                    |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                     | Canonical URL for metadata, sitemap, Open Graph. Falls back to the Vercel production domain.               |
| `GEMINI_API_KEY`                                           | Enables the "Ask about Umar" assistant ([free key](https://aistudio.google.com/apikey)). Server-side only. |
| `GEMINI_MODEL`                                             | Optional preferred model; otherwise `gemini-3.8-flash` → `gemini-3.5-flash` → `gemini-2.5-flash` fallback. |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Contact form delivers real email via [Resend](https://resend.com).                                         |
| `CONTACT_WEBHOOK_URL`                                      | Alternative: contact form POSTs JSON to any webhook.                                                       |
| `NEXT_PUBLIC_CAL_LINK`                                     | Booking URL (e.g. a Cal.com page). When set, a "Book a 15-minute call" button appears in Contact.          |
| `GITHUB_TOKEN`                                             | Optional; only raises the GitHub API rate limit for the GitHub section.                                    |

With no contact provider configured the form opens the visitor's email app — it never pretends a message was sent.

## Production build

```bash
npm run build
npm run start
```

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel (framework preset: Next.js).
2. Set `NEXT_PUBLIC_SITE_URL` (and optionally `CONTACT_WEBHOOK_URL`) in Project → Settings → Environment Variables.
3. Deploy with the existing Next.js preset. The contact and chat handlers run on demand. The GitHub listing uses the existing daily server-side cache.

## Updating content

All content lives in `src/data/` — no UI changes needed:

| File                               | Content                                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| `personal.ts`                      | Name, links, intro, about, expertise, "currently exploring", hero diagram                          |
| `projects.ts`                      | Case studies: problem, solution, architecture diagram, implementation, results, screenshots, links |
| `experience.ts`                    | Roles, dates, highlights, tags                                                                     |
| `skills.ts`                        | Skills and categories                                                                              |
| `research.ts`                      | Research work (add `href` only for real publication URLs)                                          |
| `education.ts` / `achievements.ts` | Degrees, awards, certifications (add `href` only for real verification URLs)                       |

**Writing (blog)**: posts are MDX. To publish one: add an entry to `src/data/posts.ts`, then create `src/app/blog/<slug>/page.mdx` starting with `export const metadata = postMetadata("<slug>");` followed by the article. Styling comes from `src/mdx-components.tsx`. With no published posts the blog is hidden from the nav, palette and sitemap, and `/blog` returns 404 — an empty blog never ships. Set `draft: true` to keep a post hidden while writing.

**Command palette**: `Ctrl/⌘ + K` — sections, case studies, resume, links, theme, and the assistant.

**GitHub section**: public repositories and live stats from the GitHub API (cached 24 h; falls back to a profile link). Set the account and exclusions in `src/data/github.ts`.

**AI assistant**: its knowledge is generated from these same data files (`src/lib/portfolio-docs.ts`), so it stays in sync with the site automatically. It is instructed to answer only about Umar. Requests go through `/api/chat` (same-origin check, input limits, best-effort per-IP rate limit).

**3D scenes** (`src/components/three/`) are decorative supplements — every fact they show also exists as HTML. Each scene is its own chunk loaded only as it approaches the viewport, pauses when offscreen, lowers density on small/low-power devices, renders a static composition for reduced motion, reads its colours from the theme tokens, and falls back to a static SVG when WebGL is unavailable or a scene errors. Graph data lives in `src/data/ecosystem.ts`.

**Case studies** support two optional fields that render only when filled in: `meta` (role, timeline, team size, status — shown as a fact strip) and `evaluation` (how the system was measured). Add them in `src/data/projects.ts`.

**Architecture diagrams** are data: a list of `stages`, each holding one or more parallel nodes.
Consecutive stages connect automatically (lane-to-lane when counts match, otherwise fan-out/fan-in).

**Assets**

- Resume: `public/resume/Muhammad-Umar-Tariq-Resume.pdf` — detected at build time; replace the file to update it (if removed, the button falls back to `/resume`).
- Photo: `public/images/muhammad-umar-tariq.jpg` (About portrait).
- Type: [Geist and Geist Mono](https://github.com/vercel/geist-font) 1.7.0, served locally from `src/app/fonts` under the included SIL Open Font License.
- Project screenshots: put them in `public/projects/` and list them in the project's `screenshots` array.
- Repository / demo links: add to the project's `links` array.

## Playing the campus

| Action                       | Desktop                          | Touch                      |
| ---------------------------- | -------------------------------- | -------------------------- |
| Move                         | W/A/S/D or arrow keys            | Left joystick              |
| Walk to a point              | Click walkable ground            | Tap walkable ground        |
| Run                          | Hold Shift                       | Run toggle                 |
| Look and zoom                | Drag the scene and use the wheel | Drag and pinch the scene   |
| Use a nearby door or exhibit | E                                | Tap the interaction prompt |
| Open the campus map          | M                                | Minimap button             |
| Reset to a safe spawn        | R                                | Reset button               |
| Close the current panel      | Escape                           | Close button               |

Choose a landmark on the map to see the walking route, start walking there, or fast travel to the entrance. The recruiter, research, client, and complete campus tours use the same paths. Manual movement stops automatic walking. Open World settings to change camera sensitivity, invert vertical look, switch view modes, or enable sound. The optional audio uses locally synthesized sounds and starts only after the visitor enables it. Camera and navigation preferences stay in this browser.

For direct access to information, open Quick Portfolio or use a bookmarked section such as `/#research`.

## Maintaining the campus

- `src/features/world/locations.ts` defines the destination IDs, model coordinates, labels and map colors. In the miniature overview, this is also the guided tour order. Links such as `/#research`, `/#contact` and the existing `/#work` bookmark open their corresponding panels.
- `exploration-scene.ts` owns the render loop, camera modes, lighting, door transitions and proximity prompts. `exploration-motion.ts` moves a ground-following player capsule and sweeps the follow camera against the same colliders. The third-person camera turns toward actual lateral motion while held input keeps its original movement basis.
- `exploration-navigation.ts` plans click-to-move and destination routes against the same floor heights, steps, boundaries and obstacles used by the controller. `exploration-preferences.ts` defines the camera defaults and tour stops. `exploration-audio.ts` synthesizes opt-in ambience, movement, and door sounds without audio downloads.
- `exploration-outdoors.ts` adapts the original buildings, paths and terrain for walking. Door thresholds, ramps, the pond bridge, landscaping and safe approach points are defined in this module. `exploration-streetscape.ts` adds the approach road, crossing, parking, bike stands, and study seating.
- `exploration-avatar.ts` creates the original skinned character and procedural gait. Its animation matches the measured ground speed, and the legs use inverse kinematics to place the feet. No avatar models or animation assets are downloaded.
- `exploration-interiors.ts` builds distinct rooms with their own furnishings, station positions, wall and furniture colliders, and a safe spawn. The interior module loads on approach, and individual rooms are constructed on entry and disposed on exit. Doors use a short transition into a separate room environment.
- `exploration-content.tsx` pairs room exhibits and guide dialogue with content from `src/data/` and the existing repository source. Add a station by registering its ID, title and content under the building. The interior places its exhibits from this registry. New project case studies use the existing content file and detail route.
- `location-content.tsx` renders server-side panels from `src/data` and the existing contact and GitHub integrations. Update those data sources to change both presentation modes. Publishing a case study still uses the project data and the existing `/projects/[slug]` route.
- `buildings.ts` and `environment.ts` contain original, procedural Three.js geometry. They have no third-party models, textures, or asset downloads. The site reuses the repository’s existing owner-provided photos and résumé. Neither the reference site's artwork nor its assets are bundled.
- To add a location, add an ID and its data to the registry, give it a building constructor and panel component, and put it in the directory with an icon. Reserve space in the environment and check the overview and focus framing on small and large screens.
- `campus-scene.ts` controls the optional miniature camera. Both modes let visitors save a graphics preference. The playable mode caps pixel ratio, uses baked outdoor shadows when available, and reduces quality and idle rendering when Auto measures slow frames.
- The renderer stops ambient animation when the page is hidden, a panel is open, the map is offscreen, reduced motion is requested, or Auto detects sustained slow frames at Low quality. Buildings and terrain are batched by material, repeated plants are instanced, and static shadows update only when needed. The directory and Quick Portfolio are available while the renderer initializes and when WebGL fails.

## Verification

Run `npm run lint`, `npm run typecheck`, and `npm run build`. Use `npm run start` to verify the production build. Walk from the entrance to the Innovation Center, view a project, exit, and visit a paper in the Research Lab. Check all entrances, room exits, map fast travel, touch controls and the WebGL fallback. Check résumé access, contact validation, browser history, reduced motion and Quick Portfolio without JavaScript.

The Innovation Center includes documented production work and a public repository catalog. Individual case studies are generated when `projects.ts` includes entries, and the live GitHub preview depends on the GitHub API. Research records display their stored publication statuses and links. Actual email delivery requires a configured provider.

## Project structure

```
src/
├── app/                  # routes, metadata, sitemap, robots, OG images, icon, 404/error
│   ├── api/contact/      # optional webhook-backed contact endpoint
│   ├── projects/         # /projects and /projects/[slug]
│   ├── portfolio/        # /portfolio, full conventional HTML view
│   ├── overview/         # /overview, original miniature experience and tour
│   └── resume/
├── features/world/      # playable renderer, collisions, character, interiors, HUD and miniature tour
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
