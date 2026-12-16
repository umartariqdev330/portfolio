# API

Two Route Handlers. Both refuse cross-origin browser calls and apply an in-memory per-IP limit.

The rest of the site is server-rendered content. It does not have a public CRUD API.

## `POST /api/contact`

Validates the body, then delivers it.

| Provider | When |
|---|---|
| Resend | `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` |
| Webhook | `CONTACT_WEBHOOK_URL` receives JSON |
| Neither | The handler does not claim the message was stored. The UI falls back to the visitor's email app |

A honeypot field named `company` is part of the check. Limits live with `@/lib/rate-limit`. The contact route allows on the order of 5 requests per hour per IP.

Response `503` means no provider is configured. That is an honest failure, not a queued send.

`NEXT_PUBLIC_CAL_LINK`, when set, is only a link in the page. Booking does not pass through this route.

## `POST /api/chat`

Streams a Gemini reply for the "Ask about Umar" panel.

| Input | Constraint |
|---|---|
| Origin | Same-origin check. Cross-origin requests get 403 |
| Size | Body size and parse checks |
| Rate | About 20 requests per 10 minutes per IP |
| Knowledge | The system text is built from `src/data/` via `src/lib/portfolio-docs.ts` |
| Model | `GEMINI_MODEL`, or the fallback order `gemini-3.8-flash`, then `gemini-3.5-flash`, then `gemini-2.5-flash` |

The route exists only to answer questions about the portfolio subject. The key stays on the server. If `GEMINI_API_KEY` is unset, the panel's feature is off rather than answered with invented biography.

## Environment

Every variable in `.env.example` is optional. `NEXT_PUBLIC_SITE_URL` affects canonical URLs and is not a secret. `GITHUB_TOKEN` only raises the rate limit for the GitHub section.

There is no authentication API. The site does not have accounts.
