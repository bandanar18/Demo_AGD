-- 039_container_yard_role.sql
-- Permite asignar usuarios al rol operativo de patio de contenedores.

BEGIN;

ALTER TABLE marketplace.marketplace_company_membership
  DROP CONSTRAINT IF EXISTS marketplace_company_membership_role_scope_check;

ALTER TABLE marketplace.marketplace_company_membership
  ADD CONSTRAINT marketplace_company_membership_role_scope_check
  CHECK (role_scope IN (
    'admin','operator','approver','financial',
    'viewer','customs_agent','driver','dispatcher','container_yard'
  ));

ALTER TABLE marketplace.marketplace_company_invitation
  DROP CONSTRAINT IF EXISTS marketplace_company_invitation_role_scope_check;

ALTER TABLE marketplace.marketplace_company_invitation
  ADD CONSTRAINT marketplace_company_invitation_role_scope_check
  CHECK (role_scope IN (
    'admin','operator','approver','financial',
    'viewer','customs_agent','driver','dispatcher','container_yard'
  ));

COMMIT;
