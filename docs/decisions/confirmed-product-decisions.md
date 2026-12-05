# Confirmed Product and Technical Decisions

**Confirmed:** 29 November 2026

| Area | Decision |
|---|---|
| Repository visibility | Keep the GitHub repository public for now |
| Application stack | Next.js App Router, TypeScript, Tailwind CSS |
| Database and identity | PostgreSQL with Supabase Auth and Storage |
| AI | Gemini-powered structured store generation; image generation support is planned |
| Initial payment provider | Wave Business only |
| Store domains | Vendora platform subdomains only (under the verified production root domain) |
| Fulfilment | Merchant-managed delivery zones, charges, pickup and manual status updates |
| Billing | Monthly subscriptions with a 14-day trial |
| Market | Launch in The Gambia; design for international expansion |

## Implementation rules

- Merchant storefronts use a platform subdomain, for example merchant.<your-verified-vendora-domain>.com. Custom domains are excluded from the initial release.
- Wave is the only planned checkout provider for the initial release. Do not collect Wave PINs or passwords. Production checkout remains disabled until Wave approves the platform integration, sub-merchant model, domain approach and API credentials.
- The 14-day trial begins at account creation. Monthly plan amounts and limits are configurable and must be validated with merchants before commercial launch.
- Wave customer payments and Vendora subscription billing are separate financial flows. Wave recurring subscription support must not be assumed; the platform billing method must be confirmed before charging merchants.
- AI output is structured data rendered by approved application components. AI never writes executable application code or publishes without merchant approval.
- GMD is the default currency, but currency, locale and country must remain store-level settings.
- The repository remains public by explicit decision. Never commit secrets, production data or credentials.

## Current integration blockers

1. Wave must confirm SaaS/platform eligibility, merchant-level authorization, direct settlement, checkout API access, webhook signing, fees, refunds and acceptance of platform subdomains.
2. Supabase project URL, anon key and server-only service role key are required.
3. Gemini API key is required for AI generation.
4. A verified domain and DNS access are required for production subdomains and TLS.
5. A separate recurring subscription billing route must be selected if Wave cannot support the required subscription model.
