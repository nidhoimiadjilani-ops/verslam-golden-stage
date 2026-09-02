REVOKE EXECUTE ON FUNCTION public.split_premium_body() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_ticket_price() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_ticket_update() FROM PUBLIC, anon, authenticated;