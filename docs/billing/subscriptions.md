# Monthly Subscription and Trial Model

- Every new merchant starts with a 14-day trial when their first store is created.
- Plans are monthly. Trial status and period fields are stored in the `subscriptions` table.
- A protected scheduled endpoint should mark expired trials and notify merchants before access changes.
- Plan pricing remains configurable and must be approved before paid billing is activated.

## Wave renewal constraint

Wave's published Checkout API creates individual checkout sessions. Do not claim automatic recurring debit unless Wave separately approves a recurring-payment capability for GamShopify. The safe initial billing design is monthly manual renewal through a new hosted Wave checkout session, with reminders and an expiry/grace policy.
