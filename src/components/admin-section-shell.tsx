"use client";

import { useEffect, useState, type ReactNode } from "react";

const sections = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "platform-operations", label: "Operations & settlements", icon: "↗" },
  { id: "store-management", label: "Store controls", icon: "▣" },
  { id: "customer-complaints", label: "Complaints", icon: "!" },
  { id: "subscription-finance", label: "Subscription finance", icon: "₳" },
  { id: "marketplace-moderation", label: "Marketplace moderation", icon: "✓" },
  { id: "users", label: "Users", icon: "♙" },
  { id: "merchants", label: "Merchants", icon: "♧" },
  { id: "stores", label: "Stores", icon: "▤" },
  { id: "orders", label: "Orders", icon: "▣" },
  { id: "subscriptions", label: "Subscriptions", icon: "↻" },
  { id: "payments", label: "Payments", icon: "◈" },
  { id: "ai-activity", label: "AI activity", icon: "✳" },
] as const;

export function AdminSectionShell({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string>("overview");

  useEffect(() => {
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) element.hidden = section.id !== active;
    }
  }, [active]);

  return <div className="mt-6 grid w-full grid-cols-1 gap-4">
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:fixed lg:left-0 lg:top-[76px] lg:z-30 lg:h-[calc(100vh-76px)] lg:w-[260px] lg:overflow-y-auto lg:rounded-none lg:border-l-0 lg:border-b-0 lg:border-t-0">
      <p className="px-3 pb-2 text-[10px] font-black uppercase tracking-[.16em] text-slate-400">Workspace</p>
      <nav aria-label="Admin sections" className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {sections.map(section => <button key={section.id} type="button" onClick={() => setActive(section.id)} aria-current={active === section.id ? "page" : undefined}
          className={"flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition sm:text-sm " + (active === section.id ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50")}>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-sm">{section.icon}</span>
          <span className="truncate">{section.label}</span>
        </button>)}
        <a href="/admin/verifications" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:text-sm"><span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100">✓</span><span>Business verification</span></a>
      </nav>
    </aside>
    <div className="min-w-0 space-y-4">{children}</div>
  </div>;
}
