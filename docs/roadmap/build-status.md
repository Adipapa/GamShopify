# Build Status

## Current implementation branch

Implemented in the current branch:
- Next.js 15 / TypeScript / Tailwind application foundation and responsive marketing homepage
- Supabase signup/login, callback and session refresh
- Merchant onboarding with Gemini-generated store drafts and a 14-day trial record
- AI-generated suggested products saved as unpublished drafts
- Prisma commerce data model for merchants, memberships, stores, products, customers, orders, payments, delivery zones, subscriptions, AI usage and payment events
- Authenticated merchant product CRUD, product publication toggle and CSV import (up to 500 rows)
- AI product image generation through Gemini and Supabase Storage, with daily usage caps
- Merchant order management and fulfilment status updates
- Public storefront, cart, customer order submission, delivery zone fees and pickup
- Merchant-specific Wave API credentials encrypted at rest, hosted checkout session creation and signed/idempotent webhook processing
- Platform subdomain routing and public order status page
- Platform admin overview and merchant list, plus protected trial-expiry endpoint
- CI workflow for Prisma validation, TypeScript checking and production build

## Still outstanding before launch

- Verify and resolve all current CI failures/warnings; run end-to-end tests
- Create and apply production database migrations; configure tenant isolation and perform a security review
- Complete AI Store Studio editing, live preview, undo/version restore and image-generation asset management
- Product variants, categories, stock adjustment controls and customer management
- Complete delivery-zone editing and delivery-address validation
- Subscription plan configuration, monthly pricing, billing checkout, renewals, grace periods and customer billing UI
- Confirm Wave's written approval, GMD checkout support, merchant key use in a SaaS, direct settlement and platform subdomain acceptance
- Test all Wave success/failure/retry/refund/reconciliation paths using approved credentials
- Super-admin actions, support tools, platform analytics and audit review
- Production hosting, wildcard DNS/TLS, secrets, storage policies, backups and restore rehearsal
- Performance, accessibility, privacy, legal and operational readiness checks

This branch is a working implementation draft. It is not a completed eight-stage build and must not be used for live commerce until the outstanding items are resolved and verified.
