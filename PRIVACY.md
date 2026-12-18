# Privacy and data handling

## This repository

- **No personal data.** The repository contains no customer data. `seed/demo.sql`
  and the test fixtures are fictional. Do not add real names, emails, recordings,
  transcripts or exports to fixtures, seeds or tests.
- **No credentials.** Secrets are Worker secrets (see [SECURITY.md](SECURITY.md)).
- **Demo data.** The public demo runs on synthetic data only, with no API calls
  and no remote persistence.
- **Infrastructure details.** A few automation scripts contain server paths from
  the operator's own hosts. They are configuration defaults, not secrets.

## Production service (summary)

The binding privacy notice is the one published at
https://content-fuel.com/privacidad. This summary describes the same handling
from an engineering point of view.

**Controller.** The owner of content-fuel.com, named in the site's legal notice.

**Data processed, by feature**

| Data | Why | Where it lives |
|---|---|---|
| Client account: name, email, brand | Access to the portal | D1 |
| Access codes (hashed) and sessions | Authentication | D1 |
| Raw takes and edited videos | Production workflow | R2 |
| Social account tokens | Publishing and reading insights | D1, encrypted with AES-GCM |
| Scripts, plans and performance metrics | Service delivery | D1 |
| Comments, DMs and conversation state | Mini-chat and setting copilot | D1 |
| Leads: name, email, brand, message | Handling requests and sample deliveries | D1, delivered by email |
| Quiz answers | Diagnostic; no email until the visitor provides it | D1 |
| UTM attribution and download events | Measuring which content generates leads | D1 |

**Processors and third parties, depending on the features enabled**

- Cloudflare: hosting, D1 database, R2 object storage and email sending.
- Meta (Instagram and Facebook), Google (YouTube, Calendar, Gemini, Analytics)
  and Microsoft (Outlook): platform APIs and OAuth.
- TikTok: content publishing.
- Stripe: payments.
- An OpenAI-compatible LLM provider (DeepSeek by default): conversation drafts,
  sample scripts and analysis stages. Text sent to the model is limited to what
  the feature needs.
- ClickUp and HighLevel: editing tasks and won-opportunity attribution.

**Retention and rights.** Retention periods are set out in the published privacy
notice. Requests about access, deletion or any other privacy matter go to
**contact@content-fuel.com**. Meta's deauthorize and data-deletion callbacks are
handled by the platform.
