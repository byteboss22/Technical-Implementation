-- Base schema (formerly server/db/init.sql). IF NOT EXISTS keeps this safe on
-- databases that were created by the old init.sql.
CREATE TABLE IF NOT EXISTS properties (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    street VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(50) NOT NULL,
    zip_code VARCHAR(20) NOT NULL,
    price INT NOT NULL,
    bedrooms INT NOT NULL,
    bathrooms DECIMAL(3,1) NOT NULL,
    square_feet INT NOT NULL,
    image_url TEXT NOT NULL,
    image_alt TEXT NOT NULL,
    property_type VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS sponsors (
    id VARCHAR(64) PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    headline VARCHAR(255) NOT NULL,
    cta_text VARCHAR(100) NOT NULL,
    target_url TEXT NOT NULL,
    logo_url TEXT NOT NULL,
    logo_alt TEXT NOT NULL
);
