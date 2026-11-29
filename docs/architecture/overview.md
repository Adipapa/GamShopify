# GamShopify — Architecture Overview

**Status:** Proposed architecture; validate before implementation.

## 1. Architecture direction

Build one multi-tenant platform with shared authentication, business logic, and database. Separate user experiences by route and authorization—not by duplicating backend systems.

Recommended product surfaces:
- Merchant application.
- Public storefront renderer.
- Platform administration.
- AI store-building experience embedded in the merchant application.

## 2. Proposed high-level stack

A practical starting point for a solo developer:

- TypeScript throughout.
- React-based web application.
- PostgreSQL as the source of truth.
- Managed authentication and object storage.
- Server-side API routes/services for privileged operations.
- Gemini API behind a server-side AI service.
- GitHub for source control and review.
- Netlify or another compatible host for web deployment, after validating the chosen framework's runtime requirements.

The exact framework and hosting split are an architecture decision to make before scaffolding. Prefer the smallest reliable system over premature microservices.

## 3. Logical system

```text
Shopper ───────────────> Public Storefront
                              |
Merchant ──────────────> Merchant Portal
                              |
                         Application API
                              |
             ┌────────────────┼────────────────┐
             |                |                |
         PostgreSQL       AI Service      File Storage
             |                |                |
       Tenant data      Structured store   Product images,
       orders, etc.     configuration      logos, imports
             |
      Payment adapters ─────> Approved payment providers
             |
      Webhook verification and reconciliation

Platform Admin ────────> Admin routes and protected services
```

## 4. AI output contract

Do not let the model generate and execute arbitrary application code.

The AI service should return validated structured data, such as:
- Store name and description.
- Theme tokens.
- Navigation links.
- Page definitions.
- Ordered section definitions.
- Section content and image references.
- Product suggestions as drafts.

The application renders this data through a controlled library of reusable components.

Validate AI output against a schema before saving. Keep generated drafts separate from published versions. Record the prompt, model/version metadata, validation outcome, and merchant approval where appropriate.

## 5. Multi-tenancy and authorization

Every merchant-owned record must be associated with a store or tenant identifier.

Minimum rules:
- Derive the current merchant identity from the authenticated server session.
- Verify membership and role on every privileged request.
- Scope every read and write by the authorized tenant.
- Use PostgreSQL row-level security where supported, in addition to server-side authorization.
- Never trust a tenant ID supplied by the browser without checking membership.
- Keep platform-admin permissions separate from merchant roles.
- Add automated cross-tenant access tests before launch.

## 6. Initial data model

Core entities to consider:

- users
- merchants
- merchant_members
- stores
- store_domains
- store_settings
- store_themes
- store_pages
- store_versions
- products
- product_variants
- product_images
- categories
- inventory_items
- customers
- orders
- order_items
- payments
- payment_connections
- payment_events
- delivery_zones
- shipments
- discounts
- subscriptions
- ai_generations
- audit_logs

Use stable IDs, timestamps, explicit status fields, and database constraints. Add indexes for store-scoped lookups. Avoid designing every advanced feature before the MVP flows are tested.

## 7. Store rendering and domains

Resolve the incoming hostname to a verified store record. Render the matching published store configuration and products.

Do not trust a client-provided store ID to select another tenant's storefront. Domain ownership and verification are required before enabling custom domains.

## 8. Payment adapter contract

Each provider adapter should define a consistent internal interface for:
- Merchant connection/onboarding.
- Payment initiation.
- Payment status lookup.
- Webhook signature verification.
- Refund initiation where supported.
- Reconciliation/reporting where supported.

Persist provider transaction references and normalized status. Treat webhooks as untrusted until signature and transaction details are verified. Make webhook processing idempotent.

Do not store raw wallet credentials or provider passwords.

## 9. Security baseline

- Secrets only in environment variables or a managed secrets store.
- No secrets committed to Git.
- Server-side validation and authorization.
- Rate limits on authentication, AI generation, and checkout endpoints.
- File type, size, and content validation.
- Secure session and cookie settings.
- CSRF protection where applicable.
- Audit sensitive admin and payment actions.
- Backups, restore tests, dependency updates, and error monitoring.

## 10. Deployment environments

Use separate development, staging, and production configuration.

Suggested environment variable names will be documented in `.env.example`; never include actual values. Production database credentials and AI/payment keys must never be exposed to browser code.

## 11. Decisions still open

1. Next.js versus Vite-based React frontend.
2. Managed Postgres/auth provider.
3. Single application deployment versus separate storefront and dashboard deployments.
4. First approved payment integration and settlement model.
5. Initial hosting and storage provider.
6. Domain strategy and provider acceptance of platform subdomains.

Resolve these decisions based on deployment complexity, cost, and provider constraints—not preference alone.
