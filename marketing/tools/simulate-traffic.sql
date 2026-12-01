-- SIMULATED DATA: one month of synthetic partner traffic for the DEV database,
-- so the Phase 5 report pipeline can be demonstrated before real visitors exist.
-- Never run this against production.
--
--   docker compose exec -T db psql -U postgres -d real_estate_db < marketing/tools/simulate-traffic.sql
--
-- Volumes are set to show each eCPC verdict against the $2.50–$4.50 benchmark:
--   spon-01 Header Showcase   $500  12,400 impr  141 clicks  → $3.55 (within)
--   spon-02 Detail Exclusive  $300   5,200 impr   58 clicks  → $5.17 (above)
--   prop-104 Featured listing  $95   2,600 impr   74 clicks  → $1.28 (below) + 3 inquiries
--   prop-108 Featured listing  $95   1,900 impr   31 clicks  → $3.06 (within) + 1 inquiry
-- Timestamps are spread across the current month up to now.

BEGIN;

-- Start from a clean slate for the current month (dev only)
DELETE FROM events WHERE created_at >= date_trunc('month', now());
DELETE FROM leads WHERE email LIKE 'simulated-buyer-%@example.com';

CREATE TEMP TABLE sim (subject_type text, subject_id text, placement text, impressions int, clicks int) ON COMMIT DROP;
INSERT INTO sim VALUES
  ('sponsor',  'spon-01',  'header', 12400, 141),
  ('sponsor',  'spon-02',  'detail',  5200,  58),
  ('property', 'prop-104', 'grid',    2600,  74),
  ('property', 'prop-108', 'grid',    1900,  31);

-- Random moment between the start of this month and now
CREATE TEMP TABLE span AS
  SELECT date_trunc('month', now()) AS start, now() - date_trunc('month', now()) AS len;

INSERT INTO events (kind, subject_type, subject_id, placement, page_view_id, created_at)
SELECT 'impression', s.subject_type, s.subject_id, s.placement, gen_random_uuid(),
       (SELECT start + random() * len FROM span)
  FROM sim s, generate_series(1, s.impressions);

-- One click per page view (unique clicks)
INSERT INTO events (kind, subject_type, subject_id, placement, page_view_id, created_at)
SELECT 'click', s.subject_type, s.subject_id, s.placement, gen_random_uuid(),
       (SELECT start + random() * len FROM span)
  FROM sim s, generate_series(1, s.clicks);

-- Direct-to-agent inquiries on the featured listings
INSERT INTO leads (property_id, agent_id, kind, name, email, message, delivered_to, created_at)
SELECT p.id, p.agent_id, CASE WHEN g % 2 = 0 THEN 'tour' ELSE 'message' END,
       'Simulated Buyer ' || g, 'simulated-buyer-' || g || '@example.com',
       'Simulated inquiry for the Phase 5 report demo.', a.email,
       (SELECT start + random() * len FROM span)
  FROM properties p JOIN agents a ON a.id = p.agent_id,
       generate_series(1, CASE p.id WHEN 'prop-104' THEN 3 ELSE 1 END) AS g
 WHERE p.id IN ('prop-104', 'prop-108');

COMMIT;

SELECT subject_id, kind, count(*) FROM events
 WHERE created_at >= date_trunc('month', now()) GROUP BY 1, 2 ORDER BY 1, 2;
