# Platform Admin

Set `PLATFORM_ADMIN_EMAILS` to a comma-separated list of trusted operator email addresses. Admin routes require a valid Supabase session and an exact email match. Do not use a public signup role or a client-side flag for platform admin access.

The initial dashboard exposes aggregate merchant, store and order counts. Add audited admin actions and role management before delegating access.

## Vendor access and monetization

Vendora is commission-only. Vendor access does not expire and is not gated by subscription or trial status. Do not create or manage subscription plans, trial expiry jobs or recurring subscription invoices. Existing subscription records remain historical audit data only.
