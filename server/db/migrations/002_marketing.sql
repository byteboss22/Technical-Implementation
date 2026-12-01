-- Marketing Implementation: realtor partners, featured listings, sponsor
-- placements, direct-to-agent leads, and privacy-friendly impression/click events.

CREATE TABLE IF NOT EXISTS agents (
    id VARCHAR(64) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    brokerage VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,          -- private: leads are delivered here, never exposed by the API
    phone VARCHAR(40) NOT NULL,
    license_number VARCHAR(40) NOT NULL,
    -- 'none' = listing agent only; 'profile' = paid Agent Profile & Direct Contact seat ($150/month)
    partner_plan VARCHAR(20) NOT NULL DEFAULT 'none' CHECK (partner_plan IN ('none', 'profile')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE properties ADD COLUMN IF NOT EXISTS agent_id VARCHAR(64) REFERENCES agents (id);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS description TEXT;
-- Featured Property Spot: featured while featured_until >= today (max 3 at once, enforced by the API)
ALTER TABLE properties ADD COLUMN IF NOT EXISTS featured_until DATE;
-- Price the partner pays per month, for eCPC reporting
ALTER TABLE properties ADD COLUMN IF NOT EXISTS featured_price_cents INT NOT NULL DEFAULT 0;

ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS placement VARCHAR(20) NOT NULL DEFAULT 'header'
    CHECK (placement IN ('header', 'detail'));
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS category VARCHAR(30) NOT NULL DEFAULT 'mortgage'
    CHECK (category IN ('mortgage', 'title', 'insurance', 'inspection'));
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS territory VARCHAR(100) NOT NULL DEFAULT 'Los Angeles County';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('preview', 'active', 'paused', 'ended'));
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS preview_token VARCHAR(64) UNIQUE;
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS monthly_price_cents INT NOT NULL DEFAULT 0;
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Exclusivity: one live sponsor per placement per territory.
CREATE UNIQUE INDEX IF NOT EXISTS sponsors_one_active_per_slot
    ON sponsors (placement, territory) WHERE status = 'active';

-- Leads go straight to the listing agent (no resale, no competing-agent forms).
CREATE TABLE IF NOT EXISTS leads (
    id BIGSERIAL PRIMARY KEY,
    property_id VARCHAR(64) NOT NULL REFERENCES properties (id),
    agent_id VARCHAR(64) NOT NULL REFERENCES agents (id),
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('tour', 'message')),
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(40),
    message TEXT NOT NULL,
    delivered_to VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- No cookies or personal data: page_view_id is a random UUID per page load,
-- used only to count unique clicks.
CREATE TABLE IF NOT EXISTS events (
    id BIGSERIAL PRIMARY KEY,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('impression', 'click')),
    subject_type VARCHAR(20) NOT NULL CHECK (subject_type IN ('sponsor', 'property')),
    subject_id VARCHAR(64) NOT NULL,
    placement VARCHAR(20) NOT NULL,
    page_view_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_subject_time ON events (subject_type, subject_id, created_at);
