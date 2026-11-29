# GamShopify

AI-powered multi-tenant commerce platform for merchants in The Gambia, designed for international expansion.

## Current implementation

- Next.js + TypeScript foundation and responsive public landing page
- Supabase signup/login flows and merchant workspace shell
- Validated Gemini AI store-draft endpoint and onboarding prototype
- PostgreSQL/Prisma multi-tenant commerce data model
- Wave payment connection model (production integration gated on Wave approval)
- 14-day trial and monthly subscription data model
- Merchant-managed delivery zones and pickup model
- Health endpoint and environment template

## Run locally

1. Install Node.js 20.9+.
2. Copy `.env.example` to `.env` and configure services.
3. Install dependencies: `npm install`.
4. Generate Prisma client: `npm run db:generate`.
5. Apply schema to a development database: `npm run db:push`.
6. Start: `npm run dev`.

The marketing page and health endpoint can be inspected before credentials are configured. AI generation requires a server-side Gemini key. Authentication and persistent tenant operations require configured Supabase/PostgreSQL services. Production payments require Wave approval and credentials.

## Security

- Never commit environment secrets.
- Never expose Supabase service-role keys or Gemini/Wave secrets to browser code.
- Enforce tenant ownership in server-side data access and PostgreSQL row-level security before exposing merchant data.
- Treat all AI output as untrusted draft content and validate it before rendering or publishing.
