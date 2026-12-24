"use client";

import { useMemo, useState } from "react";

type AdminUser = {
  id: string; email: string; fullName: string; businessName: string; phone: string;
  emailConfirmedAt: string | null; bannedUntil: string | null; createdAt: string;
};

export function AdminUserManagement({ initialUsers }: { initialUsers: AdminUser[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ email: "", fullName: "", businessName: "", phone: "", accountStatus: "active" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const [cleanupMessage, setCleanupMessage] = useState("");

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return users;
    return users.filter(user => [user.email, user.fullName, user.businessName, user.phone].some(field => field.toLowerCase().includes(value)));
  }, [users, query]);

  function openEditor(user: AdminUser) {
    setEditing(user);
    setForm({
      email: user.email, fullName: user.fullName, businessName: user.businessName,
      phone: user.phone, accountStatus: user.bannedUntil && new Date(user.bannedUntil).getTime() > Date.now() ? "suspended" : "active"
    });
    setError(""); setMessage("");
  }

  async function cleanupStores() {
    const confirmed = window.confirm("This permanently deletes every store except Auto Vybe Gambia and Grind & Focus, and deletes non-admin accounts that own only removed stores. Financial history and admin accounts are protected. Continue?");
    if (!confirmed) return;
    const phrase = window.prompt('Type DELETE ALL OTHER STORES to confirm.');
    if (phrase !== "DELETE ALL OTHER STORES") return;
    setCleanupBusy(true); setCleanupMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/cleanup-stores", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: phrase })
      });
      const body = await response.json();
      if (!response.ok && response.status !== 207) throw new Error(body.error ?? "Store cleanup failed.");
      setCleanupMessage(body.message + " Stores deleted: " + body.deletedStores + "; accounts deleted: " + body.deletedUsers + "; protected accounts: " + body.protectedAccounts + "; accounts needing follow-up: " + body.failedAccounts + ".");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Store cleanup failed.");
    } finally { setCleanupBusy(false); }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/users/" + editing.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not update user.");
      setUsers(current => current.map(user => user.id === editing.id ? {
        ...user, email: body.user.email ?? form.email, fullName: form.fullName,
        businessName: form.businessName, phone: form.phone,
        bannedUntil: form.accountStatus === "suspended" ? body.user.banned_until ?? "9999-12-31T23:59:59Z" : null,
        emailConfirmedAt: body.user.email_confirmed_at ?? user.emailConfirmedAt
      } : user));
      setMessage("User account updated.");
      setEditing(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update user.");
    } finally { setBusy(false); }
  }

  return <section id="users" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:mt-8 sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Access control</p><h2 className="mt-1 text-xl font-black">User management</h2><p className="mt-1 text-sm text-slate-500">Edit account details, business profiles and account access.</p></div>
      <div className="flex flex-wrap items-center gap-3"><span className="text-sm text-slate-500">{filtered.length} of {users.length} users</span><button type="button" onClick={cleanupStores} disabled={cleanupBusy} className="rounded-xl border border-rose-300 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">{cleanupBusy ? "Cleaning stores…" : "Keep Auto Vybe & Grind only"}</button></div>
    </div>
    <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by name, email, business or phone…" className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-600" />
    <div className="mt-4 overflow-x-auto">
      <table className="admin-users-table w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Business</th><th className="px-4 py-3">Email status</th><th className="px-4 py-3">Account</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Action</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {filtered.map(user => {
            const suspended = !!user.bannedUntil && new Date(user.bannedUntil).getTime() > Date.now();
            return <tr key={user.id}>
              <td className="px-4 py-3"><p className="font-semibold text-slate-900">{user.fullName || "Unnamed user"}</p><p className="text-xs text-slate-500">{user.email}</p></td>
              <td className="px-4 py-3"><p>{user.businessName || "—"}</p><p className="text-xs text-slate-500">{user.phone}</p></td>
              <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.emailConfirmedAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{user.emailConfirmedAt ? "Confirmed" : "Unconfirmed"}</span></td>
              <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${suspended ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{suspended ? "Suspended" : "Active"}</span></td>
              <td className="px-4 py-3 text-slate-500">{new Date(user.createdAt).toLocaleDateString("en-GB")}</td>
              <td className="px-4 py-3"><button type="button" onClick={() => openEditor(user)} className="rounded-lg border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50">Edit user</button></td>
            </tr>;
          })}
          {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No matching user accounts.</td></tr>}
        </tbody>
      </table>
    </div>

    {editing && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/50 p-4">
      <form onSubmit={save} className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Super admin</p><h3 className="mt-1 text-xl font-black">Edit user account</h3><p className="mt-1 text-xs text-slate-500">Account ID: {editing.id}</p></div><button type="button" onClick={() => setEditing(null)} className="rounded-lg px-3 py-1 text-xl text-slate-500" aria-label="Close">×</button></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">Email address<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" /></label>
          <label className="text-sm font-semibold sm:col-span-2">Full name<input maxLength={100} value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" /></label>
          <label className="text-sm font-semibold sm:col-span-2">Business name<input maxLength={120} value={form.businessName} onChange={e => setForm({ ...form, businessName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" /></label>
          <label className="text-sm font-semibold">Phone number<input maxLength={40} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" /></label>
          <label className="text-sm font-semibold">Account access<select value={form.accountStatus} onChange={e => setForm({ ...form, accountStatus: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal"><option value="active">Active</option><option value="suspended">Suspended</option></select></label>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">Changing an email address confirms the new address administratively. Suspending an account blocks sign-in; reactivating it removes the ban. Super Admin access is still controlled by PLATFORM_ADMIN_EMAILS.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold">Cancel</button><button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button></div>
      </form>
    </div>}
    {message && <p role="status" className="mt-4 text-sm text-emerald-700">{message}</p>}
    {cleanupMessage && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{cleanupMessage}</p>}
  </section>;
}
