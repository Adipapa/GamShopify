# GamShopify

AI-assisted, multi-tenant e-commerce SaaS for small businesses. Launch market: The Gambia. Architecture: international-ready.

A merchant describes their business, generates a store draft, adds products, reviews the storefront, configures fulfilment and publishes to a GamShopify subdomain. Shoppers browse and submit orders. Merchants manage products and orders in one dashboard.

## Confirmed product decisions

- Public GitHub repository for now.
- Next.js App Router, TypeScript and Tailwind CSS.
- PostgreSQL, Supabase Auth and Supabase Storage.
- Gemini structured AI store generation.
- Wave Business as the only planned initial payment provider.
- Platform subdomains only; custom domains are out of initial scope.
- Merchant-managed delivery zones, delivery charges and pickup.
- Monthly subscriptions with a 14-day free trial.
- Gambia-first launch with international-ready data model.

See confirmed decisions in docs/decisions/confirmed-product-decisions.md.

## Application structure

- src/app — public landing page, merchant dashboard, storefront routes and API handlers.
- src/components — reusable merchant and storefront UI.
- src/lib — Supabase, AI, environment validation and shared utilities.
- supabase/migrations — database schema, tenant RLS and trial provisioning.
- docs — product requirements, architecture and implementation decisions.

## Run locally

1. Install Node.js 22 or newer.
2. Clone this repository and run npm install.
3. Copy .env.example to .env.local.
4. Create a Supabase project and set the URL, anon key and server-only service role key.
5. Apply migrations in supabase/migrations using the Supabase CLI or SQL editor.
6. Add a Gemini API key to enable AI generation.
7. Run npm run dev.

Do not expose SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, or Wave credentials to browser code. Never commit .env.local.

## Current implementation status

The repository contains the initial application scaffold, authentication routes, merchant/store setup, a basic dashboard, product creation, AI draft generation and approval, public storefront and order creation, delivery/payment settings, a Wave integration placeholder, trial provisioning, admin overview and CI workflow.

This is an early development build—not production-ready. The Wave API adapter is deliberately not activated pending provider approval and credentials. Billing checkout, product image uploads, CSV import, advanced storefront rendering, full order status actions, and thorough security/end-to-end testing remain to be completed.

## Required external configuration

See .env.example and docs/decisions/confirmed-product-decisions.md. Keep all credentials in managed environment variables, never in Git.
