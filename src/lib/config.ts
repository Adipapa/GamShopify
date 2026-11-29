export const appConfig = {
  name: process.env.PLATFORM_NAME ?? "GamShopify",
  rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost",
  trialDays: 14,
  defaultCurrency: "GMD",
  launchCountry: "GM",
  supportedCurrencies: ["GMD", "XOF", "GHS", "NGN", "USD", "EUR"],
  payments: ["wave"] as const
};

export function getStoreSubdomain(slug: string) {
  const safe = slug.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return safe ? `${safe}.${appConfig.rootDomain}` : null;
}