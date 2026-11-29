# Monthly Subscription and Trial Model

- Every new merchant starts with a 14-day trial when their first store is created.
- Plans are monthly. Trial status and period fields are stored in the Subscription model.
- A scheduled call to `POST /api/cron/subscriptions/expire` marks expired trial records.
- Plan pricing is intentionally not hard-coded because the owner has not approved the monthly price points yet.
- A platform billing wallet, production payment key, renewal checkout flow, webhook processing and plan-price administration must be configured before paid subscriptions can be collected.

## Wave renewal constraint

Wave's published Checkout API creates individual checkout sessions. The implementation must not claim automatic recurring debit unless Wave separately approves a recurring-payment capability for the platform. The safe initial billing design is monthly manual renewal through a new hosted Wave checkout session, with reminders and an expiry/grace policy.
