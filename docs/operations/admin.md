# Platform Admin

Set `PLATFORM_ADMIN_EMAILS` to a comma-separated list of trusted operator email addresses. Admin routes require a valid Supabase session and an exact email match. Do not use a public signup role or a client-side flag for platform admin access.

The initial dashboard exposes aggregate merchant, store, order and trial counts. Add audited admin actions and role management before delegating access.

## Trial lifecycle

Each new merchant receives a 14-day trial starting when their merchant workspace is created. A protected POST endpoint at `/api/cron/subscriptions/expire` marks expired trials. Configure a trusted scheduler to call it daily with `Authorization: Bearer $CRON_SECRET`. Subscription billing and plan pricing remain configurable launch decisions and are not fabricated in code.
