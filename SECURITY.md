# Security

The site is a public portfolio with two write-capable routes: contact and chat. There is no database of visitors.

## Assets

| Asset | Handling |
|---|---|
| `GEMINI_API_KEY` | Server only. Used by `/api/chat` |
| `RESEND_API_KEY` | Server only. Used by `/api/contact` |
| `GITHUB_TOKEN` | Server only. Optional. Raises GitHub API quota |
| `CONTACT_WEBHOOK_URL` | Server only. Receives the contact payload |
| Résumé PDF and photos | `public/`. They are meant to be downloaded |
| Portfolio facts | `src/data/`. The assistant is instructed to stay inside that text |

`NEXT_PUBLIC_*` variables are visible in the browser. The only ones in use are the site URL and the optional calendar link. Do not put a provider key behind that prefix.

## Route controls

Implemented on both handlers, with shared helpers in `@/lib/rate-limit`.

| Control | Contact | Chat |
|---|---|---|
| Cross-origin rejected | 403 | 403 |
| Body size and JSON parse | Yes | Yes |
| Per-IP limit | About 5 / hour | About 20 / 10 minutes |
| Honeypot | Field `company` | — |
| Unconfigured provider | 503, UI opens a mail draft | Feature stays off |

The rate limit is best-effort process memory. A second server instance has its own counters. That matches a single Vercel deployment well enough for a personal site and will not stop a distributed flood.

## Assistant risks

The model can still ignore instructions. The harm is a wrong sentence about a public career, not access to a private corpus. The knowledge block is the same text as the website. Do not paste private notes into `src/data/` and assume the chat route will keep them private. Anything in those files can be repeated to a visitor.

Prompt injection from the visitor can try to make the model role-play. The practical mitigation is the narrow knowledge string, the input length cap, and the rate limit. There is no tool use on this route.

## Contact risks

The webhook receives whatever passed validation, including the message body. Point `CONTACT_WEBHOOK_URL` at an endpoint you control. The honeypot drops trivial bots. It does not identify a person.

## Hosting

Deploy on Vercel with environment variables set in the project, not in git. `.env.local` stays local. The GitHub section caches the public API response for about 24 hours and falls back to a profile link if the request fails.
