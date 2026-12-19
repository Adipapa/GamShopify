import type { MetadataRoute } from "next";
const rootDomain=process.env.NEXT_PUBLIC_ROOT_DOMAIN||"vendora.gm";
export default function robots():MetadataRoute.Robots{
 return {rules:{userAgent:"*",allow:["/","/shop/"],disallow:["/admin","/dashboard","/api","/auth"]},sitemap:"https://"+rootDomain+"/sitemap.xml"};
}