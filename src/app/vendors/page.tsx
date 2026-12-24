import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string; category?: string }> };

export default async function VendorsPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);
  const selectedCategory = (params.category ?? "").trim().slice(0, 80);
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores")
    .select("id,name,slug,logo_url,category")
    .eq("status", "published")
    .order("name", { ascending: true })
    .limit(2000);

  const allVendors = data ?? [];
  const categories = [...new Set(allVendors.map(v => v.category?.trim()).filter((v): v is string => Boolean(v)))].sort((a,b)=>a.localeCompare(b));
  const vendors = allVendors.filter(vendor => {
    const matchesName = !query || vendor.name.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = !selectedCategory || vendor.category === selectedCategory;
    return matchesName && matchesCategory;
  });

  return <main className="min-h-screen bg-[#f8faff] text-[#071746]">
    <header className="border-b border-[#e5eaf3] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="text-lg font-black tracking-tight">Vendora</Link>
        <Link href="/" className="text-sm font-bold text-[#0755e8] hover:underline">Back to home</Link>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Discover local businesses</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">All Vendora vendors</h1>
        <p className="mt-3 text-sm leading-6 text-[#68758d]">Search published stores by business name or narrow the list by category.</p>
      </div>
      <form action="/vendors" method="get" className="mt-7 grid gap-3 rounded-2xl border border-[#e5eaf3] bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_240px_auto] sm:items-end">
        <div><label htmlFor="vendor-name" className="mb-2 block text-xs font-bold text-slate-600">Vendor name</label><input id="vendor-name" name="q" type="search" defaultValue={query} placeholder="Search businesses…" className="w-full rounded-xl border border-[#dce3f0] px-4 py-3 text-sm"/></div>
        <div><label htmlFor="vendor-category" className="mb-2 block text-xs font-bold text-slate-600">Category</label><select id="vendor-category" name="category" defaultValue={selectedCategory} className="w-full rounded-xl border border-[#dce3f0] bg-white px-4 py-3 text-sm"><option value="">All categories</option>{categories.map(category=><option key={category} value={category}>{category}</option>)}</select></div>
        <div className="flex gap-2"><button type="submit" className="flex-1 rounded-xl bg-[#0755e8] px-5 py-3 text-sm font-black text-white hover:bg-blue-700">Search</button><Link href="/vendors" className="rounded-xl border border-[#dce3f0] px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Clear</Link></div>
      </form>
      <div className="mt-7 flex items-center justify-between"><h2 className="text-sm font-black">{vendors.length} {vendors.length===1?"vendor":"vendors"} found</h2><span className="text-xs text-slate-500">Published stores only</span></div>
      {error ? <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">Vendor directory could not be loaded. Please try again.</p> : vendors.length ? <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {vendors.map(vendor=><Link key={vendor.id} href={"/shop/"+vendor.slug} className="group flex min-w-0 items-center gap-4 rounded-2xl border border-[#e5eaf3] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0755e8] hover:shadow-md">
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e5eaf3] bg-white">{vendor.logo_url?<Image src={vendor.logo_url} alt={vendor.name+" logo"} width={56} height={56} unoptimized className="h-full w-full object-contain p-1"/>:<span className="text-xl font-black text-[#0755e8]">{vendor.name.slice(0,1).toUpperCase()}</span>}</span>
          <span className="min-w-0"><span className="block truncate font-black text-[#071746] group-hover:text-[#0755e8]">{vendor.name}</span><span className="mt-1 block truncate text-xs text-[#748099]">{vendor.category||"Online store"}</span><span className="mt-2 block text-[11px] font-bold text-[#0755e8]">Visit store ↗</span></span>
        </Link>)}
      </div> : <p className="mt-5 rounded-2xl border border-dashed border-[#dce3f0] bg-white p-8 text-center text-sm text-[#748099]">{query||selectedCategory?"No vendors match your search. Try another name or category.":"No published vendors yet."}</p>}
    </section>
  </main>;
}
