# Historical Subscription Records

Vendora no longer offers monthly subscriptions or free trials. Vendor accounts, stores and product catalogues are available without subscription payment or trial expiry.

The `subscriptions`, `subscription_plans` and `subscription_invoices` tables are retained only as historical records for audit and reconciliation. They must not be used to gate access, limit products, create new invoices, or calculate current recurring revenue. Existing invoice and payment history must not be deleted as part of the subscription retirement.

Vendora's current monetization model is a 7.5% commission on successful customer order product subtotal only. Delivery fees are excluded from the commission. ModemPay collection and payout fees are separate transaction costs.
