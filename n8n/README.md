# n8n workflows

Versioned definitions of the automations that drive the platform. They run on a
self-hosted n8n instance and talk to the Worker through the `/api/hooks/*`
endpoints.

The Worker has no timers. Every schedule lives here.

| File | Workflow | Schedule | Calls |
|---|---|---|---|
| `publisher.json` | ContentFlow Publisher | every 15 min | `/api/hooks/social-queue`, Instagram container and publish, `/api/hooks/social-posted` |
| `insights.json` | ContentFlow Insights | every 6 h | Instagram media fields and insights, `/api/hooks/metrics`, `/api/hooks/social-insights` |
| `audiencia.json` | ContentFlow Audiencia | every 12 h | `/api/hooks/audiencia-cola`, Instagram comments, `/api/hooks/audiencia` |
| `minichat-dm.json` | MiniChat — cola DM | every 5 min | `/api/hooks/dm-run` |
| `minichat-lectura.json` | MiniChat — lectura de audiencia | every 15 min | `/api/hooks/audiencia-run` |
| `minichat-cuidador.json` | MiniChat — cuidador | every 10 min and daily at 09:00 | `/api/health`, `/api/hooks/dm-run`, `/api/hooks/audiencia-run`, `/api/hooks/avisar`, `/api/hooks/token-refresh` |

## Redaction

These files are the reference copies, not byte-for-byte exports. Values that
must not be in the repository are replaced by markers:

- The `X-API-KEY` header value is `REDACTED_n8n_api_key_prod` or
  `REPLACE_AT_IMPORT`. The real `N8N_KEY` is entered in n8n at import time.
- Access tokens are expressions that read from the previous node, never
  literals.
- No credentials are embedded. Connections use credentials stored in the n8n
  instance.

## Importing

1. Set the Worker secret first if it changed: `npx wrangler secret put N8N_KEY`.
2. Import the JSON into n8n and replace the marker with the real key, or set
   `N8N_KEY` in the instance environment and reference it as
   `{{ $env.N8N_KEY }}`.
3. Hooks must call the canonical host. A redirect drops the `X-API-KEY` header
   and the call fails with 401.
4. After importing from the CLI, check that the workflow is active and that its
   active version matches; the CLI import can leave it inactive.

## Updating these files

Edit the workflow in the n8n UI, export it, redact the key and replace the
corresponding file in the same commit as any Worker change it depends on.
