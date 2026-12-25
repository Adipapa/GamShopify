# Vendora

AI-assisted, multi-tenant e-commerce SaaS for small businesses. Launch market: The Gambia. Architecture: international-ready.

A merchant describes their business, generates a store draft, adds products, reviews the storefront, configures fulfilment and publishes to a Vendora subdomain. Shoppers browse and submit orders. Merchants manage products and orders in one dashboard.

## Confirmed product decisions

- Public GitHub repository for now.
- Next.js App Router, TypeScript and Tailwind CSS.
- PostgreSQL, Supabase Auth and Supabase Storage.
- Gemini structured AI store generation.
- Wave Business as the only planned initial payment provider.
- Platform subdomains only; custom domains are out of initial scope.
- Merchant-managed delivery zones, delivery charges and pickup.
- Free vendor accounts with no monthly subscription or trial; Vendora earns a 7.5% commission on successful product sales.
- Gambia-first launch with international-ready data model.

See confirmed decisions in docs/decisions/confirmed-product-decisions.md.

## Application structure

- src/app — public landing page, merchant dashboard, storefront routes and API handlers.
- src/components — reusable merchant and storefront UI.
- src/lib — Supabase, AI, CSV parsing, environment validation and shared utilities.
- supabase/migrations — tenant schema/RLS, historical billing schema, media storage and atomic checkout.
- docs — product requirements, architecture, roadmap and implementation decisions.

## Implemented foundation

- Public marketing landing page and responsive merchant portal.
- Supabase email/password signup and login routes.
- Merchant profile and store creation.
- Free merchant onboarding with no subscription or trial.
- AI prompt-to-store draft generation with schema validation, version saving and merchant approval before applying.
- Product creation with image uploads and CSV import preview/validation.
- Published store route and platform-subdomain rewrite.
- Public product catalogue, cart and customer order submission.
- Atomic database checkout that revalidates product prices and locks/decrements inventory.
- Merchant order list and status updates.
- Delivery and Wave settings screens.
- Protected admin overview.
- GitHub Actions typecheck, lint and production build workflow.

## Run locally

1. Install Node.js 22 or newer.
2. Clone this repository and run npm install.
3. Copy .env.example to .env.local.
4. Create a Supabase project and set the URL, anon key and server-only service role key.
5. Apply migrations in supabase/migrations using the Supabase CLI or SQL editor.
6. Add a Gemini API key to enable AI generation.
7. Set NEXT_PUBLIC_ROOT_DOMAIN to your production root domain when configuring wildcard subdomains.
8. Run npm run dev.

Do not expose SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, or Wave credentials to browser code. Never commit .env.local.

## Current status and launch blockers

The initial code foundation passes the repository's GitHub Actions typecheck, lint and production build workflow. This does not mean it has been security-reviewed, deployed, or tested against a live Supabase project.

Not yet production-ready:
- Wave checkout is a guarded placeholder. Production integration needs Wave's written SaaS approval, merchant connection model, API credentials, webhook contract, settlement confirmation and acceptance of the configured Vendora store domain.
- Vendor subscriptions and trials have been removed. Historical subscription invoices and records are retained for audit only.
- AI image generation and conversational post-generation editing are not implemented.
- The storefront renderer is a basic initial theme; generated section layouts, advanced themes and SEO controls need further work.
- Delivery-zone CRUD, automated customer notifications, refunds, product editing/archiving, variants and richer inventory tools remain to be completed.
- Add rate limiting, abuse protection, end-to-end tests, cross-tenant security tests, backup/restore checks and production monitoring before onboarding live merchants.
- A dependency audit currently reports two vulnerabilities; review and resolve them before production release.

## External configuration required

See .env.example and docs/decisions/confirmed-product-decisions.md. Required services: Supabase, Gemini, a verified domain with wildcard DNS/TLS, and Wave Business approval. Keep all credentials in managed environment variables, never in Git.
