# Build Status

## Foundation branch

Implemented:
- Next.js 15 / TypeScript / Tailwind application foundation
- Responsive marketing homepage
- Supabase signup/login and callback screens
- Session refresh middleware
- Merchant dashboard shell and guided AI onboarding UI
- Gemini-backed store draft API with Zod validation
- Prisma schema for merchants, stores, products, customers, orders, payments, delivery zones, subscriptions, AI generations and audit records
- Initial public store route
- Environment template and health endpoint

Not yet complete:
- Database migrations, RLS policies and automated tenant-isolation tests
- Persisted merchant onboarding and store publishing
- Product CRUD, variants, CSV import and inventory controls
- Cart, checkout, order creation and customer order tracking
- Wave production checkout/webhooks and settlement reconciliation
- Delivery zone CRUD and fulfilment workflow
- Subscription billing integration and trial lifecycle jobs
- Super-admin console, audit viewer and operational analytics
- Image generation provider integration, quota controls and asset storage
- End-to-end tests, security review, deployment and restore rehearsal

Do not call this production-ready until the incomplete list is implemented and verified.
