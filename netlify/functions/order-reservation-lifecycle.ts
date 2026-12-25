import { schedule } from "@netlify/functions";

export const handler = schedule("0 * * * *", async () => {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.URL;
  const secret = process.env.CRON_SECRET;
  if (!baseUrl || !secret) {
    console.error("[order-reservation-lifecycle] Missing NEXT_PUBLIC_APP_URL/URL or CRON_SECRET");
    return { statusCode: 500, body: "Order reservation lifecycle is not configured." };
  }
  const response = await fetch(baseUrl.replace(/\/$/, "") + "/api/orders/lifecycle", {
    method: "POST",
    headers: { Authorization: "Bearer " + secret }
  });
  const body = await response.text();
  if (!response.ok) {
    console.error("[order-reservation-lifecycle] Reconciliation failed", response.status, body);
    return { statusCode: 500, body: "Order reservation lifecycle reconciliation failed." };
  }
  console.info("[order-reservation-lifecycle] Reconciliation completed", body);
  return { statusCode: 200, body };
});
