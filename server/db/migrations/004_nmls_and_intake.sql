-- Product gaps from the Phase 3 role-plays:
--  * NMLS ID on sponsor banners (mortgage ads must show it)
--  * listing and agent intake via the admin API (no migration per new agent)

ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS nmls_id VARCHAR(20);

-- Demo sponsors are fictional, so their IDs are marked DEMO rather than
-- borrowing a number that could belong to a real company.
UPDATE sponsors SET nmls_id = 'DEMO-0001' WHERE id = 'spon-01' AND nmls_id IS NULL;
UPDATE sponsors SET nmls_id = 'DEMO-0003' WHERE id = 'spon-03' AND nmls_id IS NULL;

-- A live mortgage ad without an NMLS ID is a compliance problem, so the
-- database refuses it as a last line of defence (the API checks first).
ALTER TABLE sponsors DROP CONSTRAINT IF EXISTS sponsors_mortgage_needs_nmls;
ALTER TABLE sponsors ADD CONSTRAINT sponsors_mortgage_needs_nmls
    CHECK (category <> 'mortgage' OR status <> 'active' OR nmls_id IS NOT NULL);

-- Record that the listing agent agreed to the listing being shown (Sequence B: "written yes").
ALTER TABLE properties ADD COLUMN IF NOT EXISTS agent_consent_at TIMESTAMPTZ;
UPDATE properties SET agent_consent_at = now() WHERE agent_consent_at IS NULL;
