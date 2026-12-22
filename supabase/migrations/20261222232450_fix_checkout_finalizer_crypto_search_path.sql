-- pgcrypto functions such as gen_random_bytes are installed in the extensions schema.
ALTER FUNCTION public.finalize_paid_checkout_session(uuid,text,numeric,text,text,jsonb)
  SET search_path = extensions, public;
