# content.fuel — content operations platform

**Live:** https://content-fuel.com · **Private production codebase** · License: proprietary, see [LICENSE](LICENSE)

ContentFuel is the content and acquisition department of a personal brand. The client only records on camera; the platform researches the niche, writes the scripts, runs the editing workflow, schedules and publishes, measures what works and turns attention into leads.

This repository is the production source: one Cloudflare Worker (API and pages, no runtime dependencies), D1 migrations, the n8n workflow definitions and the Python automations that run next to it.

## What it does

| Area | What it is |
|---|---|
| Client portal | Every day tells the client what to record, with funnel stage and a word-by-word script on a teleprompter. Takes are uploaded by drag and drop, reviewed and tracked (`planned → grabado → editing → scheduled → published`). Clients connect Instagram, YouTube and TikTok themselves and sync their recording calendar with Google Calendar or Outlook. |
| Production workflow | A fortnightly 7/7/1 cycle (record, edit, schedule) with an engine that moves pieces between phases, script gates before a fortnight is sent, a style reference collected before onboarding and an onboarding dossier. |
| Publishing | Instagram through the Graph API (queue, container, publish, posted), YouTube long-form and TikTok content posting. Social tokens are encrypted at rest. |
| Analytics and forensics | Insights are ingested every six hours. A 0–100 virality score weighs shares, saves, comments and likes against an Instagram reference; per-client forensics break down the client's videos and competitors' videos hook by hook. |
| Mini-chat | Owned DM automation: a keyword in a comment triggers a DM with a lead magnet, an opening question and delayed follow-ups. Campaigns, magnets, an interaction inbox and funnel counters; manual or automatic send. |
| Setting copilot | An AI copilot over the sales decision tree: flows per awareness stage and a conversation inbox. Incoming messages are stored before the model runs, so drafts are visible in the panel before anything is sent. |
| Public funnel | ContentFuel's own acquisition site: VSL pages, a monthly guide with a 20-video planner, a diagnostic quiz, a free sample with a delivery page, resources, thank-you pages, an interactive demo on synthetic data and a performance analyzer. |
| Leads and attribution | Global inbox with lead states, a magnets library, signed download links, UTM attribution links, Meta Pixel and GA4 tracking from browser and server, and a daily sync of won opportunities. |
| Billing | Stripe product, prices and payment links managed from the admin panel. |
| Admin panel | Customers, onboarding, monthly plan editor, campaigns, forensics, attribution, setting, launch calendar, tracking and alerts. Write access is scoped per operator. |

## Architecture

```
Browser ──► Cloudflare Worker (src/worker.js) ── D1 (SQLite)   sessions, clients, pieces, leads, campaigns
             pages: client · admin · funnel       R2 (objects)   takes, magnets, media
                                                   Email binding  lead and delivery notifications
                ▲             ▲             ▲
      X-API-KEY │             │             │  HMAC-signed webhooks
         n8n ───┘             │             └──── Meta (comments, deauthorize, data deletion)
   6 workflows                 └──── Meta · Google · Microsoft · TikTok (OAuth and APIs)
         │ hooks
         ▼
  Python automations (scripts/) ──► LLM API · ClickUp · HighLevel · Gemini (vision) · NAS
```

The Worker has no timers of its own. n8n calls the `/api/hooks/*` endpoints on a schedule (see [n8n/README.md](n8n/README.md)).

## Repository layout

| Path | What it is |
|---|---|
| `src/worker.js` | The application: routing, auth, business logic, 200+ endpoints, the hook API and the admin API. No framework. |
| `src/pages-client.js` | Client app, login, legal pages, landing and lead-magnet landing. |
| `src/pages-admin.js` | Admin panel. |
| `src/pages-funnel.js` | Acquisition landings and thank-you pages (VSL, guide, quiz, sample). |
| `src/setting-inbox.js`, `src/setting-presets.js` | Setting copilot: inbox queue and stage presets. |
| `src/planner-tools.js`, `src/performance-tools.js`, `src/demo-tools.js` | Deterministic public tools. The same code is tested in Node and injected into the browser. |
| `src/launch-routing.js` | Routing of ContentFuel's own launch campaign, kept apart from client campaigns. |
| `src/brand.js`, `src/icons-assets.js`, `src/landing-assets.js`, `src/seo-assets.js` | Brand tokens, logo and inlined assets. |
| `migrations/` | Numbered D1 migrations, applied in order by `scripts/migra.sh`. Each file records itself in `_migraciones`. |
| `schema.sql`, `seed/demo.sql` | Legacy baseline and a fictional demo client. |
| `n8n/` | Versioned n8n workflow definitions. |
| `scripts/` | Validation gate, tests, local development, post-deploy smoke test and Python automations. |
| `wrangler.toml` | Worker configuration: routes, bindings and public vars. |

## Integrations

| Integration | Used for | Credentials |
|---|---|---|
| Instagram Graph API | OAuth, publishing, insights, comments, messaging | `IG_APP_ID`, `IG_APP_SECRET`; per-client tokens encrypted in D1 |
| Meta webhooks | Real-time comments, deauthorize and data-deletion callbacks | `META_VERIFY_TOKEN`, `META_APP_SECRET` |
| YouTube | Long-form upload and publishing | per-client tokens in D1 |
| TikTok Content Posting API | Drafts and publishing | `TT_CLIENT_KEY`, `TT_CLIENT_SECRET` |
| Google Calendar, Microsoft Outlook | Recording calendar sync | `GCAL_CLIENT_ID/SECRET`, `MSCAL_CLIENT_ID/SECRET` |
| Stripe | Product, prices, payment links | `STRIPE_SECRET_KEY` |
| OpenAI-compatible LLM (DeepSeek by default) | Setting copilot, sample generation, analysis pipeline | `LLM_API_KEY`; model name in `LLM_MODEL` |
| Cloudflare Email Sending | Lead and delivery emails | `SEND_EMAIL` binding |
| ClickUp, HighLevel, Gemini, YouTube | Editing tasks, won opportunities, media chain, reference collection | held by the automation host, not by the Worker |

## Configuration and secrets

Every secret is a Worker secret set with `npx wrangler secret put NAME`. No secret is stored in this repository. For local development they go in `.dev.vars`, which is git-ignored.

| Name | Purpose |
|---|---|
| `ADMIN_CODE`, `ANA_CODE`, `MIGUEL_CODE` | Access codes for the admin panel, one per operator. The session carries the operator profile. |
| `N8N_KEY` | Shared key for every `/api/hooks/*` endpoint, sent in the `X-API-KEY` header. |
| `SOCIAL_KEY` | AES-GCM key for social tokens at rest and HMAC key for signed download links. |
| `META_VERIFY_TOKEN`, `META_APP_SECRET` | Meta webhook verification and HMAC validation. |
| `IG_APP_ID`, `IG_APP_SECRET` | Instagram Login app. |
| `TT_CLIENT_KEY`, `TT_CLIENT_SECRET` | TikTok OAuth app. |
| `GCAL_CLIENT_ID`, `GCAL_CLIENT_SECRET` | Google Calendar OAuth app. |
| `MSCAL_CLIENT_ID`, `MSCAL_CLIENT_SECRET` | Microsoft Outlook OAuth app. |
| `STRIPE_SECRET_KEY` | Stripe API. |
| `LLM_API_KEY` | LLM API key. |
| `PUBLIC_BASE`, `PABLO_CONTACT`, `LLM_MODEL` | Public vars in `wrangler.toml`: canonical URL, contact link, model name. |

## Local development

Built and tested with Node.js 26.

```bash
npm ci
npx playwright install chromium     # once, for the browser tests
npm run dev                         # http://127.0.0.1:8793
```

`npm run dev` applies pending migrations to a local D1 stored in `.wrangler/funnel-dev` and starts the Worker against it. That database is independent of production.

## Validation and tests

```bash
npm run validate      # syntax check of every module, compiles the inline <script> of every
                      # page variant, validates emitted regexes and runs legal checks
npm test              # node --test over scripts/test-*.mjs
npm run test:browser  # browser flows of the public tools
```

Tests run offline. The Worker is exercised in-process against an in-memory SQLite database with synthetic fixtures; no test reaches production.

## Deployment

Deploys are manual and authorized by the owner. Nothing is deployed on push: the repository has no CI pipeline connected to Cloudflare.

```bash
npm run validate && npm test     # gate: both must pass
npm run migra                    # apply pending migrations to the remote D1
npx wrangler deploy
node scripts/smoke.mjs           # post-deploy smoke test: reads plus one honeypot POST
```

## Operating notes

- **Hostnames.** The canonical domain is `content-fuel.com`. The older `*.daybydayconsulting.com` hostnames still serve `/api/*` and redirect human traffic to the canonical domain. Hooks must not go through a redirect, because the redirect drops the `X-API-KEY` header.
- **Schedules.** They live in n8n, not in the Worker: DM queue every 5 minutes, audience read and publisher every 15 minutes, insights every 6 hours, audience every 12 hours, plus a watchdog every 10 minutes and a daily token refresh at 09:00.
- **Rotating `N8N_KEY`.** Set the new value with `wrangler secret put N8N_KEY` and update every n8n workflow at the same time. The definitions in `n8n/` are versioned with the key redacted.
- **R2.** `wrangler r2 object get` can report "key does not exist" for freshly written keys. Verify with list or head instead.

## Security, privacy and license

- [SECURITY.md](SECURITY.md): security model, known limitations and how to report a vulnerability.
- [PRIVACY.md](PRIVACY.md): what this repository contains and how the production service handles personal data.
- [LICENSE](LICENSE): proprietary license. Access is granted for evaluation only; nothing here is open source.
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): parts of the DM automation are ported from the MIT-licensed project FewChat and remain under its license.

## Development practice

This codebase is built with AI coding assistants. Every change goes to production through the same gate: the validation script and the test suite pass on the exact snapshot being shipped, the deploy is manual and signed off by the owner, and a smoke test runs afterwards.

A few deliberate trade-offs:

- **One dependency-free Worker** instead of a framework. Cold starts are minimal and there is no supply chain to track, at the cost of a large `worker.js`.
- **The server owns state.** Pieces move between stages only through explicit transitions in the Worker; metrics and hooks never write state directly.
- **Deterministic public tools.** The planner and the performance analyzer are pure functions with no network or model calls, so their recommendations can be explained and tested.
- **Outbound requests go through one allow-listed helper**, which blocks server-side request forgery by construction.
- **Ports are labeled.** Where logic is ported from FewChat, the comment names the upstream file and lines.
