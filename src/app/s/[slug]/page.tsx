import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicStorePage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if(!process.env.DATABASE_URL) notFound();
  const store=await prisma.store.findFirst({where:{slug,status:"ACTIVE"},include:{products:{where:{status:"ACTIVE"},orderBy:{createdAt:"desc"},take:24}}});
  if(!store) notFound();
  const config=(store.config??{}) as {tagline?:string;description?:string;theme?:{primaryColor?:string}};
  const primary=config.theme?.primaryColor??"#155eef";
  return <main className="min-h-screen bg-white"><header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6"><a href={"/s/"+store.slug} className="text-xl font-bold">{store.name}</a><span className="text-xs text-slate-500">Powered by GamShopify</span></header><section className="bg-slate-950 px-5 py-20 text-center text-white" style={{backgroundColor:primary}}><h1 className="text-4xl font-bold">{store.name}</h1><p className="mx-auto mt-4 max-w-2xl text-white/85">{config.tagline||config.description||"Discover our collection."}</p></section><section className="mx-auto max-w-6xl px-5 py-14"><h2 className="text-2xl font-bold">Our products</h2>{store.products.length===0?<p className="mt-6 text-slate-500">Products coming soon.</p>:<div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{store.products.map(p=><article key={p.id} className="overflow-hidden rounded-2xl border border-slate-200"><div className="grid aspect-square place-items-center bg-slate-100 text-sm text-slate-400">{p.imageUrl?<img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover"/>:"Product image"}</div><div className="p-4"><h3 className="font-semibold">{p.name}</h3><p className="mt-2 font-bold">{p.price===null?"Contact for price":formatMoney(Number(p.price),p.currency)}</p></div></article>)}</div>}</section><footer className="border-t px-5 py-7 text-center text-xs text-slate-500">Store powered by GamShopify</footer></main>;
}