import webpush from "web-push";
import {createAdminClient} from "@/lib/supabase/admin";
import {env} from "@/lib/env";

type VendorPushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

/**
 * Sends a push to every browser/device registered by this merchant.
 * Missing VAPID configuration is treated as a non-fatal disabled state:
 * order creation must never fail because a notification could not be sent.
 */
export async function sendMerchantPush(ownerId: string, payload: VendorPushPayload) {
  const publicKey = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    console.warn("[merchant-push] VAPID keys are not configured; push delivery skipped.");
    return;
  }

  const admin = createAdminClient();
  const {data: subscriptions, error} = await admin
    .from("merchant_push_subscriptions")
    .select("id, endpoint, subscription")
    .eq("owner_id", ownerId);

  if (error) {
    console.error("[merchant-push] Could not load subscriptions.", error);
    return;
  }
  if (!subscriptions?.length) return;

  webpush.setVapidDetails(env.VAPID_SUBJECT, publicKey, privateKey);
  const message = JSON.stringify(payload);

  await Promise.all(subscriptions.map(async subscription => {
    try {
      await webpush.sendNotification(subscription.subscription, message);
    } catch (error) {
      const statusCode = typeof error === "object" && error !== null && "statusCode" in error
        ? Number((error as {statusCode: unknown}).statusCode)
        : 0;
      if (statusCode === 404 || statusCode === 410) {
        await admin.from("merchant_push_subscriptions").delete().eq("id", subscription.id);
        return;
      }
      console.error("[merchant-push] Delivery failed.", {subscriptionId: subscription.id, statusCode});
    }
  }));
}
