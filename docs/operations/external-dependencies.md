# External Dependencies and Launch Gates

The application can be built and tested with local development settings and mock payment flows. These items require owner/provider action before production launch:

1. Supabase project: project URL, public anon key, server-only service role key, database connection strings.
2. Gemini API key and billing/quota configuration.
3. Wave Business/API approval, integration documentation, merchant authorization model, production credentials, webhook signing details and confirmation that each merchant can transact using a platform subdomain.
4. Wave confirmation of direct merchant settlement and any platform/reseller restrictions.
5. Domain ownership and DNS access for the platform root domain and wildcard subdomains.
6. Hosting account, environment variables, deployment configuration and production database backups.
7. Monthly subscription billing provider and merchant billing collection method. Wave merchant checkout is not automatically assumed to be approved for platform subscription collection.

Do not put secrets in GitHub. Configure them in the deployment environment. Never use merchant Wave PINs/passwords.
