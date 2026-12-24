"use client";

import { useState } from "react";

export function AdminPayoutRetryButton({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function retry() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payouts/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not retry payout.");
      setMessage("Retry: " + String(result.status || "submitted").replaceAll("_", " "));
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not retry payout.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="min-w-28">
    <button type="button" onClick={retry} disabled={busy} className="rounded-lg border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
      {busy ? "Retrying…" : "Retry payout"}
    </button>
    {message && <p role="status" className="mt-1 max-w-36 text-[10px] text-slate-500">{message}</p>}
  </div>;
}
