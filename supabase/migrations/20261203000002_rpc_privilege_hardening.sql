-- Restrict SECURITY DEFINER RPC execution to backend service_role only.

REVOKE ALL ON FUNCTION public.record_quest_completion(uuid, integer, boolean, integer, integer, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_quest_completion(uuid, integer, boolean, integer, integer, integer, text) TO service_role;

REVOKE ALL ON FUNCTION public.join_community_atomic(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_community_atomic(uuid, text) TO service_role;

REVOKE ALL ON FUNCTION public.reset_weekly_exp_and_rank() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_weekly_exp_and_rank() TO service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
