# Confirmed Product Decisions

- Repository remains public during initial development.
- Stack: Next.js, TypeScript, Tailwind CSS, PostgreSQL through Supabase, Supabase Auth/Storage, Gemini.
- AI-generated store drafts and AI-assisted image generation are product capabilities. Image generation must be separately configured and cost-controlled.
- Initial payment provider: Wave only. Do not represent integration as production-ready until Wave approves the platform model and credentials are tested.
- Initial domain model: platform subdomains only; no custom domains in the first release.
- Fulfilment: merchant-configured delivery zones/fees and customer pickup.
- Vendor pricing: free access with no monthly subscription or trial; Vendora earns a 7.5% commission on successful product sales.
- Architecture must support additional countries, currencies, languages and payment providers without rewriting the core.
- Initial launch market: The Gambia; default currency GMD.
- Never store Wave PINs or passwords. Use provider-issued credentials/authorization only.
- Customer payment funds should settle directly to the merchant where Wave's approved integration permits. Do not hold or pool merchant funds.
