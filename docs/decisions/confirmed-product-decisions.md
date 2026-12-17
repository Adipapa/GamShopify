# Confirmed Product and Technical Decisions

**Confirmed:** 29 November 2026; updated 17 December 2026

| Area | Decision |
|---|---|
| Repository visibility | Keep the GitHub repository public for now |
| Application stack | Next.js App Router, TypeScript, Tailwind CSS |
| Database and identity | PostgreSQL with Supabase Auth and Storage |
| AI | Gemini-powered structured store generation; image generation support is planned |
| Customer checkout provider | Modem Pay Platforms, with automatic 1.75% Vendora commission on successful customer order payments |
| Subscription billing | Modem Pay hosted invoices, monthly manual renewal |
| Store domains | Vendora platform subdomains only (under the verified production root domain) |
| Fulfilment | Merchant-managed delivery zones, charges, pickup and manual status updates |
| Billing | Monthly subscriptions with a 14-day trial |
| Market | Launch in The Gambia; design for international expansion |

## Implementation rules

- Merchant storefronts use a platform subdomain, for example merchant.<your-verified-vendora-domain>. Custom domains are excluded from the initial release.
- Modem Pay Platforms is the selected customer-order payment integration. Vendora charges a 1.75% platform fee (175 basis points), configured in the merchant onboarding fee terms. Modem Pay automatically credits the platform fee to Vendora and settles the merchant share to the merchant account. Merchants must approve the fee terms; Modem Pay must approve Vendora for Platforms. Keep API keys and webhook secrets server-side. Do not collect wallet PINs or passwords.
- The 14-day trial begins at account creation. Vendora launches with one public Standard plan at D500/month (GMD), one store and up to 500 products. Legacy plan rows remain inactive for historical references.
- Subscription invoices and customer order payments are separate financial flows. A paid subscription invoice is required before an account is counted as a paying subscriber.
- Monthly renewals are invoice-based. Do not assume automatic recurring wallet or card debit.
- GMD is the default currency, but currency, locale and country must remain store-level settings.
- The repository remains public by explicit decision. Never commit secrets, production data or credentials.
