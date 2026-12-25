# Vendora — Product Requirements Document

**Status:** Initial draft  
**Initial market:** The Gambia  
**Product type:** Multi-tenant, AI-assisted commerce SaaS

## 1. Product vision

Enable a small business owner to create a professional online store and start receiving orders without hiring a developer or learning complicated e-commerce software.

The primary experience should feel like describing a business to an assistant—not configuring a website.

## 2. Users and customers

### Paying customer: merchant

Initial target segments:
- Social-media sellers who currently sell through WhatsApp, Facebook, and Instagram.
- Fashion, clothing, footwear, cosmetics, beauty, and accessories shops.
- Electronics and phone-accessory retailers.
- Homeware, gifts, groceries, and specialty retailers.
- Wholesalers, distributors, and local brands.
- Small manufacturers and businesses selling directly to consumers.

### End user: shopper

People who discover a merchant's store, browse products, place orders, choose delivery or pickup, and pay using the payment methods enabled by that merchant.

### Platform operator

The Vendora administrator responsible for merchant support, platform configuration, plans, integrations, moderation, and system health.

## 3. Core user promise

A merchant should be able to:

1. Create an account.
2. Describe their business in ordinary language.
3. Upload a logo and product catalogue—or add products later.
4. Receive an AI-generated store draft.
5. Preview and request edits by chatting with the AI.
6. Confirm business details, prices, products, and policies.
7. Configure payment and delivery options.
8. Publish and share the store link.

The merchant must be able to save progress and leave at any point.

## 4. Product areas

### A. Merchant Portal

Core navigation:
- Overview
- My Store
- AI Assistant
- Products
- Orders
- Customers
- Payments
- Delivery
- Marketing
- Reports
- Settings

Overview should prioritize a small number of useful actions:
- Store publication status.
- New and pending orders.
- Sales summary when real payment/order data exists.
- Products needing attention.
- A short setup checklist.
- A prominent AI assistant entry point.

Do not overwhelm new merchants with empty charts or advanced settings. Reveal advanced features when relevant.

### B. AI Store Builder

The builder must support:
- A plain-language business description.
- Optional industry/template selection.
- Logo and image uploads.
- Product entry by form or bulk import.
- CSV and Excel product import in the first practical release; PDF/catalogue extraction can follow after validation.
- Store theme, colors, typography, navigation, and page-section generation.
- Product title and description suggestions.
- Conversational edits such as changing colors, rearranging sections, or rewriting page copy.
- Desktop and mobile preview.
- Draft saving, version history, and undo.
- Merchant approval before publishing.

AI must not silently change prices, inventory, payment settings, delivery charges, or published content. High-impact changes require explicit confirmation.

### C. Customer Storefront

Required capabilities:
- Responsive, mobile-first storefront.
- Home page, category/product listings, product details, cart, checkout, contact/about, and policy pages.
- Search and basic filtering.
- Product variants where applicable.
- Guest checkout; customer accounts can be optional.
- Delivery or pickup selection.
- Order confirmation and order status.
- Merchant-specific branding.
- Shareable product and store links.
- Search-engine-friendly public pages.

### D. Platform Admin

Required capabilities:
- Merchant and store directory.
- View store status and plan.
- Suspend/reactivate a store with an audit trail.
- Manage commission settings and marketplace transaction controls.
- Configure payment-provider availability.
- View platform-level order and usage metrics.
- Manage support requests and operational notices.
- Review security events and audit logs.

Admin access must be protected by role-based authorization and must not be granted through ordinary merchant registration.

## 5. Merchant onboarding — critical experience

The onboarding flow should be progressive and forgiving.

### Step 1: Create account
Ask only for the information required to create and secure the account.

### Step 2: Describe the business
Use one large prompt field with an example:
" I run a clothing shop in Serrekunda selling men's and women's fashion. I want a clean, modern store. Customers can order online and choose delivery or pickup."

Ask for missing essential details conversationally rather than showing a long form.

### Step 3: Add products
Offer three clear choices:
- Upload a product catalogue.
- Add products manually.
- Skip for now and add products later.

Support multiple images and bulk import. Show an import preview and flag missing or invalid fields before saving.

### Step 4: Generate store
Generate a draft from validated structured store data. Show progress and then open a live preview.

### Step 5: Review and edit
Allow natural-language requests. Show exactly what changed. Keep undo/version history.

### Step 6: Configure checkout
Guide the merchant through available payment options and delivery/pickup settings. Clearly show which options are verified and available in their country.

### Step 7: Publish
Run a readiness check, list only blocking issues, and publish after merchant confirmation.

A merchant should be able to publish a basic catalogue/store before completing optional advanced settings. Checkout must remain disabled or clearly limited until the required payment and fulfilment settings are valid.

## 6. Payments and settlement

The platform must use a provider-adapter design so payment providers can be added without rewriting checkout.

Possible provider candidates for investigation include Wave Business and local aggregators such as Modem Pay. These are candidates only; availability and commercial terms are not assumed.

Before integrating a provider, confirm in writing:
- Whether a SaaS platform may integrate.
- Whether each merchant can have its own approved merchant account or sub-account.
- Whether settlement goes directly to each merchant.
- Whether platform-level or split settlement is supported and approved.
- KYC requirements and onboarding responsibilities.
- Supported currencies and payment methods.
- Fees, refunds, disputes, webhook behavior, and reconciliation.
- Whether platform subdomains are accepted or each merchant needs a custom domain.

Never collect or store a merchant's Wave PIN, wallet password, or provider login password. Use official authorization and credential/token flows. Do not route merchant funds through a platform-owned wallet unless the provider and applicable law explicitly permit the arrangement.

If direct merchant settlement is not supported, do not represent the integration as direct settlement. Document the limitation and assess an approved alternative before launch.

## 7. Store URLs and domains

Initial option: a platform subdomain for each store, for example:

`merchant.<your-verified-vendora-domain>`

Custom domains may be offered later as an optional feature.

Do not assume payment providers accept platform subdomains. Domain eligibility must be confirmed with each provider before making it a launch dependency.

## 8. Orders and fulfilment

MVP order lifecycle:
- Pending
- Confirmed
- Processing
- Ready for pickup / Out for delivery
- Completed
- Cancelled

Support merchant-configured delivery zones, delivery fees, pickup, and manual fulfilment updates. Avoid building a complex courier marketplace in the first release.

## 9. Monetization

Potential models to test:
- Free entry plan with strict limits.
- Paid monthly plans for more products, themes, AI usage, and features.
- Optional paid custom-domain capability.
- Optional transaction fee only if commercially and legally appropriate.

Pricing and plan limits are not finalized. Validate willingness to pay with real Gambian merchants before committing.

## 10. MVP scope

The first usable release must allow:
1. Merchant registration and secure login.
2. Merchant/store creation with strict tenant isolation.
3. AI-assisted store draft generation from a prompt.
4. Manual product management and basic CSV import.
5. Store preview and publishing.
6. Public storefront with product pages and cart.
7. Order creation and merchant order management.
8. At least one verified, working payment route—or a clearly disclosed manual payment workflow if provider approval is not ready.
9. Delivery/pickup configuration.
10. Platform admin access to manage merchants and stores.

## 11. Explicitly out of scope for the first release

- Multi-vendor marketplace where unrelated merchants share one cart.
- Native iOS/Android applications.
- Complex warehouse and accounting systems.
- Automated courier dispatch network.
- AI-generated arbitrary executable code.
- Automated price or stock changes without merchant approval.
- International tax automation before country-specific requirements are researched.

## 12. Non-functional requirements

- Mobile-first responsive design.
- Good performance on modest devices and slower connections.
- Secure authentication and role-based authorization.
- Database-enforced tenant isolation.
- Server-side validation for all important operations.
- Secure file upload validation and size limits.
- Audit trail for administrative and sensitive merchant actions.
- Backups and tested recovery procedures.
- Accessible forms, clear error messages, and sensible empty states.
- Observability for errors, latency, and payment webhook failures.
- Privacy-conscious collection and retention of customer data.

## 13. Success criteria

A non-technical pilot merchant should be able to create and publish a basic store with minimal assistance.

MVP acceptance tests:
- Merchant A cannot read or modify Merchant B's data.
- A merchant can generate, edit, preview, and publish a store.
- A shopper can browse products and submit an order.
- The merchant can find and update that order.
- Checkout only offers payment methods actually configured for that merchant.
- Payment status is verified server-side through the provider's approved API/webhook—not trusted from the browser.
- Admin actions are permission-checked and audited.
- Store pages work on common mobile screen sizes.
