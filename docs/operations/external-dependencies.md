# External Dependencies and Launch Gates

The application can be built and tested with local development settings and Modem Pay test credentials. These items require owner/provider action before production billing:

1. Supabase project URL, public anon key and server-only service role key.
2. Gemini API key and billing/quota configuration.
3. A verified Modem Pay business account and server-side API secret key.
4. Confirmation of production GMD collection and provider fee/settlement terms for customer order payments and vendor payouts.
5. Domain ownership and DNS access for the root domain and wildcard subdomains.
6. Hosting account, environment variables, deployment configuration and production database backups.
7. Configure `CRON_SECRET` in Netlify for the hourly unpaid-order reservation lifecycle. Never put secrets in GitHub or browser-visible environment variables. Never collect merchant wallet PINs or passwords.
