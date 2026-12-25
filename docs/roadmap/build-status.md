# Build Status

## Main branch baseline

The main branch contains the Supabase-backed Next.js application, merchant authentication and setup, free commission-only vendor access, AI store drafts, product creation and CSV import, public storefront and order placement, merchant order management, delivery/payment settings, platform admin overview, database migrations and CI checks.

## Reconciliation notes

Pull Request #1 was developed independently against an older base and introduces a separate Prisma data model. Its files must not be merged wholesale into the Supabase-backed main branch. Compatible documentation and product decisions are being retained; Prisma-dependent routes require deliberate porting to the existing Supabase schema before adoption.

## Still outstanding before launch

- Complete and test Wave merchant onboarding, hosted checkout, webhook verification, reconciliation and direct settlement after provider approval.
- Complete AI Store Studio editing, live preview, undo/version restore and image-generation asset management.
- Product variants, categories, stock adjustment controls and customer management.
- Delivery-zone editing and delivery-address validation.
- Subscription plan configuration, monthly pricing, billing checkout, renewals, grace periods and billing UI.
- Cross-tenant security and end-to-end tests, rate limiting, abuse protection and audit review.
- Production hosting, wildcard DNS/TLS, secrets, backups and restore rehearsal.
- Performance, accessibility, privacy, legal and operational readiness checks.

This is a working implementation, not a completed production release. Do not use for live commerce until outstanding items are resolved and verified.
