-- set_last_edited_by() is a pure trigger function (fires on `deals` update)
-- with no legitimate direct-call use case -- same category as
-- handle_new_user/prevent_role_escalation locked down in 0006. Revoking
-- EXECUTE doesn't affect trigger firing, which isn't gated by the
-- triggering role's function-EXECUTE privilege.
--
-- is_sales/is_city_planning/is_editorial/is_qa/is_internal_staff are left
-- alone, same reasoning as is_admin() in 0006: they're referenced inside
-- RLS USING/WITH CHECK clauses throughout 0009, and policy evaluation
-- requires the querying role to hold EXECUTE on functions it calls --
-- revoking there would break RLS for every pipeline stage. Being callable
-- directly only reveals the caller's own role, not a meaningful exposure.

revoke execute on function set_last_edited_by() from public, anon, authenticated;
