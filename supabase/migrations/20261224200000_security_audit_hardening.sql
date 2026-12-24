-- Tighten the payout table's database grants and pin the trigger function search path.
-- RLS remains enabled; the application accesses payout records through service_role only.

REVOKE ALL PRIVILEGES ON TABLE public.vendor_payouts FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.vendor_payouts TO service_role;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$function$;
