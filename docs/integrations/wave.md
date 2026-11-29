# Wave Integration Design

## API facts to verify against current provider documentation

- A Wave Business account is required for API use.
- API keys are bound to a single business wallet; a platform using multiple wallets needs approval and a supported key/merchant model.
- Keys are sensitive server-side credentials and must never be exposed in browser code.
- Checkout uses `POST /v1/checkout/sessions`, followed by a browser redirect to `wave_launch_url`.
- Webhooks must be signature-verified against the raw request body, timestamp-checked and processed idempotently.
- Aggregated merchant functionality is restricted and must not be assumed available to GamShopify.

Sources: [Wave Business API](https://docs.wave.com/business), [Wave Checkout API](https://docs.wave.com/checkout), [Wave Webhooks](https://docs.wave.com/webhook).

## GamShopify implementation approach

The intended model is for each merchant to connect their own Wave Business wallet using provider-issued credentials or an approved authorization flow. Credentials must be encrypted at rest and used only server-side. The app must not ask for Wave PINs or passwords. Hosted checkout should route funds directly to the merchant where Wave's approved integration permits.

## Production launch gates

- Obtain Wave approval for this third-party SaaS use case.
- Confirm whether merchant-owned API keys may be used by GamShopify as the merchant's contracted service provider.
- Confirm GMD checkout availability, direct settlement, merchant onboarding requirements and any aggregator restrictions.
- Confirm platform subdomains are acceptable for the merchant website and checkout success/error URLs.
- Confirm webhook registration model, signing secret ownership and duplicate-event behaviour.
- Test success, failure, duplicate and delayed webhook events, API key revocation and reconciliation with approved credentials.

Do not enable live payments by default. Code is not evidence of provider approval.
