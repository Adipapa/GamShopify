# Confirmed Product and Technical Decisions

**Confirmed:** 29 November 2026; updated 17 December 2026

| Area | Decision |
|---|---|
| Repository visibility | Keep the GitHub repository public for now |
| Application stack | Next.js App Router, TypeScript, Tailwind CSS |
| Database and identity | PostgreSQL with Supabase Auth and Storage |
| AI | Gemini-powered structured store generation; image generation support is planned |
| Customer checkout provider | Vendora central Modem Pay merchant account, with 7.5% vendor-paid commission on product subtotal and automated net payouts to vendors' saved Wave/Afrimoney wallets |
| Monetization | Free vendor access; 7.5% commission on eligible product sales |
| Store domains | Vendora platform subdomains only (under the verified production root domain) |
| Fulfilment | Merchant-managed delivery zones, charges, pickup and manual status updates |
| Vendor pricing | No monthly subscription, no trial and no plan-based product limit |
| Market | Launch in The Gambia; design for international expansion |

## Implementation rules

- Merchant storefronts use a platform subdomain, for example merchant.<your-verified-vendora-domain>. Custom domains are excluded from the initial release.
- Customer order payments are collected into Vendora's central Modem Pay merchant balance. Vendora retains a 7.5% commission (750 basis points) on product subtotal only; delivery fees are excluded. Vendora then pays the vendor's net product proceeds plus the full delivery fee to the raw Wave or Afrimoney wallet details saved in the vendor dashboard. Vendors do not need Modem Pay sub-accounts or separate merchant accounts. Payouts must be idempotent, reconciled by transfer webhooks, and dispatched only when the balance is available. Keep API keys and webhook secrets server-side. Never collect wallet PINs or passwords.
- Vendora vendor accounts, storefronts and product catalogues are free to create and use. There are no monthly subscriptions, trial periods, plan-based product limits or subscription access gates.
- Vendora earns a 7.5% commission on successful customer order product subtotal only. Delivery fees are excluded from commission. ModemPay collection and vendor payout fees are separate transaction costs.
- Existing subscription and invoice records are retained as historical financial records only; they do not grant or restrict platform access.
- GMD is the default currency, but currency, locale and country must remain store-level settings.
- The repository remains public by explicit decision. Never commit secrets, production data or credentials.
