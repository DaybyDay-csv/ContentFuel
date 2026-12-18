# Security policy

## Supported version

The `main` branch is what runs in production at https://content-fuel.com. Only
the latest commit on `main` is supported.

## Reporting a vulnerability

Email **contact@content-fuel.com** with "Security" in the subject line. Please
do not open a public issue.

Include the affected endpoint or file and what an attacker could achieve. You
do not need a working exploit. You can expect an acknowledgement within three
business days and a fix or a mitigation plan for confirmed issues. Fixes are
deployed through the normal release process and credited in the commit unless
you prefer otherwise.

Safe harbor: only test with accounts and data you own or have explicit
permission to use, do not run automated scanning against production, and stop
and report immediately if you reach someone else's data.

## Security model

- **Secrets.** Every credential is a Worker secret set with `wrangler secret
  put`. None is stored in this repository, and `.dev.vars` is git-ignored.
- **Client authentication.** Email plus access code, stored as a SHA-256 hash,
  or a magic link. Sessions live in D1.
- **Admin authentication.** One access code per operator. The session carries
  the operator profile and the API decides what each profile may write.
- **Automation hooks.** Every `/api/hooks/*` endpoint requires the `X-API-KEY`
  header to match `N8N_KEY`.
- **Social tokens.** Encrypted at rest with AES-GCM under `SOCIAL_KEY`.
- **Signed downloads.** Magnet and media links carry an HMAC signature with a
  24-hour expiry.
- **Webhooks from Meta.** Verified with the HMAC signature computed with
  `META_APP_SECRET`.
- **OAuth.** The state parameter is bound to a short-lived cookie and checked
  in every callback.
- **Outbound requests.** All server-side requests go through one helper that
  only allows an explicit list of hosts, which prevents server-side request
  forgery.
- **Public forms.** Honeypot fields on the lead and magnet-download forms.
- **Agent proposals.** Results from the analysis pipeline are stored as
  proposals and applied only after approval in the admin panel.

## Known limitations

These are known, tracked and not yet implemented:

- Pages do not set a Content-Security-Policy or other security headers; they
  rely on the platform defaults.
- Public forms and the admin login have no rate limiting. The admin login
  relies on the length of the access code.
- The admin login uses shared access codes, with no second factor.

## For contributors

- Never commit a credential. If one was committed, rotate it first; removing
  it from the file is not enough because it stays in the history.
- Run `npm run validate && npm test` before every deploy.
- When versioning an n8n workflow, redact the `X-API-KEY` value before
  committing (see `n8n/README.md`).
- Follow [PRIVACY.md](PRIVACY.md): do not put real customer data in fixtures,
  seeds or tests.
