import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import StorefrontClient from "./storefront-client";

export const dynamic="force-dynamic";
export default async function PublicStorePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;if(!process.env.DATABASE_URL)notFound();
 const store=await prisma.store.findFirst({where:{slug,status:"ACTIVE"},include:{products:{where:{status:"ACTIVE"},orderBy:{createdAt:"desc"},take:40}}});
 if(!store)notFound();
 const config=(store.config??{}) as {tagline?:string;description?:string;theme?:{primaryColor?:string}};
 const products=store.products.map(p=>({id:p.id,name:p.name,description:p.description,price:p.price===null?null:Number(p.price),currency:p.currency,imageUrl:p.imageUrl}));
 return <main className="min-h-screen bg-white"><header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6"><a href={`/s/${store.slug}`} className="text-xl font-bold">{store.name}</a><span className="text-xs text-slate-500">Powered by GamShopify</span></header><section className="px-5 py-20 text-center text-white" style={{backgroundColor:config.theme?.primaryColor??"#155eef"}}><h1 className="text-4xl font-bold">{store.name}</h1><p className="mx-auto mt-4 max-w-2xl text-white/85">{config.tagline||config.description||"Discover our collection."}</p></section><StorefrontClient slug={store.slug} products={products} currency={store.currency}/><footer className="border-t px-5 py-7 text-center text-xs text-slate-500">Store powered by GamShopify</footer></main>;
}