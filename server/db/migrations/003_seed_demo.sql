-- Demo data for the Pasadena / Los Angeles launch market.
-- ALL agents, companies, emails and phone numbers are fictional
-- (example.com, 555-01xx, DEMO license numbers).

INSERT INTO agents (id, full_name, brokerage, email, phone, license_number, partner_plan) VALUES
('agent-01', 'Dana Whitfield', 'Arroyo & Oak Realty', 'dana.whitfield@example.com', '(555) 010-0101', 'DRE #DEMO-0101', 'profile'),
('agent-02', 'Marcus Reyes', 'Harbor Light Properties', 'marcus.reyes@example.com', '(555) 010-0102', 'DRE #DEMO-0102', 'none'),
('agent-03', 'Priya Raman', 'Eastside Modern Homes', 'priya.raman@example.com', '(555) 010-0103', 'DRE #DEMO-0103', 'profile')
ON CONFLICT (id) DO NOTHING;

INSERT INTO properties (id, title, street, city, state, zip_code, price, bedrooms, bathrooms, square_feet, image_url, image_alt, property_type) VALUES
('prop-101', 'Mid-Century Modern Villa', '1428 Elm Avenue', 'Pasadena', 'CA', '91104', 1250000, 3, 2.0, 2100, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80', 'Front view of single-story mid-century home with large floor-to-ceiling windows and xeriscaped lawn', 'single-family'),
('prop-102', 'Downtown High-Rise Loft', '400 South Spring St #8B', 'Los Angeles', 'CA', '90013', 789000, 1, 1.0, 950, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80', 'Open-concept loft interior featuring exposed brick walls, concrete ceilings, and city views', 'condo'),
('prop-103', 'Craftsman Family Residence', '2214 Raymond Avenue', 'Long Beach', 'CA', '90806', 915000, 4, 3.0, 2450, 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80', 'Two-story craftsman home with covered wood porch, tapered columns, and gabled roofline', 'single-family'),
('prop-104', 'Altadena Timber-Frame Retreat', '3170 Canyon Crest Road', 'Altadena', 'CA', '91001', 1480000, 4, 3.0, 2800, 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=800&q=80', 'Two-story wood-sided home with a steep gabled roof and stone chimney, windows glowing at dusk above a landscaped lawn', 'single-family'),
('prop-105', 'Belmont Shore Poolside Contemporary', '256 Granada Avenue', 'Long Beach', 'CA', '90803', 1095000, 3, 2.0, 1850, 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80', 'Single-story white contemporary home with floor-to-ceiling glass doors opening onto a stone patio and pool, framed by palms', 'single-family'),
('prop-106', 'Silver Lake Hillside Modern', '2875 Lakeview Terrace', 'Los Angeles', 'CA', '90039', 2350000, 5, 4.5, 4100, 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80', 'Three-level modern home with white and stone facades, wide glass walls, and a long pool across the front lawn', 'single-family'),
('prop-107', 'Wraparound-Porch Classic', '845 South Madison Avenue', 'Pasadena', 'CA', '91106', 1675000, 4, 3.0, 2600, 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80', 'Two-story white home with columned porches on both floors, a palm-lined garden, and a swimming pool in front', 'single-family'),
('prop-108', 'Sunlit Eagle Rock Townhouse', '1922 Colorado Boulevard #4', 'Los Angeles', 'CA', '90041', 725000, 2, 2.5, 1300, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80', 'Bright living room with a gray sofa, wooden chair, built-in bookshelves, and potted and hanging plants beside a tall window', 'townhouse'),
('prop-109', 'San Rafael Treehouse Modern', '1410 Laguna Road', 'Pasadena', 'CA', '91105', 1890000, 4, 3.5, 3200, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80', 'Two-story modern home of dark wood and white panels with wide glass walls lit at night, beneath a large eucalyptus tree', 'single-family')
ON CONFLICT (id) DO NOTHING;

UPDATE properties SET agent_id = 'agent-01', description = 'Single-level living with walls of glass, an open kitchen, and a drought-tolerant garden a short walk from Lincoln Avenue shops.' WHERE id = 'prop-101' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-03', description = 'Corner loft with exposed brick, 12-foot concrete ceilings, and skyline views in the Historic Core.' WHERE id = 'prop-102' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-02', description = 'Restored craftsman with original built-ins, a deep front porch, and a detached studio off the alley.' WHERE id = 'prop-103' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-01', description = 'Timber-frame retreat at the edge of the foothills with a stone fireplace, vaulted great room, and trailhead access.' WHERE id = 'prop-104' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-02', description = 'Indoor-outdoor single story with a heated pool, three blocks from the Belmont Shore beach path.' WHERE id = 'prop-105' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-03', description = 'Architectural hillside home with reservoir views, an infinity-edge pool, and a guest suite with its own entrance.' WHERE id = 'prop-106' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-01', description = 'Classic two-story with double porches, a palm garden, and a pool, near the Madison Elementary attendance area.' WHERE id = 'prop-107' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-03', description = 'End-unit townhouse with two primary suites, a sunny living room, and an attached two-car garage.' WHERE id = 'prop-108' AND agent_id IS NULL;
UPDATE properties SET agent_id = 'agent-01', description = 'Contemporary build under a heritage eucalyptus with a chef''s kitchen opening to a deep lawn.' WHERE id = 'prop-109' AND agent_id IS NULL;

-- Two founding Featured Property Spots ($95/listing/month, inside the $75–$120 range)
UPDATE properties SET featured_until = CURRENT_DATE + 30, featured_price_cents = 9500
WHERE id IN ('prop-104', 'prop-108') AND featured_until IS NULL;

INSERT INTO sponsors (id, business_name, headline, cta_text, target_url, logo_url, logo_alt) VALUES
('spon-01', 'Pacific Coast Mortgage', 'Lock in 30-year fixed rates under 5.8% this week only.', 'Check Eligibility', 'https://example.com/rates', 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=100&q=80', 'Pacific Coast Mortgage geometric triangle corporate emblem')
ON CONFLICT (id) DO NOTHING;

-- Header Showcase Sponsor ($500/month, inside the $350–$650 range), UTM-tagged CTA
UPDATE sponsors
SET placement = 'header', category = 'mortgage', territory = 'Los Angeles County', status = 'active',
    monthly_price_cents = 50000,
    target_url = 'https://example.com/rates?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=header-la-county'
WHERE id = 'spon-01' AND monthly_price_cents = 0;

INSERT INTO sponsors (id, business_name, headline, cta_text, target_url, logo_url, logo_alt, placement, category, territory, status, preview_token, monthly_price_cents) VALUES
-- Property Detail Exclusive ($300/month, inside the $200–$400 range)
('spon-02', 'Foothill Shield Home Insurance', 'Bundle home and auto: quotes in 10 minutes, no obligation.', 'Get a Quote', 'https://example.com/insurance?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=detail-la-county', '/sponsor-logos/foothill-shield.svg', 'Foothill Shield Home Insurance shield logo', 'detail', 'insurance', 'Los Angeles County', 'active', NULL, 30000),
-- Prospect preview for outreach Touch 2 ("mock preview of your callout"); never shown publicly
('spon-03', 'Apex Lending Group', 'Pre-approved in 24 hours. Local loan officers, local closings.', 'Start Pre-Approval', 'https://example.com/apex?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=preview', '/sponsor-logos/apex-lending.svg', 'Apex Lending Group mountain peak logo', 'header', 'mortgage', 'Los Angeles County', 'preview', 'apex-la-demo-7f3k', 0)
ON CONFLICT (id) DO NOTHING;
