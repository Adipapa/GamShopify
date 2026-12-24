import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export type RateLimitResult = {
  allowed: boolean;
  unavailable?: boolean;
  limit: number;
  remaining: number;
  retryAfter: number;
};

export async function enforceRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  try {
    // Netlify supplies this trusted connecting-IP header to deployed requests.
    // The X-Forwarded-For fallback is only used for local development.
    const netlifyIp = request.headers.get("x-nf-client-connection-ip")?.trim();
    const localIp = process.env.NODE_ENV !== "production"
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      : undefined;
    const ip = netlifyIp || localIp || "unknown";
    const secret = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) throw new Error("Rate limiting requires the server database key.");

    // Store only a keyed digest, never the raw client IP address.
    const digest = createHmac("sha256", secret).update(ip).digest("hex");
    const bucketKey = scope + ":" + digest;
    const db = createAdminClient();
    const { data, error } = await db.rpc("consume_api_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: limit,
      p_window_seconds: windowSeconds
    });
    if (error) throw error;

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== "boolean") throw new Error("Rate limit response was incomplete.");
    const resetAt = new Date(row.reset_at).getTime();
    const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    return {
      allowed: row.allowed,
      limit,
      remaining: Math.max(0, Number(row.remaining) || 0),
      retryAfter
    };
  } catch (error) {
    console.error("[rate-limit] enforcement unavailable", error instanceof Error ? error.message : "Unknown error");
    return { allowed: false, unavailable: true, limit, remaining: 0, retryAfter: windowSeconds };
  }
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "Cache-Control": "no-store",
    "Retry-After": String(result.retryAfter),
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining)
  };
}
