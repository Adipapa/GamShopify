# GamShopify

AI-powered commerce platform for businesses in The Gambia, designed to expand into other markets.

GamShopify helps a merchant create and operate an online store without needing web-development skills. A merchant describes their business, imports or uploads products, reviews an AI-generated store, connects an available payment method, configures delivery, and publishes.

## Product areas

1. **Merchant Portal** — manage the store, products, orders, customers, payments, delivery, and reports.
2. **AI Store Builder** — generate and edit a store through natural-language instructions, with a live preview and merchant approval.
3. **Customer Storefront** — public, mobile-first shopping experience for each merchant.
4. **Platform Admin** — manage merchants, stores, plans, integrations, support, and platform operations.

These are product areas within one platform and one shared data model, not four independent systems.

## Product principles

- Make the first store publishable with as few steps as possible.
- Mobile-first, fast, and usable on low-bandwidth connections.
- AI proposes; the merchant reviews and approves.
- Never invent product prices, stock quantities, business details, or payment credentials.
- Each merchant owns their customer and order data.
- Payment providers settle funds to the merchant wherever the provider's approved integration supports it.
- Enforce tenant isolation on the server and database, not only in the interface.
- Keep the architecture extensible for additional countries, currencies, payment providers, and delivery services.

## Initial market

The Gambia. The first release should prioritize local merchants, local payment realities, Dalasi pricing, WhatsApp-friendly sharing, and practical delivery/pickup workflows.

## Documentation

- [Product requirements](docs/requirements/PRD.md)
- [Architecture overview](docs/architecture/overview.md)
- [Implementation roadmap](docs/roadmap/implementation-plan.md)

## Development status

**Stage:** Product definition and technical foundation.

No production payment integration or live merchant store is implied by this repository yet. Provider availability, merchant onboarding rules, settlement, fees, and domain requirements must be verified before implementation.

## Development

The framework and package manager will be finalized in the architecture decision record before application scaffolding. Never commit API keys, passwords, private tokens, or production customer data. Use `.env.example` for variable names and safe placeholders only.
