-- 000006_normalize_brands_and_units.up.sql

-- 1. Create brands and units tables
CREATE TABLE IF NOT EXISTS brands (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS units (
    id SERIAL PRIMARY KEY,
    name VARCHAR(30) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Add foreign key columns to products
ALTER TABLE products
    ADD COLUMN IF NOT EXISTS brand_id INTEGER REFERENCES brands(id),
    ADD COLUMN IF NOT EXISTS unit_id INTEGER REFERENCES units(id);

-- 3. Migrate existing distinct brands and stock_units
INSERT INTO brands (name)
SELECT DISTINCT TRIM(brand)
FROM products
WHERE brand IS NOT NULL AND TRIM(brand) <> ''
ON CONFLICT (name) DO NOTHING;

INSERT INTO units (name)
SELECT DISTINCT TRIM(stock_unit)
FROM products
WHERE stock_unit IS NOT NULL AND TRIM(stock_unit) <> ''
ON CONFLICT (name) DO NOTHING;

-- 4. Populate brand_id and unit_id on products
UPDATE products p
SET brand_id = b.id
FROM brands b
WHERE p.brand IS NOT NULL AND TRIM(p.brand) = b.name;

UPDATE products p
SET unit_id = u.id
FROM units u
WHERE p.stock_unit IS NOT NULL AND TRIM(p.stock_unit) = u.name;

-- 5. Drop old indexes and plain-text columns
DROP INDEX IF EXISTS idx_products_name_brand;
DROP INDEX IF EXISTS idx_products_brand;

ALTER TABLE products
    DROP COLUMN IF EXISTS brand,
    DROP COLUMN IF EXISTS stock_unit;

-- 6. Create new indexes on foreign keys
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_name_brand_id ON products (name, COALESCE(brand_id, 0));
CREATE INDEX IF NOT EXISTS idx_products_brand_id ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_unit_id ON products(unit_id);
