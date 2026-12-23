"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductForm } from "@/components/product-form";
import { StoreBrandingForm } from "@/components/store-branding-form";

type Store = {
  id: string; name: string; slug: string; description: string | null;
  category: string | null; contact_email: string | null; contact_phone: string | null;
  business_address: string | null; delivery_enabled: boolean; pickup_enabled: boolean;
  return_policy: string | null; terms: string | null; logo_url: string | null;
  theme: { template?: string } | null; setup_step: number; setup_completed_at: string | null;
};
type Merchant = { business_name: string; phone: string | null } | null;

const steps = [
  "Store details", "Appearance", "Products", "Payments",
  "Delivery", "Business information", "Review"
];
const categories = [
  "Clothing & Fashion", "Electronics", "Beauty & Personal Care", "Food & Groceries",
  "Home & Furniture", "Health & Wellness", "Automotive", "Arts & Crafts",
  "Sports & Outdoors", "Other"
];

export function MerchantOnboardingWizard({ store, merchant, initialProductCount, initialStep, purchasedTemplates = [] }: {
  store: Store; merchant: Merchant; initialProductCount: number; initialStep?: number; purchasedTemplates?: string[];
}) {
  const [step, setStep] = useState(Math.min(3, Math.max(0, initialStep ?? (store.setup_step >= 6 ? 3 : store.setup_step >= 4 ? 2 : store.setup_step >= 2 ? 1 : 0))));
  const [productCount, setProductCount] = useState(initialProductCount);
  const [name, setName] = useState(store.name ?? merchant?.business_name ?? "");
  const [slug, setSlug] = useState(store.slug ?? "");
  const [description, setDescription] = useState(store.description ?? "");
  const [category, setCategory] = useState(store.category ?? "");
  const [contactEmail, setContactEmail] = useState(store.contact_email ?? "");
  const [contactPhone, setContactPhone] = useState(store.contact_phone ?? merchant?.phone ?? "");
  const [businessAddress, setBusinessAddress] = useState(store.business_address ?? "");
  const [deliveryEnabled, setDeliveryEnabled] = useState(store.delivery_enabled ?? false);
  const [pickupEnabled, setPickupEnabled] = useState(store.pickup_enabled ?? false);
  const [returnPolicy, setReturnPolicy] = useState(store.return_policy ?? "");
  const [terms, setTerms] = useState(store.terms ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dreamy-scone-c871c6.netlify.app";

  async function saveProgress(nextStep: number, complete = false) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/store/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, slug, description, category, contactEmail, contactPhone,
          businessAddress, deliveryEnabled, pickupEnabled, returnPolicy, terms,
          step: complete ? 7 : nextStep, complete
        })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save your progress.");
      if (complete) {
        window.location.href = "/dashboard/preview";
        return;
      }
      setStep(nextStep);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your progress.");
    } finally {
      setBusy(false);
    }
  }

  function continueFromDetails() {
    if (!name.trim() || !slug.trim() || !category) {
      setError("Enter your store name, web address and business category.");
      return;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3) {
      setError("Use 3–48 lowercase letters, numbers and hyphens for your store address.");
      return;
    }
    void saveProgress(1);
  }

  function continueFromDelivery() {
    if (!deliveryEnabled && !pickupEnabled) {
      setError("Choose at least one fulfilment option: delivery or customer pickup.");
      return;
    }
    if (deliveryEnabled && !businessAddress.trim()) {
      setError("Enter your business or dispatch address when delivery is enabled.");
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {\n      setError("Add at least one customer contact method: email or phone.");\n      return;\n    }\n    void saveProgress(3);
  }

e client";

import { useState } from "react";
import Link from "next/link";
import { ProductForm } from "@/components/product-form";
import { StoreBrandingForm } from "@/components/store-branding-form";

type Store = {
  id: string; name: string; slug: string; description: string | null;
  category: string | null; contact_email: string | null; contact_phone: string | null;
  business_address: string | null; delivery_enabled: boolean; pickup_enabled: boolean;
  return_policy: string | null; terms: string | null; logo_url: string | null;
  theme: { template?: string } | null; setup_step: number; setup_completed_at: string | null;
};
type Merchant = { business_name: string; phone: string | null } | null;

const steps = [
  "Store details", "Appearance", "Products", "Payments",
  "Delivery", "Business information", "Review"
];
const categories = [
  "Clothing & Fashion", "Electronics", "Beauty & Personal Care", "Food & Groceries",
  "Home & Furniture", "Health & Wellness", "Automotive", "Arts & Crafts",
  "Sports & Outdoors", "Other"
];

export function MerchantOnboardingWizard({ store, merchant, initialProductCount, initialStep, purchasedTemplates = [] }: {
  store: Store; merchant: Merchant; initialProductCount: number; initialStep?: number; purchasedTemplates?: string[];
}) {
  const [step, setStep] = useState(Math.min(3, Math.max(0, initialStep ?? (store.setup_step >= 6 ? 3 : store.setup_step >= 4 ? 2 : store.setup_step >= 2 ? 1 : 0))));
  const [productCount, setProductCount] = useState(initialProductCount);
  const [name, setName] = useState(store.name ?? merchant?.business_name ?? "");
  const [slug, setSlug] = useState(store.slug ?? "");
  const [description, setDescription] = useState(store.description ?? "");
  const [category, setCategory] = useState(store.category ?? "");
  const [contactEmail, setContactEmail] = useState(store.contact_email ?? "");
  const [contactPhone, setContactPhone] = useState(store.contact_phone ?? merchant?.phone ?? "");
  const [businessAddress, setBusinessAddress] = useState(store.business_address ?? "");
  const [deliveryEnabled, setDeliveryEnabled] = useState(store.delivery_enabled ?? false);
  const [pickupEnabled, setPickupEnabled] = useState(store.pickup_enabled ?? false);
  const [returnPolicy, setReturnPolicy] = useState(store.return_policy ?? "");
  const [terms, setTerms] = useState(store.terms ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dreamy-scone-c871c6.netlify.app";

  async function saveProgress(nextStep: number, complete = false) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/store/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, slug, description, category, contactEmail, contactPhone,
          businessAddress, deliveryEnabled, pickupEnabled, returnPolicy, terms,
          step: complete ? 7 : nextStep, complete
        })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save your progress.");
      if (complete) {
        window.location.href = "/dashboard/preview";
        return;
      }
      setStep(nextStep);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your progress.");
    } finally {
      setBusy(false);
    }
  }

  function continueFromDetails() {
    if (!name.trim() || !slug.trim() || !category) {
      setError("Enter your store name, web address and business category.");
      return;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3) {
      setError("Use 3–48 lowercase letters, numbers and hyphens for your store address.");
      return;
    }
    void saveProgress(1);
  }

  function continueFromDelivery() {
    if (!deliveryEnabled && !pickupEnabled) {
      setError("Choose at least one fulfilment option: delivery or customer pickup.");
      return;
    }
    if (deliveryEnabled && !businessAddress.trim()) {
      setError("Enter your business or dispatch address when delivery is enabled.");
      return;
    }
    if (!contactEmail.trim() && !contactPhone.trim()) {\n      setError("Add at least one customer contact method: email or phone.");\n      return;\n    }\n    void saveProgress(3);
  }

  function continueFromContact() {
    if (!contactEmail.trim() && !contactPhone.trim()) {
      setError("Add at least one customer contact method: email or phone.");
      return;
    }
    void saveProgress(6);
  }

  return (
    <section className="mt-4 sm:mt-8">
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
        <p className="text-sm font-semibold text-slate-600">Step {step + 1} of {steps.length}</p>
        <p className="text-sm font-bold text-blue-700">{Math.round(((step + 1) / steps.length) * 100)}% setup</p>
      </div>
      <div className="mb-5 grid grid-cols-4 gap-1.5 sm:mb-8" aria-label="Store setup progress">
        {steps.map((label, index) => (
          <button key={label} type="button" onClick={() => index < step && setStep(index)}
            title={label} aria-label={label} aria-current={step === index ? "step" : undefined}
            className={`h-2 rounded-full ${index <= step ? "bg-blue-600" : "bg-slate-200"} ${index < step ? "cursor-pointer" : "cursor-default"}`} />
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700">Prepare your webshop</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">{steps[step]}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Add the essentials first. Payment connections and detailed business policies can be completed later in Settings.</p>

        {step === 0 && <div className="mt-7 grid gap-5">
          <label className="block text-sm font-bold">Store name
            <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="e.g. Mariama Fashion" />
          </label>
          <label className="block text-sm font-bold">Store web address
            <div className="mt-2 flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
              <input required minLength={3} maxLength={48} value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 font-normal" />
              <span className="break-all bg-slate-50 px-3 py-2 text-xs text-slate-600">/{slug || "your-store"}</span>
            </div>
            <span className="mt-1 block text-xs font-normal text-slate-500">Your store will be available at https://{rootDomain}/shop/{slug || "your-store"}.</span>
          </label>
          <label className="block text-sm font-bold">Business category
            <select required value={category} onChange={e => setCategory(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal">
              <option value="">Choose a category</option>
              {categories.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold">Store description
            <textarea rows={4} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="Tell customers what makes your business special." />
          </label>
        </div>}

        {step === 1 && <div className="mt-5">
          <div className="mb-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            Add your first product to make your webshop ready for customers. You can add and manage more products later.
            <p className="mt-2 font-bold">{productCount} product{productCount === 1 ? "" : "s"} added</p>
          </div>
          <ProductForm storeId={store.id} onSaved={() => setProductCount(count => count + 1)} />
        </div>}

        {step === 2 && <div className="mt-7 space-y-5">
          <p className="text-sm text-slate-600">Choose how customers can receive their orders. You can change these settings later.</p>
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
            <input type="checkbox" checked={deliveryEnabled} onChange={e => setDeliveryEnabled(e.target.checked)} className="mt-1 h-4 w-4" />
            <span><strong className="block text-sm">Offer delivery</strong><span className="mt-1 block text-xs text-slate-500">Deliver orders to customers in your service areas.</span></span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
            <input type="checkbox" checked={pickupEnabled} onChange={e => setPickupEnabled(e.target.checked)} className="mt-1 h-4 w-4" />
            <span><strong className="block text-sm">Customer pickup</strong><span className="mt-1 block text-xs text-slate-500">Allow customers to collect orders from your location.</span></span>
          </label>
          {deliveryEnabled && <label className="block text-sm font-bold">Business or dispatch address
            <textarea rows={3} value={businessAddress} onChange={e => setBusinessAddress(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="Enter your delivery starting point or business address." />
          </label>}
        </div>}

        {step === 2 && <div className="mt-7 grid gap-5">
          <label className="block text-sm font-bold">Customer support email
            <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="hello@yourbusiness.com" />
          </label>
          <label className="block text-sm font-bold">Customer support phone
            <input type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="+220 XXX XXXX" />
          </label>
          <label className="block text-sm font-bold">Return and refund policy (optional)
            <textarea rows={3} maxLength={3000} value={returnPolicy} onChange={e => setReturnPolicy(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="Explain your return and refund terms." />
          </label>
          <label className="block text-sm font-bold">Terms and conditions (optional)
            <textarea rows={3} maxLength={3000} value={terms} onChange={e => setTerms(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" placeholder="Add any terms customers should know." />
          </label>
        </div>}

        {step === 3 && <div className="mt-7 space-y-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <h2 className="font-bold">Store details</h2>
            <p className="mt-2 text-sm text-slate-600">{name} · {category}</p>
            <p className="mt-1 break-all text-xs text-slate-500">{rootDomain}/shop/{slug}</p>
            <p className="mt-2 text-sm text-slate-600">{description || "No description added."}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <h2 className="font-bold">Products</h2>
            <p className="mt-2 text-sm text-slate-600">{productCount} product{productCount === 1 ? "" : "s"} added</p>
            {productCount === 0 && <p className="mt-1 text-xs text-rose-700">Add at least one product before completing setup.</p>}
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <h2 className="font-bold">Fulfilment and contact</h2>
            <p className="mt-2 text-sm text-slate-600">{deliveryEnabled ? "Delivery enabled" : ""}{deliveryEnabled && pickupEnabled ? " · " : ""}{pickupEnabled ? "Pickup enabled" : ""}</p>
            <p className="mt-1 text-sm text-slate-600">{contactEmail || contactPhone || "No customer contact added"}</p>
          </div>
          <p className="text-sm leading-6 text-slate-500">Completing setup saves your progress and takes you to your merchant dashboard. You can preview your store and publish it when you are ready.</p>
        </div>}

        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-xl bg-blue-50 p-3 text-sm text-emerald-800">{notice}</p>}

        <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-100 pt-5 sm:mt-8 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:pt-6">
          <button type="button" disabled={step === 0 || busy} onClick={() => setStep(current => current - 1)} className="min-h-12 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 disabled:opacity-40 sm:w-auto">Back</button>
          {step === 0 && <button type="button" disabled={busy} onClick={continueFromDetails} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">{busy ? "Saving…" : "Save and continue"}</button>}
          {step === 1 && <button type="button" disabled={busy} onClick={() => void saveProgress(2)} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">Continue to products</button>}
          {step === 1 && <button type="button" disabled={busy} onClick={() => void saveProgress(2)} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">Continue to delivery</button>}
          
          {step === 2 && <button type="button" disabled={busy} onClick={continueFromDelivery} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">Save and review</button>}
          
          {step === 3 && <button type="button" disabled={busy || productCount < 1 || (!deliveryEnabled && !pickupEnabled) || (!contactEmail.trim() && !contactPhone.trim())} onClick={() => void saveProgress(7, true)} className="min-h-12 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">{busy ? "Completing setup…" : "Complete store setup"}</button>}
        </div>
      </div>
      <p className="mt-5 text-center text-xs text-slate-400">You can update your products, design, payments and delivery settings at any time.</p>
    </section>
  );
}
