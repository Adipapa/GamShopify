import {MerchantMobileNav} from "@/components/merchant-mobile-nav";
export default function MerchantDashboardLayout({children}:{children:React.ReactNode}){
 return <><div className="min-h-screen pb-20 md:pb-0">{children}</div><MerchantMobileNav/></>;
}
