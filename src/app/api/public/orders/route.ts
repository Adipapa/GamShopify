import {NextResponse} from "next/server";

// Legacy order-first endpoint retired. All public customer checkout must go through
// /api/modem/checkout-session; a real order is created only by the verified webhook.
export async function POST(){
 return NextResponse.json({error:"This checkout endpoint has been retired. Please refresh the store and try secure checkout again. No order was created."},{status:410});
}
