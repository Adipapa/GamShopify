# Monthly Subscription and Trial Model

- Every new merchant receives a 14-day trial at account creation.
- Vendora has one public monthly subscription: Standard at D500 (GMD). It includes one store and up to 500 products. Legacy Starter, Growth and Business plan rows are inactive and retained only for historical invoice references.
- The active plan catalogue is stored in `subscription_plans`; the admin dashboard reads the live catalogue rather than hard-coding prices.
- Merchants select a plan and receive a Modem Pay hosted invoice. A subscription becomes active only after a verified `paymentrequest.success` webhook.
- Renewals are monthly invoice payments. Do not describe this as automatic card or wallet debit: Modem Pay's current invoice-based subscription guidance uses a new invoice for each billing period.
- Paid invoices are the source of truth for collected subscription revenue. MRR is the monthly list price of paid, in-period subscriptions. Outstanding invoices and trials are excluded from MRR.
- The hourly Netlify scheduled function calls the protected lifecycle endpoint to expire trials, mark overdue paid periods as past due, and complete scheduled cancellations.

## Modem Pay setup

Configure these server-side Netlify environment variables:

- `MODEMPAY_SECRET_KEY`: Modem Pay API secret key.
- `MODEMPAY_PLATFORM_WEBHOOK_SECRET`: webhook signing secret from Modem Pay Developers → Webhooks.
- `CRON_SECRET`: long random secret used only by the scheduled lifecycle job.

Register `https://<production-app-host>/api/webhooks/modempay/subscriptions` as a Modem Pay webhook endpoint and enable invoice events `paymentrequest.success` and `invoice.overdue`. The webhook validates `x-modem-signature` using HMAC-SHA512 before changing subscription records.

## Accounting definitions

- **Collected subscription income:** gross invoice amounts with status `paid`.
- **MRR:** active subscriptions whose paid period has not ended, multiplied by their current monthly plan price.
- **Trial conversion:** subscription records with `trial_converted_at` set after a successful invoice payment during trial.
- **Outstanding:** invoices in `not_paid` or `overdue`.
- **Cancellations:** subscriptions with a cancellation timestamp or cancelled status.
- **Net settlement:** not inferred from gross invoices. Reconcile Modem Pay processing fees and actual settlement reports separately.
