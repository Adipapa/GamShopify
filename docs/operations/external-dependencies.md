# External Dependencies and Launch Gates

The application can be built and tested with local development settings and mock payment flows. These items require owner/provider action before production launch:

1. Supabase project URL, public anon key and server-only service role key.
2. Gemini API key and billing/quota configuration.
3. Wave Business/API approval, production credentials, merchant authorization model, webhook signing details and confirmation that merchants can transact using platform subdomains.
4. Wave confirmation of direct merchant settlement and platform/reseller restrictions.
5. Domain ownership and DNS access for the root domain and wildcard subdomains.
6. Hosting account, environment variables, deployment configuration and production database backups.
7. Monthly subscription billing collection method. Wave merchant checkout is not automatically assumed to be approved for platform subscription collection.

Do not put secrets in GitHub. Configure them in the deployment environment. Never use merchant Wave PINs/passwords.
