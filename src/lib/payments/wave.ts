export type WaveCheckoutSession = {
  id: string;
  wave_launch_url: string;
  checkout_status: "open" | "complete" | "expired";
  payment_status: "processing" | "cancelled" | "succeeded";
  transaction_id?: string;
};

export async function createWaveCheckout(input:{
  apiKey:string;amount:string;currency:string;clientReference:string;successUrl:string;errorUrl:string;
}):Promise<WaveCheckoutSession>{
  const response=await fetch("https://api.wave.com/v1/checkout/sessions",{
    method:"POST",
    headers:{"Authorization":`Bearer ${input.apiKey}`,"Content-Type":"application/json"},
    body:JSON.stringify({amount:input.amount,currency:input.currency,client_reference:input.clientReference,success_url:input.successUrl,error_url:input.errorUrl}),
    cache:"no-store"
  });
  if(!response.ok) throw new Error(`Wave checkout failed with HTTP ${response.status}`);
  return response.json() as Promise<WaveCheckoutSession>;
}