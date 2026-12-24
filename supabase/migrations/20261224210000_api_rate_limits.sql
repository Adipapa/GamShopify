-- Atomic, database-backed API rate limits shared across Netlify instances.
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS api_rate_limits_expires_at_idx
  ON public.api_rate_limits (expires_at);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.api_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.api_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_api_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE (allowed boolean, remaining integer, reset_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_now timestamptz := pg_catalog.now();
  v_started timestamptz;
  v_count integer;
BEGIN
  IF p_bucket_key IS NULL OR length(p_bucket_key) > 160
     OR p_limit IS NULL OR p_limit < 1 OR p_limit > 10000
     OR p_window_seconds IS NULL OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters';
  END IF;

  DELETE FROM public.api_rate_limits
  WHERE bucket_key IN (
    SELECT bucket_key
    FROM public.api_rate_limits
    WHERE expires_at < v_now
    ORDER BY expires_at
    LIMIT 50
  );

  INSERT INTO public.api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
  VALUES (p_bucket_key, v_now, 1, v_now + pg_catalog.make_interval(secs => p_window_seconds))
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    window_started_at = CASE
      WHEN public.api_rate_limits.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
      THEN v_now ELSE public.api_rate_limits.window_started_at END,
    request_count = CASE
      WHEN public.api_rate_limits.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
      THEN 1 ELSE LEAST(public.api_rate_limits.request_count + 1, p_limit + 1) END,
    expires_at = CASE
      WHEN public.api_rate_limits.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
      THEN v_now + pg_catalog.make_interval(secs => p_window_seconds)
      ELSE public.api_rate_limits.expires_at END
  RETURNING public.api_rate_limits.window_started_at, public.api_rate_limits.request_count
  INTO v_started, v_count;

  RETURN QUERY SELECT
    v_count <= p_limit,
    GREATEST(p_limit - v_count, 0),
    v_started + pg_catalog.make_interval(secs => p_window_seconds);
END;
$function$;

REVOKE ALL PRIVILEGES ON FUNCTION public.consume_api_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(text, integer, integer) TO service_role;
