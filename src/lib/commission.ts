export const VENDORA_COMMISSION_BPS = 750;
export const VENDORA_COMMISSION_RATE = VENDORA_COMMISSION_BPS / 10_000;

export function calculateVendoraCommission(productSubtotal: number): number {
  return Math.round(productSubtotal * VENDORA_COMMISSION_RATE * 100) / 100;
}
