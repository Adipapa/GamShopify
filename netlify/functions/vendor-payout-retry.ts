import { schedule } from "@netlify/functions";

export const handler = schedule("*/5 * * * *", async () => {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.URL;
  const secret = process.env.CRON_SECRET;
  if (!baseUrl || !secret) {
    console.error("[vendor-payout-retry] Missing NEXT_PUBLIC_APP_URL/URL or CRON_SECRET");
    return { statusCode: 500, body: "Vendor payout retry is not configured." };
  }
  const response = await fetch(baseUrl.replace(/\\/$/, "") + "/api/cron/vendor-payouts", {
    method: "POST",
    headers: { Authorization: "Bearer " + secret }
  });
  const body = await response.text();
  if (!response.ok) {
    console.error("[vendor-payout-retry] Reconciliation failed", response.status, body);
    return { statusCode: 500, body: "Vendor payout retry failed." };
  }
  console.info("[vendor-payout-retry] Reconciliation completed", body);
  return { statusCode: 200, body };
});
