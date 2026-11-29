# Platform Admin

Set `PLATFORM_ADMIN_EMAILS` to a comma-separated list of trusted operator email addresses. Admin routes require a valid Supabase session and an exact email match. Do not use a public signup role or a client-side flag for platform admin access.

The initial dashboard exposes aggregate merchant, store and order counts. Add audited admin actions and role management before delegating access.

## Trial lifecycle

Each new merchant receives a 14-day trial. A protected scheduled endpoint should expire trials after their end date. Configure a trusted scheduler with a server-only secret. Subscription billing and plan pricing remain configurable launch decisions.
