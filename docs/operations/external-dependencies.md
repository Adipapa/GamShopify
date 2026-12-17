# External Dependencies and Launch Gates

The application can be built and tested with local development settings and Modem Pay test credentials. These items require owner/provider action before production billing:

1. Supabase project URL, public anon key and server-only service role key.
2. Gemini API key and billing/quota configuration.
3. A verified Modem Pay business account and server-side API secret key.
4. Modem Pay webhook signing secret and registration of the subscription webhook endpoint for invoice success and overdue events.
5. Confirmation of production GMD collection and provider fee/settlement terms for the Vendora subscription invoices.
6. Domain ownership and DNS access for the root domain and wildcard subdomains.
7. Hosting account, environment variables, deployment configuration and production database backups.
8. Configure `CRON_SECRET` in Netlify so the hourly scheduled function can reconcile trial expiry, overdue paid periods and scheduled cancellations.

Subscription billing uses monthly Modem Pay invoices. It is not an automatic recurring card or wallet debit; each renewal creates a new invoice. Never put secrets in GitHub or browser-visible environment variables. Never collect merchant Wave PINs or passwords.
