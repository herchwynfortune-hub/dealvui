-- The security advisor flagged these as callable directly via PostgREST's
-- /rest/v1/rpc/* by anon/authenticated roles -- Postgres grants EXECUTE to
-- PUBLIC by default on function creation unless revoked.
--
-- confirm_order_payment is the critical one: it marks an order paid and
-- mints vouchers. It must only ever run from the VNPay IPN handler via the
-- service-role client -- a customer directly calling this RPC with a
-- fabricated payload could mint vouchers for an order they never paid for.
-- handle_new_user and prevent_role_escalation are pure trigger functions
-- (fired by `auth.users` insert / `profiles` update respectively) with no
-- legitimate direct-call use case; revoking their EXECUTE grant doesn't
-- affect trigger firing, which isn't gated by the triggering role's
-- function-EXECUTE privilege.
--
-- is_admin() is deliberately left alone: it's referenced inside RLS policy
-- USING/WITH CHECK clauses throughout this schema, and policy evaluation
-- does require the querying role to hold EXECUTE on functions it calls --
-- revoking it there would break RLS for every table. Being callable
-- directly just tells a user their own admin status, which isn't a
-- meaningful exposure.

revoke execute on function confirm_order_payment(uuid, text, text, jsonb) from public, anon, authenticated;
revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function prevent_role_escalation() from public, anon, authenticated;

-- Separately: set_updated_at() had a mutable search_path (the only one of
-- our functions missing this). Pins it like the rest.
alter function set_updated_at() set search_path = public;
