import type { MetadataRoute } from "next";
const rootDomain=process.env.NEXT_PUBLIC_ROOT_DOMAIN||"reliable-squirrel-92a058.netlify.app";
export default function robots():MetadataRoute.Robots{
 return {rules:{userAgent:"*",allow:["/","/shop/"],disallow:["/admin","/dashboard","/api","/auth"]},sitemap:"https://"+rootDomain+"/sitemap.xml"};
}