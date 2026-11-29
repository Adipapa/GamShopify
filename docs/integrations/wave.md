# Wave Integration Design

## What the official API documentation confirms

- A Wave Business account is required for API use.
- API keys are bound to a single business wallet. A merchant network using multiple wallets needs one key per wallet.
- Keys are sensitive server-side credentials and must never be exposed in browser code.
- Checkout uses `POST /v1/checkout/sessions`, followed by a browser redirect to `wave_launch_url`.
- The checkout request includes amount, currency, success URL, error URL and a client reference.
- The optional `aggregated_merchant_id` is only available to selected aggregators with Wave permission.
- Webhooks support checkout completion and payment-failure events. Verify the raw body using the webhook signing secret, reject stale signatures and make processing idempotent.

Sources:
- [Wave Business API](https://docs.wave.com/business)
- [Wave Checkout API](https://docs.wave.com/checkout)
- [Wave Webhooks](https://docs.wave.com/webhook)

## GamShopify implementation approach

Each merchant connects their own Wave Business wallet by supplying an API key and webhook signing secret through an authenticated merchant-only form. Credentials are encrypted at rest using AES-256-GCM with a platform encryption key. The app must not ask for Wave PINs or passwords.

The merchant's API key is used only on the server to create checkout sessions for that merchant's orders. The customer is redirected to Wave's hosted checkout page. A signed webhook updates the order payment state.

## Production launch gates

- Obtain Wave approval for this third-party SaaS use case.
- Confirm that Wave permits merchant-owned keys to be used by GamShopify as the merchant's contracted service provider.
- Confirm GMD is enabled for the merchant's wallet and checkout API key.
- Confirm the platform subdomain can be used for success/error URLs and the merchant's website/domain requirements.
- Confirm each merchant can register the same GamShopify webhook endpoint with an individual signing secret.
- Test payment success, failure, duplicate webhook delivery, delayed webhook delivery and API key revocation in a Wave-approved test setup.

Do not enable live payments by default. The API code is an integration implementation, not evidence that Wave has approved GamShopify or any particular merchant.
